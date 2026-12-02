from fastapi import APIRouter, Depends
from .. import config
from ..models import ChatRequest
from ..firebase_service import require_user, reserve_ai_request
from ..gemini_service import chat_reply, require_key, validate_image

router = APIRouter()

@router.get("/api/assistant")
def status():
    return {"configured": bool(config.GEMINI_API_KEY)}

@router.post("/api/assistant")
def chat(body: ChatRequest, user_id=Depends(require_user)):
    require_key()
    if body.image:
        validate_image(body.image)
    reserve_ai_request(user_id)
    return chat_reply(body)
