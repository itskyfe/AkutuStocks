"""Bangun indeks vektor korpus panduan (embedding Gemini). Butuh GEMINI_API_KEY di .env.
    python scripts/bangun_indeks.py
Hasil: data/indeks/embeddings.npy dan data/indeks/meta.json (ikut di-commit agar server tidak perlu membangunnya).
Jalankan ulang setiap kali isi data/korpus/prosedur_stok.md berubah."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv
load_dotenv(override=True)

import numpy as np
from app import gemini, rag

path = rag._korpus_path()
chunks = rag.parse_korpus(path.read_text(encoding="utf-8"))
if not chunks:
    sys.exit(f"Korpus kosong atau tidak ditemukan: {path}")
print(f"{len(chunks)} potongan dari {path.name}; model embedding: {gemini._embed_model()} (dim {gemini.embed_dim()})")

vecs = []
for i in range(0, len(chunks), 20):
    batch = chunks[i:i + 20]
    vecs.append(gemini.embed([f"{c.judul}. {c.teks}" for c in batch], "RETRIEVAL_DOCUMENT"))
    print(f"  embedding {i + len(batch)}/{len(chunks)}")
vecs = np.vstack(vecs)
rag.tulis_indeks(chunks, vecs, gemini._embed_model(), rag._index_dir())
print(f"Tersimpan di {rag._index_dir()} (bentuk {vecs.shape}). Jalankan: python scripts/uji_rag.py")
