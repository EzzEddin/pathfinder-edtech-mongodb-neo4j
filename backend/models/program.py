from pydantic import BaseModel, Field
from typing import Optional


class ProgramResponse(BaseModel):
    id: str = Field(alias="_id")
    name: str
    type: str
    duration: str
    sector: str
    description: str = ""
    skills_taught: list[str] = []
    leads_to_careers: list[str] = []
    cost_estimate: str = ""
    state: str = ""

    class Config:
        populate_by_name = True


class ProgramSearchQuery(BaseModel):
    q: Optional[str] = None
    sector: Optional[str] = None
    type: Optional[str] = None
    career: Optional[str] = None
    limit: int = 20
    skip: int = 0
