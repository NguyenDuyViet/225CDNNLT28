from datetime import datetime

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    cv_id: int | None = None
    cv_text: str | None = Field(default=None, min_length=20)
    job_description_id: int | None = None
    job_description_text: str | None = Field(default=None, min_length=20)
    job_title: str = "Untitled Role"


class AnalysisResponse(BaseModel):
    id: int
    cv_id: int
    job_description_id: int
    match_score: float
    extracted_skills: list[str]
    missing_skills: list[str]
    interview_questions: list[str]
    improvement_suggestions: list[str]
    summary: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class CandidateRankingItem(BaseModel):
    candidate_id: int
    candidate_name: str
    candidate_email: str
    cv_id: int
    analysis_id: int
    match_score: float
    missing_skills: list[str]
    created_at: datetime
