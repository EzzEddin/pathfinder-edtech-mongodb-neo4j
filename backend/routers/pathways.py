from fastapi import APIRouter, Query
from typing import Optional

from services.pathway_engine import (
    get_full_graph,
    get_subgraph,
    find_shortest_path,
    get_skill_gap,
    get_career_recommendations,
)
from models.pathway import PathwayRequest, SkillGapRequest

router = APIRouter(prefix="/api/pathways", tags=["Pathways (Neo4j)"])


@router.get("/graph")
async def full_graph():
    """Get the entire career-pathway graph for visualization."""
    return await get_full_graph()


@router.get("/graph/{node_name}")
async def node_subgraph(node_name: str, depth: int = Query(2, ge=1, le=4)):
    """Get a subgraph centered on a specific node."""
    return await get_subgraph(node_name, depth)


@router.post("/shortest-path")
async def shortest_path(request: PathwayRequest):
    """Find shortest path between two nodes."""
    return await find_shortest_path(request.from_node, request.to_node)


@router.post("/skill-gap")
async def skill_gap(request: SkillGapRequest):
    """Analyze skill gap for a target career and recommend programs."""
    return await get_skill_gap(request.learner_skills, request.target_career)


@router.post("/recommendations")
async def career_recommendations(skills: list[str]):
    """Recommend careers based on a set of skills."""
    return await get_career_recommendations(skills)
