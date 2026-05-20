from datetime import datetime

from pydantic import BaseModel, Field


class CVTextRequest(BaseModel):
    raw_text: str = Field(min_length=20)
    file_name: str | None = None


class CVResponse(BaseModel):
    id: int
    owner_id: int
    file_name: str | None
    file_path: str | None = None # <--- THÊM DÒNG NÀY ĐỂ FRONTEND NHẬN ĐƯỢC LINK
    raw_text: str
    extracted_skills: list[str]
    experience_summary: str | None
    education_summary: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
