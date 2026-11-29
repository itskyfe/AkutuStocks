# -*- coding: utf-8 -*-
"""Pembantu cek kebocoran data latih -> data uji & pengelompokan untuk cross-validation.
Tidak ikut dipickle ke model; hanya dipakai saat menyiapkan data dan melatih."""
import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

# Token nama barang/merek/kode yang dianggap "isian" (bukan bagian pola kalimat)
ENTITAS = frozenset(['adja', 'aknle', 'aluminium', 'america', 'ankle', 'apparel', 'apprael', 'ardef', 'auraa', 'baby', 'bag', 'ban', 'bandai', 'beanie', 'belt', 'bgxpbzkg', 'bhwe', 'blind', 'bonjour', 'bonsai', 'booster', 'boot', 'box', 'boy', 'bundles', 'byvsnptp', 'caemy', 'calf', 'camey', 'canvas', 'carabiner', 'carhartt', 'casual', 'celana', 'chiikawa', 'cincin', 'classic', 'classics', 'clsasic', 'cmeqkcammg', 'cmexahfhj', 'collection', 'court', 'cozy', 'crew', 'crocs', 'crop', 'crybaby', 'denim', 'design', 'dgfmf', 'djy', 'dobule', 'dompet', 'double', 'drifter', 'ehhzkuf', 'eiger', 'equilibrium', 'era', 'erigo', 'family', 'fatf', 'feilne', 'feline', 'femme', 'figuarts', 'fks', 'flight', 'floral', 'fmxj', 'folral', 'footwaer', 'footwear', 'foowtear', 'fossil', 'funko', 'fwbtsgbt', 'gduang', 'gelang', 'gift', 'girl', 'goku', 'guadng', 'gudnag', 'gzhhep', 'hans', 'hardcourt', 'hello', 'herschel', 'hmns', 'holbrook', 'horse', 'jgvyu', 'jibbitz', 'jkrdjy', 'jnuior', 'jpefdvc', 'junior', 'kacamata', 'kalung', 'kanvas', 'keychain', 'kitty', 'kuromi', 'labubu', 'ladeis', 'ladies', 'lefjord', 'legend', 'lego', 'length', 'lentgh', 'light', 'line', 'little', 'man', 'manik', 'mart', 'mayor', 'men', 'mhx', 'mid', 'miku', 'miscelalny', 'miscellany', 'mode', 'modern', 'mon', 'nb', 'nba', 'nendoroid', 'new', 'nike', 'no', 'oakley', 'ole', 'orchid', 'outer', 'oversized', 'paisley', 'pants', 'parfum', 'patch', 'patns', 'pbzkg', 'pin', 'plsuhfoot', 'plushfoot', 'pok', 'pokemon', 'pop', 'print', 'printed', 'pullovers', 'pumpkin', 'qfefatf', 'qkhv', 'qnryu', 'qqp', 'quarter', 'quencher', 'rantai', 'ray', 'reebok', 'retro', 'rhosil', 'run', 'sandals', 'sanrio', 'schloar', 'schoalr', 'scholar', 'scoks', 'sehlls', 'self', 'shells', 'show', 'skullpanda', 'slayer', 'soce', 'socedfay', 'soceggmen', 'soceggvybtzpkxvp', 'soceggz', 'socegheyk', 'soceghezktyvjuwt', 'soceghfy', 'soceghh', 'soceghm', 'socegkqyhggxapgd', 'socegmxg', 'socehdgfumy', 'socehdgfyzuybz', 'socehfayxfj', 'socej', 'socejac', 'socejpt', 'socejzt', 'socks', 'sokcs', 'solid', 'son', 'sonpra', 'sonrpa', 'spider', 'stainless', 'stance', 'stanley', 'stiker', 'striped', 'styles', 'summit', 'sunpleon', 'swift', 'tbxhs', 'tees', 'texlon', 'titanium', 'tote', 'trailbalzer', 'trailblaezr', 'trailblazer', 'trailblzaer', 'trainer', 'traliblazer', 'trident', 'trousers', 'tsgbt', 'tuku', 'tumbler', 'uf', 'ugyx', 'uniqlo', 'ut', 'vareid', 'varied', 'vgxdgfmf', 'vhz', 'vuaktk', 'wayfarer', 'women', 'woodland', 'woven', 'wvoen', 'y2k', 'ybz', 'ydsz', 'yga', 'yyctbxhs', 'zdczyskx', 'zephyr', 'zr', 'zyskx', 'zz'])
# Kata pembuka/penutup yang tidak mengubah makna kalimat
FILLER = frozenset({"halo", "permisi", "tolong", "kak", "min", "coba", "bisa", "please", "dong", "nih", "ya", "deh", "sih", "mohon", "sekarang", "yaa", "woi", "tlg", "thx", "gan", "bang", "mba", "mbak", "mas", "sis", "bro", "makasih", "terima", "kasih"})
SINGKATAN_AMAN = {"SOP", "PDF", "SPV", "API", "QRIS", "CEO", "TCG", "COD", "WA"}

_RE_CAPS = re.compile(r"\b[A-Z]{3,}\b")
_RE_GUDANG = re.compile(r"\b(?:gudang|gdg|gduang|gudan|gudamg|gdung)\s*(?:[a-c]|[1-3]|satu|dua|tiga)\b|\bg[1-3]\b")


def norm(text: str) -> str:
    """Huruf kecil, tanda baca dibuang, spasi dirapikan."""
    t = re.sub(r"[^a-z0-9\s]", " ", str(text).lower())
    return re.sub(r"\s+", " ", t).strip()


def skeleton(text: str) -> str:
    """Kerangka kalimat: nama barang, kode, nomor/huruf gudang, dan kata filler dibuang."""
    t = str(text)
    t = _RE_CAPS.sub(lambda m: m.group(0) if m.group(0) in SINGKATAN_AMAN else " ", t)
    t = re.sub(r"#\w+", " ", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t.lower())
    t = _RE_GUDANG.sub(" gudangx ", t)
    toks = [w for w in t.split() if len(w) > 1 and not any(c.isdigit() for c in w) and w not in ENTITAS and w not in FILLER]
    return " ".join(toks)


def _tfidf(skels_fit):
    return TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True).fit(skels_fit)


def cari_bocor(teks_latih, teks_uji, ambang=0.90):
    """Mengembalikan DataFrame-like list: (idx_latih, idx_uji, alasan, kemiripan) untuk baris latih yang
    sama persis (setelah norm), kerangkanya sama, atau kerangkanya sangat mirip (cosine >= ambang)."""
    nl, nu = [norm(t) for t in teks_latih], [norm(t) for t in teks_uji]
    sl, su = [skeleton(t) for t in teks_latih], [skeleton(t) for t in teks_uji]
    vec = _tfidf(sl + su)
    A, B = vec.transform(sl), vec.transform(su)
    sim = (A @ B.T).toarray()
    set_norm_uji = {}
    for j, n in enumerate(nu):
        set_norm_uji.setdefault(n, j)
    hasil = []
    for i in range(len(nl)):
        if nl[i] in set_norm_uji:
            hasil.append((i, set_norm_uji[nl[i]], "teks sama", 1.0)); continue
        j = int(sim[i].argmax()); s = float(sim[i, j])
        if sl[i] and sl[i] == su[j]:
            hasil.append((i, j, "kerangka sama", 1.0))
        elif s >= ambang:
            hasil.append((i, j, f"sangat mirip (>= {ambang})", round(s, 3)))
    return hasil


def kelompok_cv(teks, ambang=0.85):
    """Kelompok untuk GroupKFold: kalimat dengan kerangka sangat mirip dimasukkan ke grup yang sama
    (connected components), agar kalimat 'kembar' tidak tersebar antara fold latih dan validasi."""
    sk = [skeleton(t) for t in teks]
    vec = _tfidf(sk)
    X = vec.transform(sk)
    sim = (X @ X.T).toarray()
    n = len(sk); parent = list(range(n))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    ii, jj = np.where(np.triu(sim >= ambang, k=1))
    for a, b in zip(ii, jj):
        ra, rb = find(a), find(b)
        if ra != rb: parent[ra] = rb
    return np.array([find(i) for i in range(n)])
