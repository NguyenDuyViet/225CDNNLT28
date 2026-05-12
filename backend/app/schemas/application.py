from datetime import datetime

from pydantic import BaseModel, Field


class ApplicationCreate(BaseModel):
    job_description_id: int
    cover_letter: str | None = Field(None, max_length=2000)


class ApplicationResponse(BaseModel):
    id: int
    candidate_id: int
    job_description_id: int
    status: str
    cover_letter: str | None
    applied_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ApplicationDetailResponse(ApplicationResponse):
    candidate_name: str | None = None
    job_title: str | None = None
