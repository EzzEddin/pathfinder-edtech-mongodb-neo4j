from pydantic import BaseModel, Field


class PathwayRequest(BaseModel):
    from_node: str = Field(..., min_length=1, max_length=200)
    to_node: str = Field(..., min_length=1, max_length=200)
    node_type: str = Field("Career", max_length=50)


class SkillGapRequest(BaseModel):
    learner_skills: list[str] = Field(default=[], max_length=30)
    target_career: str = Field(..., min_length=1, max_length=200)


class GraphData(BaseModel):
    nodes: list[dict]
    edges: list[dict]
