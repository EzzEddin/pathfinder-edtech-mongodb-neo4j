from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator
from typing import Optional

from services.rag import chat
from config import settings

router = APIRouter(prefix="/api/chat", tags=["AI Chat (RAG)"])

_MAX_MESSAGE = 2000
_MAX_HISTORY = 20
_MAX_SKILLS = 30


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=_MAX_MESSAGE)
    conversation_history: list[dict] = Field(default=[], max_length=_MAX_HISTORY)
    learner_skills: list[str] = Field(default=[], max_length=_MAX_SKILLS)
    career_goal: str = Field("", max_length=200)

    @field_validator("message")
    @classmethod
    def sanitize_message(cls, v: str) -> str:
        return v.strip()

    @field_validator("conversation_history")
    @classmethod
    def validate_history(cls, v: list[dict]) -> list[dict]:
        """Only allow role/content keys, sanitize values."""
        clean = []
        for msg in v:
            role = msg.get("role", "")
            content = msg.get("content", "")
            if role not in ("user", "assistant"):
                continue
            clean.append({"role": role, "content": str(content)[:_MAX_MESSAGE]})
        return clean


class ChatResponse(BaseModel):
    reply: str
    career_goal_detected: str = ""


@router.post("/", response_model=ChatResponse)
async def ai_chat(request: ChatRequest):
    """Send a message to the AI Career Guide (RAG pipeline)."""
    if not settings.OPENAI_API_KEY.get_secret_value():
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured.",
        )

    reply = await chat(
        message=request.message,
        conversation_history=request.conversation_history,
        learner_skills=request.learner_skills,
        career_goal=request.career_goal,
    )

    # Detect career goal from message for frontend
    career_names = [
        "Data Analyst", "Data Engineer", "Data Scientist",
        "Software Developer", "Backend Developer", "Full Stack Developer",
        "Cybersecurity Analyst", "Registered Nurse (RN)", "Licensed Practical Nurse (LPN)",
        "Medical Assistant", "Electrician", "HVAC Technician",
        "Bookkeeper", "Graphic Designer", "CDL Truck Driver",
    ]
    detected = ""
    msg_lower = request.message.lower()
    for c in career_names:
        if c.lower() in msg_lower:
            detected = c
            break

    return ChatResponse(reply=reply, career_goal_detected=detected)
