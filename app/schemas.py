from typing import Any, Optional
from pydantic import BaseModel, Field

INTENTS = ["cek_stok", "status_selisih", "riwayat_aktivitas", "prosedur_stok", "di_luar_konteks"]


class PredictIntentRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, examples=["stok kaos kaki motif X di gudang 2 berapa?"])


class PredictIntentResponse(BaseModel):
    intent: str
    confidence: float = Field(..., ge=0, le=1)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    intent: Optional[str] = Field(None, description="Hasil /predict-intent. Jika kosong, layanan memprediksi sendiri.")
    data: Optional[list[dict[str, Any]]] = Field(None, description="Data yang sudah diambil back-end dari database (stok, selisih, riwayat) atau potongan teks prosedur.")


class AskResponse(BaseModel):
    answer: str
    intent: str
    source: str = Field(..., description="database | refusal | fallback")
    notice: Optional[str] = Field(None, description="Pesan untuk pengguna bila ringkasan AI tidak tersedia.")
    notice_code: Optional[str] = Field(None, description="QUOTA_EXCEEDED | AI_UNAVAILABLE")


class ErrorResponse(BaseModel):
    code: str
    message: str
