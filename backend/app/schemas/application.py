from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class ApplicationCreate(BaseModel):
    job_description_id: int
    cover_letter: Optional[str] = Field(None, max_length=2000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    candidate_id: int
    job_description_id: int
    status: str
    cover_letter: Optional[str] = None
    applied_at: Optional[str] = None
    updated_at: Optional[str] = None


class ApplicationDetailResponse(ApplicationResponse):
    candidate_name: Optional[str] = None
    job_title: Optional[str] = None
    assessment: Optional[dict] = None
    cv_id: Optional[int] = None
    cv_file_name: Optional[str] = None
    has_cv: bool = False


class CandidateCVDetailResponse(BaseModel):
    cv_id: int
    candidate_id: int
    candidate_name: Optional[str] = None
    file_name: Optional[str] = None
    raw_text: str
    extracted_skills: list[str] = []
    experience_summary: Optional[str] = None
    education_summary: Optional[str] = None
    created_at: Optional[str] = None
