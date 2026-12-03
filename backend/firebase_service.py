"""Firebase initialization, identity verification, and transactional planner saves."""
import json
from datetime import datetime, timezone
from functools import lru_cache
import firebase_admin
from firebase_admin import auth, credentials, firestore
from fastapi import Header, HTTPException
from . import config


@lru_cache
def get_app():
    path = config.FIREBASE_SERVICE_ACCOUNT_PATH
    if not path:
        raise HTTPException(503, "Set FIREBASE_SERVICE_ACCOUNT_PATH in backend/.env")
    from pathlib import Path
    file = Path(path)
    if not file.is_absolute():
        file = config.BACKEND_DIR / file
    try:
        return firebase_admin.initialize_app(credentials.Certificate(str(file)))
    except Exception:
        raise HTTPException(503, "Firebase setup failed. Check the service-account file on the server.")


def get_db():
    return firestore.client(app=get_app())


def require_user(authorization: str = Header(default="")):
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in to save your planner or use AI.")
    app = get_app()
    try:
        return auth.verify_id_token(authorization[7:], app=app)["uid"]
    except Exception:
        raise HTTPException(401, "Your sign-in expired. Sign in again.")


def get_planner(user_id):
    doc = get_db().collection("planners").document(user_id).get()
    if not doc.exists:
        return {"data": None, "revision": 0}
    return doc.to_dict()


def save_planner(user_id, planner, revision):
    data = planner.model_dump(exclude_none=True)
    if len(json.dumps(data).encode()) > 500000:
        raise HTTPException(413, "Planner is too large. Export and remove old items first.")
    db = get_db()
    ref = db.collection("planners").document(user_id)

    @firestore.transactional
    def update(transaction):
        doc = ref.get(transaction=transaction)
        current = doc.to_dict().get("revision", 0) if doc.exists else 0
        if current != revision:
            raise HTTPException(409, "Planner changed in another tab. Reload before editing.")
        transaction.set(ref, {"data": data, "revision": current + 1})
        return {"revision": current + 1}

    return update(db.transaction())


def reserve_ai_request(user_id):
    """Shared chat/PDF caps survive restarts; transactions prevent racing requests."""
    db = get_db()
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    user_ref = db.collection("ai_usage").document(f"{day}_user_{user_id}")
    site_ref = db.collection("ai_usage").document(f"{day}_site")

    @firestore.transactional
    def reserve(transaction):
        user_doc = user_ref.get(transaction=transaction)
        site_doc = site_ref.get(transaction=transaction)
        user_count = user_doc.to_dict()["count"] if user_doc.exists else 0
        site_count = site_doc.to_dict()["count"] if site_doc.exists else 0
        if user_count >= 30 or site_count >= 200:
            raise HTTPException(429, "Daily AI allowance reached. Try after midnight UTC; no paid fallback is used.")
        transaction.set(user_ref, {"count": user_count + 1})
        transaction.set(site_ref, {"count": site_count + 1})

    reserve(db.transaction())

