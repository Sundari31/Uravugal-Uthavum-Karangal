import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.exceptions import HTTPException

from app.api.v1.admin.routes import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.public.routes import router as public_router
from app.core.config import settings
from app.db.session import engine

log = logging.getLogger("uuk")


def error(status: int, code: str, message: str, details=None):
    return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status)


app = FastAPI(title="Uravugal Uthavum Karangal API", version="0.1.0",
              docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)


@app.middleware("http")
async def guard(request: Request, call_next):
    try:
        response = await call_next(request)
    except Exception:
        log.exception("Unhandled error")  # full detail stays in server logs
        response = error(500, "server_error", "Something went wrong. Please try again.")
    if request.url.path.startswith(("/api/v1/auth", "/api/v1/admin")):
        response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if settings.environment == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response


# Added last so it wraps everything, including error responses.
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_list, allow_credentials=True,
                   allow_methods=["GET", "POST", "PATCH", "DELETE"],
                   allow_headers=["Content-Type", "X-CSRF-Token"])


@app.exception_handler(HTTPException)
async def http_error(_, exc):
    return error(exc.status_code, "http_error", str(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation_error(_, exc):
    details = [{"field": ".".join(map(str, e["loc"][1:])), "message": e["msg"]} for e in exc.errors()]
    return error(422, "validation_error", "Please check the highlighted fields.", details)


@app.get("/api/v1/health", tags=["system"])
def health():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok"}


app.include_router(public_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
