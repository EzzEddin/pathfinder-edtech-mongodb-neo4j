import re
from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime

# Strict length limits to prevent abuse (OWASP A03 — Injection prevention)
_MAX_NAME = 100
_MAX_EMAIL = 254
_MAX_FIELD = 200
_MAX_SKILLS = 30
_MAX_SKILL_LEN = 100
_EMAIL_RE = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def _sanitize(value: str) -> str:
    """Strip leading/trailing whitespace and collapse internal whitespace."""
    return " ".join(value.split())


class LearnerCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=_MAX_NAME)
    email: str = Field(..., min_length=5, max_length=_MAX_EMAIL)
    current_education: str = Field("", max_length=_MAX_FIELD)
    skills: list[str] = Field(default=[], max_length=_MAX_SKILLS)
    career_goal: str = Field("", max_length=_MAX_FIELD)
    state: str = Field("", max_length=_MAX_FIELD)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not _EMAIL_RE.match(v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("name", "current_education", "career_goal", "state")
    @classmethod
    def sanitize_strings(cls, v: str) -> str:
        return _sanitize(v)

    @field_validator("skills")
    @classmethod
    def sanitize_skills(cls, v: list[str]) -> list[str]:
        return [_sanitize(s)[:_MAX_SKILL_LEN] for s in v if s.strip()]


class LearnerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=_MAX_NAME)
    email: Optional[str] = Field(None, max_length=_MAX_EMAIL)
    current_education: Optional[str] = Field(None, max_length=_MAX_FIELD)
    skills: Optional[list[str]] = Field(None, max_length=_MAX_SKILLS)
    career_goal: Optional[str] = Field(None, max_length=_MAX_FIELD)
    state: Optional[str] = Field(None, max_length=_MAX_FIELD)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip().lower()
        if not _EMAIL_RE.match(v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("name", "current_education", "career_goal", "state")
    @classmethod
    def sanitize_strings(cls, v: Optional[str]) -> Optional[str]:
        return _sanitize(v) if v else v

    @field_validator("skills")
    @classmethod
    def sanitize_skills(cls, v: Optional[list[str]]) -> Optional[list[str]]:
        if v is None:
            return v
        return [_sanitize(s)[:_MAX_SKILL_LEN] for s in v if s.strip()]


class LearnerResponse(BaseModel):
    id: str = Field(alias="_id")
    name: str
    email: str
    current_education: str = ""
    skills: list[str] = []
    career_goal: str = ""
    state: str = ""
    created_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
