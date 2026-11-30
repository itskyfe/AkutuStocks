from dotenv import load_dotenv
load_dotenv(override=True)

import hmac
import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import gemini, rag
from app import intent as intent_modul
from app.intent import ModelNotLoaded, predict_intent
from app.prompts import build_prompt, build_rag_prompt, format_fallback, format_fallback_rag
from app.schemas import (INTENTS, AskRequest, AskResponse, ErrorResponse,
                         PredictIntentRequest, PredictIntentResponse)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("akutustocks")

REFUSAL = ("Maaf, saya hanya bisa membantu pertanyaan seputar stok, selisih, riwayat aktivitas, "
           "dan prosedur stok AkutuSocks.")
TIDAK_DITEMUKAN = "Data yang diminta belum ditemukan."
PROSEDUR_BELUM = ("Panduan belum memuat informasi tentang pertanyaan itu. "
                  "Silakan tanyakan kepada SPV atau lihat SOP stok AkutuSocks.")
NOTICE = {
    "QUOTA_EXCEEDED": "Layanan AI sedang sibuk, jawaban ditampilkan apa adanya dari data.",
    "AI_UNAVAILABLE": "Ringkasan AI sedang tidak tersedia, jawaban ditampilkan apa adanya dari data.",
}
KODE_HTTP = {401: "UNAUTHORIZED", 404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ok = intent_modul.model_loaded()
    if not ok:
        log.error("Model intent TIDAK termuat: %s", intent_modul.load_error())
    log.info("Model intent termuat: %s | RAG: %s", ok, rag.get_retriever().status())
    if not os.getenv("SERVICE_API_KEY"):
        log.warning("SERVICE_API_KEY belum diatur: endpoint tidak dilindungi kunci")
    yield


app = FastAPI(title="AkutuStocks AI Service", version="0.3.0", lifespan=lifespan,
              description="Klasifikasi intent pertanyaan stok, jawaban prosedur berbasis RAG, "
                          "dan penyusunan jawaban (Gen AI).")

_kunci_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def cek_kunci(kunci: str | None = Depends(_kunci_header)):
    """Jika SERVICE_API_KEY diatur, setiap panggilan wajib menyertakan header X-API-Key yang sama."""
    wajib = os.getenv("SERVICE_API_KEY")
    if wajib and not hmac.compare_digest((kunci or "").encode("utf-8"), wajib.encode("utf-8")):
        raise HTTPException(status_code=401, detail="Kunci API tidak valid atau tidak ada.")


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"code": "INVALID_INPUT",
                        "message": "Input tidak valid. Periksa kembali isi permintaan."})


@app.exception_handler(StarletteHTTPException)
async def http_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={
        "code": KODE_HTTP.get(exc.status_code, "HTTP_ERROR"), "message": str(exc.detail)})


@app.exception_handler(ModelNotLoaded)
async def model_handler(request: Request, exc: ModelNotLoaded):
    return JSONResponse(status_code=503, content={"code": "MODEL_UNAVAILABLE",
                        "message": "Model intent belum tersedia di layanan."})


@app.exception_handler(Exception)
async def error_handler(request: Request, exc: Exception):
    log.exception("Kesalahan tak terduga pada %s", request.url.path)
    return JSONResponse(status_code=500, content={"code": "INTERNAL_ERROR",
                        "message": "Terjadi kesalahan pada layanan AI."})


@app.get("/health")
def health():
    ok = intent_modul.model_loaded()
    body = {"status": "ok" if ok else "degraded", "model_loaded": ok, "rag": rag.get_retriever().status()}
    if not ok:
        body["detail"] = intent_modul.load_error()
    return JSONResponse(status_code=200 if ok else 503, content=body)


@app.post("/predict-intent", response_model=PredictIntentResponse, dependencies=[Depends(cek_kunci)],
          responses={400: {"model": ErrorResponse}, 401: {"model": ErrorResponse}, 503: {"model": ErrorResponse}})
def predict(req: PredictIntentRequest):
    intent, confidence = predict_intent(req.text)
    return PredictIntentResponse(intent=intent, confidence=round(confidence, 4))


def _passages_dari_data(data: list[dict]) -> list[rag.Passage]:
    out = []
    for i, row in enumerate(data[:rag.TOP_K_MAKS], 1):
        judul = str(row.get("judul") or f"Panduan {i}")
        teks = row.get("teks") or "; ".join(f"{k}: {v}" for k, v in row.items() if k != "judul")
        out.append(rag.Passage(id=f"data{i}", judul=judul, teks=str(teks), skor=1.0))
    return out


def _jawab_prosedur(question: str, data: list[dict]) -> AskResponse:
    passages = _passages_dari_data(data) if data else rag.get_retriever().search(question)[0]
    if not passages:
        return AskResponse(answer=PROSEDUR_BELUM, intent="prosedur_stok", source="rag", references=[])
    refs = [p.judul for p in passages]
    try:
        text = gemini.generate(build_rag_prompt(question, passages))
        return AskResponse(answer=text, intent="prosedur_stok", source="rag", references=refs)
    except gemini.GeminiQuotaExceeded:
        code = "QUOTA_EXCEEDED"
    except gemini.GeminiUnavailable:
        code = "AI_UNAVAILABLE"
    return AskResponse(answer=format_fallback_rag(passages), intent="prosedur_stok", source="fallback",
                       references=refs, notice=NOTICE[code], notice_code=code)


@app.post("/ask", response_model=AskResponse, response_model_exclude_none=True, dependencies=[Depends(cek_kunci)],
          responses={400: {"model": ErrorResponse}, 401: {"model": ErrorResponse}, 503: {"model": ErrorResponse}})
def ask(req: AskRequest):
    question = req.question.strip()
    intent = req.intent
    if intent is not None and intent not in INTENTS:
        return JSONResponse(status_code=400, content={"code": "INVALID_INPUT", "message": "Intent tidak dikenal."})
    if not intent:
        intent, _ = predict_intent(question)

    if intent == "di_luar_konteks":
        return AskResponse(answer=REFUSAL, intent=intent, source="refusal")

    if intent == "prosedur_stok":
        return _jawab_prosedur(question, req.data or [])

    data = req.data or []
    if not data:
        return AskResponse(answer=TIDAK_DITEMUKAN, intent=intent, source="database")

    try:
        text = gemini.generate(build_prompt(question, intent, data))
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
    schema = get_openapi(title=app.title, version=app.version, description=app.description, routes=app.routes)
    for path in schema.get("paths", {}).values():
        for op in path.values():
            op.get("responses", {}).pop("422", None)
    for nama in ("HTTPValidationError", "ValidationError"):
        schema.get("components", {}).get("schemas", {}).pop(nama, None)
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
