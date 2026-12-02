"""Start from the repository root: python -m uvicorn backend.main:app --reload"""
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from . import config
from .routes import planner, assistant, schedule

app = FastAPI(title="Tempo API")
app.add_middleware(CORSMiddleware, allow_origins=config.FRONTEND_ORIGINS,
                   allow_methods=["GET", "PUT", "POST"], allow_headers=["Authorization", "Content-Type"])

# Read in bounded chunks before FastAPI parses JSON or a PDF, including chunked requests.
@app.middleware("http")
async def limit_uploads(request: Request, call_next):
    if request.method in ("POST", "PUT"):
        size = 0
        chunks = []
        async for chunk in request.stream():
            size += len(chunk)
            if size > 6 * 1024 * 1024:
                return JSONResponse({"error": "Request is too large (6 MB maximum)."}, status_code=413)
            chunks.append(chunk)
        request._body = b"".join(chunks)
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

@app.exception_handler(HTTPException)
async def http_error(request, error):
    return JSONResponse({"error": error.detail}, status_code=error.status_code)

@app.exception_handler(RequestValidationError)
async def validation_error(request, error):
    return JSONResponse({"error": "Check the request fields, dates, and file size."}, status_code=422)

@app.exception_handler(Exception)
async def unexpected_error(request, error):
    # Do not return credentials, upstream response bodies, or private data.
    return JSONResponse({"error": "The server could not complete this request. Check its configuration."}, status_code=500)

@app.get("/health")
def health():
    return {"status": "ok"}

app.include_router(planner.router)
app.include_router(assistant.router)
app.include_router(schedule.router)

# Optional single-server production setup: npm run build first.
dist = Path(__file__).resolve().parents[1] / "dist"
if (dist / "assets").exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

@app.get("/")
def frontend():
    if not (dist / "index.html").exists():
        raise HTTPException(503, "Frontend not built. Use npm run dev or npm run build.")
    return FileResponse(dist / "index.html")
