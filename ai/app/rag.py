"""RAG untuk intent prosedur_stok: korpus panduan -> pencarian (embedding Gemini + FAISS, cadangan TF-IDF)."""
import hashlib
import json
import logging
import os
import re
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from app import gemini

log = logging.getLogger("akutustocks.rag")
ROOT = Path(__file__).resolve().parent.parent

TOP_K = int(os.getenv("RAG_TOP_K", "3"))
TOP_K_MAKS = 5
# Ambang skor minimum agar potongan dianggap relevan (kalibrasi: scripts/uji_rag.py).
MIN_VEKTOR = float(os.getenv("RAG_MIN_SKOR_VEKTOR", "0.65"))
MIN_TFIDF = float(os.getenv("RAG_MIN_SKOR_TFIDF", "0.2"))


def _korpus_path() -> Path:
    return Path(os.getenv("RAG_KORPUS", str(ROOT / "data" / "korpus" / "prosedur_stok.md")))


def _index_dir() -> Path:
    return Path(os.getenv("RAG_INDEX_DIR", str(ROOT / "data" / "indeks")))


@dataclass
class Passage:
    id: str
    judul: str
    teks: str
    skor: float = 0.0


def parse_korpus(teks: str) -> list[Passage]:
    """Pecah korpus menjadi potongan per judul level dua (## ...)."""
    chunks, judul, buf = [], None, []

    def tutup():
        isi = " ".join(s.strip() for s in buf if s.strip())
        if judul and isi:
            chunks.append(Passage(id=f"p{len(chunks) + 1:02d}", judul=judul, teks=isi))

    for line in teks.splitlines():
        if line.startswith("## "):
            tutup()
            judul, buf = line[3:].strip(), []
        elif judul is not None:
            buf.append(line)
    tutup()
    return chunks


def hash_korpus(chunks: list[Passage]) -> str:
    return hashlib.sha256(json.dumps([[c.judul, c.teks] for c in chunks], ensure_ascii=False).encode("utf-8")).hexdigest()


def tulis_indeks(chunks: list[Passage], vecs: np.ndarray, model: str, out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    np.save(out_dir / "embeddings.npy", np.asarray(vecs, dtype="float32"))
    meta = {"model": model, "dim": int(vecs.shape[1]), "hash_korpus": hash_korpus(chunks), "ids": [c.id for c in chunks]}
    (out_dir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")


def _norm(t: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", t.lower())).strip()


class Retriever:
    def __init__(self, korpus_path: Path | None = None, index_dir: Path | None = None):
        self.chunks: list[Passage] = []
        self._tfidf = None
        self._tfidf_mat = None
        self._emb = None
        self._faiss = None
        self.alasan_vektor = ""
        path = korpus_path or _korpus_path()
        if path.exists():
            self.chunks = parse_korpus(path.read_text(encoding="utf-8"))
        else:
            self.alasan_vektor = f"Korpus tidak ditemukan: {path}"
            log.warning(self.alasan_vektor)
        if self.chunks:
            self._bangun_tfidf()
            self._muat_indeks(index_dir or _index_dir())

    # --- TF-IDF (selalu tersedia, tanpa API) ---
    def _bangun_tfidf(self):
        from sklearn.feature_extraction.text import TfidfVectorizer
        docs = [_norm(f"{c.judul}. {c.judul}. {c.teks}") for c in self.chunks]
        self._tfidf = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
        self._tfidf_mat = self._tfidf.fit_transform(docs)

    def _cari_tfidf(self, q: str, k: int) -> list[Passage]:
        sim = (self._tfidf.transform([_norm(q)]) @ self._tfidf_mat.T).toarray()[0]
        return self._ambil(sim, k, MIN_TFIDF)

    # --- Vektor (embedding Gemini + FAISS, cadangan numpy) ---
    def _muat_indeks(self, d: Path):
        emb_p, meta_p = d / "embeddings.npy", d / "meta.json"
        if not (emb_p.exists() and meta_p.exists()):
            self.alasan_vektor = "Indeks vektor belum dibuat (jalankan scripts/bangun_indeks.py)"
            return
        try:
            meta = json.loads(meta_p.read_text(encoding="utf-8"))
            emb = np.load(emb_p)
        except Exception as e:
            self.alasan_vektor = f"Indeks vektor rusak: {type(e).__name__}"
            return
        if meta.get("hash_korpus") != hash_korpus(self.chunks) or emb.shape[0] != len(self.chunks):
            self.alasan_vektor = "Indeks vektor tidak cocok dengan korpus (bangun ulang dengan scripts/bangun_indeks.py)"
            return
        if emb.shape[1] != gemini.embed_dim():
            self.alasan_vektor = f"Dimensi indeks ({emb.shape[1]}) berbeda dari GEMINI_EMBED_DIM ({gemini.embed_dim()})"
            return
        self._emb = np.ascontiguousarray(emb, dtype="float32")
        try:
            import faiss
            self._faiss = faiss.IndexFlatIP(self._emb.shape[1])
            self._faiss.add(self._emb)
        except Exception:
            self._faiss = None  # cadangan: perkalian matriks numpy (setara untuk korpus kecil)

    def _cari_vektor(self, q: str, k: int) -> list[Passage]:
        qv = gemini.embed([q], "RETRIEVAL_QUERY")[0].astype("float32")
        if self._faiss is not None:
            skor, idx = self._faiss.search(qv.reshape(1, -1), min(k, len(self.chunks)))
            sim = np.full(len(self.chunks), -1.0, dtype="float32")
            for s, i in zip(skor[0], idx[0]):
                if i >= 0:
                    sim[i] = s
        else:
            sim = self._emb @ qv
        return self._ambil(sim, k, MIN_VEKTOR)

    def _ambil(self, sim: np.ndarray, k: int, minimum: float) -> list[Passage]:
        urut = np.argsort(-sim)[:k]
        return [Passage(self.chunks[i].id, self.chunks[i].judul, self.chunks[i].teks, float(sim[i]))
                for i in urut if sim[i] >= minimum]

    def search(self, question: str, k: int = TOP_K) -> tuple[list[Passage], str]:
        """Kembalikan (potongan relevan, metode). metode: vektor | tfidf | kosong."""
        if not self.chunks:
            return [], "kosong"
        k = max(1, min(k, TOP_K_MAKS))
        if self._emb is not None:
            try:
                return self._cari_vektor(question, k), "vektor"
            except (gemini.GeminiQuotaExceeded, gemini.GeminiUnavailable) as e:
                log.warning("Pencarian vektor gagal, memakai TF-IDF: %s", type(e).__name__)
        return self._cari_tfidf(question, k), "tfidf"

    def status(self) -> dict:
        return {"potongan": len(self.chunks), "vektor_siap": self._emb is not None,
                "faiss": self._faiss is not None, "alasan_vektor": self.alasan_vektor or None}


_RETRIEVER: Retriever | None = None


def get_retriever() -> Retriever:
    global _RETRIEVER
    if _RETRIEVER is None:
        _RETRIEVER = Retriever()
    return _RETRIEVER


def reset_retriever() -> None:
    global _RETRIEVER
    _RETRIEVER = None
