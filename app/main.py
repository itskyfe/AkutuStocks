from dotenv import load_dotenv
load_dotenv(override=True)

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse

from app import gemini
from app.intent import predict_intent
from app.prompts import build_prompt, format_fallback
from app.schemas import (INTENTS, AskRequest, AskResponse, ErrorResponse,
                         PredictIntentRequest, PredictIntentResponse)

app = FastAPI(title="AkutuStocks AI Service", version="0.2.0",
              description="Klasifikasi intent pertanyaan stok dan penyusunan jawaban (Gen AI).")

REFUSAL = ("Maaf, saya hanya bisa membantu pertanyaan seputar stok, selisih, riwayat aktivitas, "
           "dan prosedur stok AkutuSocks.")
TIDAK_DITEMUKAN = "Data yang diminta belum ditemukan."
PROSEDUR_BELUM = ("Informasi prosedur belum tersedia di sistem saat ini. "
                  "Silakan tanyakan kepada SPV atau lihat SOP stok AkutuSocks.")
NOTICE = {
    "QUOTA_EXCEEDED": "Layanan AI sedang sibuk, jawaban ditampilkan apa adanya dari data.",
    "AI_UNAVAILABLE": "Ringkasan AI sedang tidak tersedia, jawaban ditampilkan apa adanya dari data.",
}


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"code": "INVALID_INPUT",
                        "message": "Input tidak valid. Periksa kembali isi pertanyaan."})


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict-intent", response_model=PredictIntentResponse,
          responses={400: {"model": ErrorResponse}})
def predict(req: PredictIntentRequest):
    intent, confidence = predict_intent(req.text.strip())
    return PredictIntentResponse(intent=intent, confidence=round(confidence, 4))


@app.post("/ask", response_model=AskResponse, response_model_exclude_none=True,
          responses={400: {"model": ErrorResponse}})
def ask(req: AskRequest):
    question = req.question.strip()
    intent = req.intent
    if intent is not None and intent not in INTENTS:
        return JSONResponse(status_code=400, content={"code": "INVALID_INPUT",
                            "message": "Intent tidak dikenal."})
    if not intent:
        intent, _ = predict_intent(question)

    if intent == "di_luar_konteks":
        return AskResponse(answer=REFUSAL, intent=intent, source="refusal")

    data = req.data or []
    if not data:
        if intent == "prosedur_stok":  # RAG belum tersedia
            return AskResponse(answer=PROSEDUR_BELUM, intent=intent, source="fallback")
        return AskResponse(answer=TIDAK_DITEMUKAN, intent=intent, source="database")

    try:
        text = gemini.generate(build_prompt(question, intent, data))
        if not text:
            raise gemini.GeminiUnavailable("Respons kosong")
        return AskResponse(answer=text, intent=intent, source="database")
    except gemini.GeminiQuotaExceeded:
        code = "QUOTA_EXCEEDED"
    except gemini.GeminiUnavailable:
        code = "AI_UNAVAILABLE"
    return AskResponse(answer=format_fallback(data), intent=intent, source="fallback",
                       notice=NOTICE[code], notice_code=code)


def custom_openapi():
    """Swagger: tampilkan 400 (bukan 422) agar sesuai kontrak API."""
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(title=app.title, version=app.version,
                         description=app.description, routes=app.routes)
    for path in schema.get("paths", {}).values():
        for op in path.values():
            op.get("responses", {}).pop("422", None)
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
