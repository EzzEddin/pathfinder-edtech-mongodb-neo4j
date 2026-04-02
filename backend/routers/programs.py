from fastapi import APIRouter, HTTPException, Query
from bson import ObjectId
from bson.errors import InvalidId
from typing import Optional

from db.mongodb import get_db

router = APIRouter(prefix="/api/programs", tags=["Programs"])


def _serialize(doc):
    doc["_id"] = str(doc["_id"])
    return doc


@router.get("/")
async def list_programs(
    q: Optional[str] = Query(None, max_length=200, description="Full-text search query"),
    sector: Optional[str] = Query(None, max_length=50),
    type: Optional[str] = Query(None, alias="program_type", max_length=50),
    career: Optional[str] = Query(None, max_length=100, description="Filter by target career"),
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0),
):
    """Search and browse educational programs with filters."""
    db = get_db()
    filter_query = {}

    if q:
        filter_query["$text"] = {"$search": q}
    if sector:
        filter_query["sector"] = sector
    if type:
        filter_query["type"] = type
    if career:
        filter_query["leads_to_careers"] = career

    cursor = db.programs.find(filter_query).skip(skip).limit(limit)
    return [_serialize(doc) async for doc in cursor]


@router.get("/stats")
async def program_stats():
    """Aggregation pipeline: programs by sector and type."""
    db = get_db()

    # Programs by sector
    by_sector = await db.programs.aggregate([
        {"$group": {"_id": "$sector", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]).to_list(None)

    # Programs by type
    by_type = await db.programs.aggregate([
        {"$group": {"_id": "$type", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]).to_list(None)

    # Average skills per program
    avg_skills = await db.programs.aggregate([
        {"$project": {"skill_count": {"$size": "$skills_taught"}}},
        {"$group": {"_id": None, "avg": {"$avg": "$skill_count"}}},
    ]).to_list(None)

    return {
        "by_sector": by_sector,
        "by_type": by_type,
        "total_programs": await db.programs.count_documents({}),
        "avg_skills_per_program": round(avg_skills[0]["avg"], 1) if avg_skills else 0,
    }


@router.get("/careers")
async def list_careers():
    """List all careers from MongoDB."""
    db = get_db()
    cursor = db.careers.find()
    return [_serialize(doc) async for doc in cursor]


@router.get("/financial-aid")
async def list_financial_aid():
    """List all financial aid resources."""
    db = get_db()
    cursor = db.financial_aid.find()
    return [_serialize(doc) async for doc in cursor]


@router.get("/{program_id}")
async def get_program(program_id: str):
    try:
        oid = ObjectId(program_id)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=400, detail="Invalid ID format")
    db = get_db()
    doc = await db.programs.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Program not found")
    return _serialize(doc)
