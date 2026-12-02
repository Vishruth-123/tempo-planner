from fastapi import APIRouter, Depends, Request, HTTPException
from starlette.concurrency import run_in_threadpool
from ..firebase_service import require_user, reserve_ai_request
from ..gemini_service import extract_schedule, require_key

router = APIRouter()

@router.post("/api/schedule-import")
async def upload(request: Request, user_id=Depends(require_user)):
    require_key()
    if not request.headers.get("content-type", "").startswith("application/pdf"):
        raise HTTPException(415, "Choose a PDF file")
    content = await request.body()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(413, "Choose a PDF under 5 MB")
    if b"%PDF-" not in content[:1024]:
        raise HTTPException(400, "This file is not a PDF")
    await run_in_threadpool(reserve_ai_request, user_id)
    return await run_in_threadpool(extract_schedule, content)
