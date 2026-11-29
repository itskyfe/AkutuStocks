# -*- coding: utf-8 -*-
# Pra-pemrosesan teks intent StokKu. Dipakai sebagai `preprocessor` di dalam pipeline,
# jadi berkas ini HARUS ikut dikirim dan bisa di-import (satu folder dengan models/).
import re

KAMUS = {
    "brp": "berapa", "berpa": "berapa", "brapa": "berapa", "berapaa": "berapa",
    "gdg": "gudang", "gudan": "gudang", "gudamg": "gudang", "gdung": "gudang", "gudng": "gudang",
    "stk": "stok", "stck": "stok", "stoc": "stok", "stock": "stok",
    "smua": "semua", "sm": "sama", "sama2": "sama", "ama": "sama",
    "gmn": "bagaimana", "gimana": "bagaimana", "gmna": "bagaimana", "gimna": "bagaimana", "gimn": "bagaimana",
    "cr": "cara", "cra": "cara", "crnya": "caranya",
    "brg": "barang", "barng": "barang", "brang": "barang",
    "slsh": "selisih", "slisih": "selisih", "selsih": "selisih",
    "yg": "yang", "gak": "tidak", "gk": "tidak", "ga": "tidak", "tdk": "tidak",
    "udah": "sudah", "udh": "sudah", "belom": "belum",
    "kmrn": "kemarin", "kemrin": "kemarin", "hr": "hari", "ari": "hari", "bsk": "besok",
    "hist": "riwayat", "histori": "riwayat", "history": "riwayat", "riwayt": "riwayat", "log": "riwayat",
    "aktifitas": "aktivitas", "trakhir": "terakhir", "msuk": "masuk",
    "opnam": "opname", "inport": "import", "pw": "password", "pasword": "password",
    "catet": "catat", "pindahin": "pindah", "mindahin": "pindah", "ngeluarin": "keluar",
    "tlong": "tolong", "dong": "", "nih": "", "sih": "", "yaa": "", "ya": "", "deh": "",
    "ready": "tersedia", "qty": "jumlah",
    "atran": "aturan", "atuan": "aturan", "langkh": "langkah", "lngkh": "langkah",
    "ketntuan": "ketentuan", "ktentuan": "ketentuan",
}
ANGKA = {"satu": "1", "dua": "2", "tiga": "3"}

_RE_GUDANG = re.compile(r"\b(?:gudang|gdg|gudan|gudamg|gdung|g)\s?([123])\b")
_RE_GUDANG_KATA = re.compile(r"\bgudang\s(satu|dua|tiga)\b")
_RE_NONALNUM = re.compile(r"[^a-z0-9\s]")
_RE_SPASI = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    t = str(text).lower()
    t = _RE_GUDANG_KATA.sub(lambda m: "gudang " + ANGKA[m.group(1)], t)
    t = _RE_GUDANG.sub(lambda m: "gudang " + m.group(1), t)
    t = _RE_NONALNUM.sub(" ", t)
    tokens = [KAMUS.get(tok, tok) for tok in t.split()]
    return _RE_SPASI.sub(" ", " ".join(tokens)).strip()
