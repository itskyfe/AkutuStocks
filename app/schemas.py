import json
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator

INTENTS = ["cek_stok", "status_selisih", "riwayat_aktivitas", "prosedur_stok", "di_luar_konteks"]
MAX_BARIS_DATA = 200
MAX_UKURAN_DATA = 100_000  # karakter JSON


def _bersihkan(v: str) -> str:
    v = v.strip()
    if not v:
        raise ValueError("Teks tidak boleh kosong")
    return v


class PredictIntentRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, examples=["stok kaos kaki motif X di gudang 2 berapa?"])

    _v = field_validator("text")(_bersihkan)


class PredictIntentResponse(BaseModel):
    intent: str
    confidence: float = Field(..., ge=0, le=1)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    intent: Optional[str] = Field(None, description="Hasil /predict-intent. Jika kosong, layanan memprediksi sendiri.")
    data: Optional[list[dict[str, Any]]] = Field(
        None, max_length=MAX_BARIS_DATA,
        description="Data yang sudah diambil back-end dari database (stok, selisih, riwayat). "
                    "Untuk prosedur_stok boleh dikosongkan: layanan mencari sendiri di korpus panduan.")

    _v = field_validator("question")(_bersihkan)

    @field_validator("data")
    @classmethod
    def _batasi_ukuran(cls, v):
        if v is not None and len(json.dumps(v, ensure_ascii=False)) > MAX_UKURAN_DATA:
            raise ValueError("Data terlalu besar")
        return v


class AskResponse(BaseModel):
    answer: str
    intent: str
    source: str = Field(..., description="database | rag | refusal | fallback")
    references: Optional[list[str]] = Field(None, description="Judul bagian panduan yang dipakai (hanya untuk source=rag).")
    notice: Optional[str] = Field(None, description="Pesan untuk pengguna bila ringkasan AI tidak tersedia.")
    notice_code: Optional[str] = Field(None, description="QUOTA_EXCEEDED | AI_UNAVAILABLE")


class ErrorResponse(BaseModel):
    code: str
    message: str
