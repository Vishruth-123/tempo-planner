"""One plain HTTP call to Gemini; secrets never enter the frontend bundle."""
import base64
import json
import requests
from fastapi import HTTPException
from . import config
from .models import Reply, ExtractedSchedule
from .prompts import CHAT_PROMPT, SCHEDULE_PROMPT


def require_key():
    if not config.GEMINI_API_KEY:
        raise HTTPException(503, "Set GEMINI_API_KEY in backend/.env and restart the backend. No calendar item was created.")


def generate(prompt, parts, max_tokens):
    require_key()
    try:
        response = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{config.GEMINI_MODEL}:generateContent",
            headers={"x-goog-api-key": config.GEMINI_API_KEY},
            json={"systemInstruction": {"parts": [{"text": prompt}]},
                  "contents": [{"role": "user", "parts": parts}],
                  "generationConfig": {"responseMimeType": "application/json", "maxOutputTokens": max_tokens,
                                       "temperature": 0.2, **({"thinkingConfig": {"thinkingBudget": 0}} if config.GEMINI_MODEL.startswith("gemini-2.5-") else {})}},
            timeout=60,
        )
    except requests.RequestException:
        raise HTTPException(504, "Gemini could not be reached. Try again later.")
    if response.status_code == 429:
        raise HTTPException(429, "Gemini quota reached. Wait for it to reset; no paid fallback is used.")
    if response.status_code in (401, 403, 404):
        raise HTTPException(503, "Check GEMINI_API_KEY and GEMINI_MODEL in backend/.env.")
    if not response.ok:
        raise HTTPException(502, "Gemini could not complete this request. Nothing was saved.")
    try:
        candidate = response.json()["candidates"][0]
        if candidate.get("finishReason") != "STOP":
            raise ValueError("Incomplete reply")
        text = "".join(p.get("text", "") for p in candidate["content"]["parts"] if not p.get("thought"))
        return json.loads(text)
    except (ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(502, "Gemini returned an incomplete reply. Nothing was saved.")


def validate_image(image):
    try:
        content = base64.b64decode(image.data, validate=True)
    except ValueError:
        raise HTTPException(400, "Invalid image encoding")
    if len(content) > 4 * 1024 * 1024:
        raise HTTPException(413, "Choose an image under 4 MB")
    valid = ((image.mimeType == "image/png" and content.startswith(b"\x89PNG\r\n\x1a\n")) or
             (image.mimeType == "image/jpeg" and content.startswith(b"\xff\xd8\xff")) or
             (image.mimeType == "image/webp" and content[:4] == b"RIFF" and content[8:12] == b"WEBP"))
    if not valid:
        raise HTTPException(400, "Image does not match its format. Use PNG, JPEG, or WebP.")


def chat_reply(body):
    parts = [{"text": json.dumps(body.model_dump(exclude={"image"}))}]
    if body.image:
        validate_image(body.image)
        parts.append({"inlineData": {"mimeType": body.image.mimeType, "data": body.image.data}})
    try:
        return Reply.model_validate(generate(CHAT_PROMPT, parts, 2048))
    except ValueError:
        raise HTTPException(502, "Gemini returned invalid event details. Please rephrase. Nothing was saved.")


def extract_schedule(content):
    parts = [{"inlineData": {"mimeType": "application/pdf", "data": base64.b64encode(content).decode()}},
             {"text": "Extract this class schedule for review."}]
    try:
        return ExtractedSchedule.model_validate(generate(SCHEDULE_PROMPT, parts, 8192))
    except ValueError:
        raise HTTPException(422, "Could not validate the schedule. Try a clearer PDF or enter classes manually.")
