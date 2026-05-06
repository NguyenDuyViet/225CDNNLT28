from datetime import datetime

from pydantic import BaseModel, Field


class JDAnalyzeRequest(BaseModel):
    title: str = Field(default="Untitled Role", max_length=255)
    raw_text: str = Field(min_length=20)


class JDResponse(BaseModel):
    id: int
    creator_id: int
    title: str
    raw_text: str
    required_skills: list[str]
    responsibilities: list[str]
    created_at: datetime

    model_config = {"from_attributes": True}
