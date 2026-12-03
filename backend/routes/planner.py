from fastapi import APIRouter, Depends
from ..models import SavePlanner
from ..firebase_service import require_user, get_planner, save_planner

router = APIRouter()

@router.get("/api/state")
def load(user_id=Depends(require_user)):
    return get_planner(user_id)

@router.put("/api/state")
def save(body: SavePlanner, user_id=Depends(require_user)):
    return save_planner(user_id, body.data, body.revision)
