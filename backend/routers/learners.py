from fastapi import APIRouter, HTTPException, Query
from bson import ObjectId
from bson.errors import InvalidId
from datetime import datetime

from db.mongodb import get_db
from models.learner import LearnerCreate, LearnerUpdate, LearnerResponse

router = APIRouter(prefix="/api/learners", tags=["Learners"])


def _validate_object_id(oid: str) -> ObjectId:
    """Validate and convert string to ObjectId, raise 400 on invalid."""
    try:
        return ObjectId(oid)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid ID format")


def _serialize(doc):
    doc["_id"] = str(doc["_id"])
    return doc


@router.post("/", response_model=LearnerResponse, status_code=201)
async def create_learner(learner: LearnerCreate):
    db = get_db()
    existing = await db.learners.find_one({"email": learner.email})
    if existing:
        raise HTTPException(status_code=409, detail="Email already exists")
    data = learner.model_dump()
    data["created_at"] = datetime.utcnow()
    result = await db.learners.insert_one(data)
    created = await db.learners.find_one({"_id": result.inserted_id})
    return _serialize(created)


@router.get("/")
async def list_learners(
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0),
):
    db = get_db()
    cursor = db.learners.find().skip(skip).limit(limit)
    return [_serialize(doc) async for doc in cursor]


@router.get("/{learner_id}", response_model=LearnerResponse)
async def get_learner(learner_id: str):
    db = get_db()
    oid = _validate_object_id(learner_id)
    doc = await db.learners.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Learner not found")
    return _serialize(doc)


@router.put("/{learner_id}", response_model=LearnerResponse)
async def update_learner(learner_id: str, updates: LearnerUpdate):
    oid = _validate_object_id(learner_id)
    db = get_db()
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.learners.update_one(
        {"_id": oid}, {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Learner not found")
    doc = await db.learners.find_one({"_id": oid})
    return _serialize(doc)


@router.delete("/{learner_id}", status_code=204)
async def delete_learner(learner_id: str):
    oid = _validate_object_id(learner_id)
    db = get_db()
    result = await db.learners.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Learner not found")
