from datetime import datetime

from pydantic import BaseModel, Field


class AssessmentQuestion(BaseModel):
    question: str
    type: str = Field(default="short_answer")  # short_answer, multiple_choice, etc


class AssessmentRequest(BaseModel):
    job_description_id: int


class AssessmentStartWithCV(BaseModel):
    """Request to start assessment by uploading CV file"""
    job_description_id: int
    # File is handled by FastAPI's UploadFile, not in the schema


class AssessmentStart(BaseModel):
    id: int
    application_id: int
    questions: list[AssessmentQuestion]
    is_completed: bool
    created_at: datetime


class AssessmentAnswer(BaseModel):
    question_index: int
    answer: str


class AssessmentSubmit(BaseModel):
    answers: list[AssessmentAnswer]


class AssessmentResponse(BaseModel):
    id: int
    application_id: int
    job_description_id: int
    candidate_id: int
    score: float | None
    is_completed: bool
    created_at: datetime
    completed_at: datetime | None
    candidate_name: str | None = None

    model_config = {"from_attributes": True}


class AssessmentDetailResponse(AssessmentResponse):
    questions: list[AssessmentQuestion]
    answers: list[str] | None = None
    candidate_name: str | None = None


class AssessmentSubmitResponse(AssessmentResponse):
    """Returned right after submit — includes how the score was produced."""
    scoring_method: str  # ai_gemini | ai_openai | relevance_fallback | no_answers
    scoring_label: str
    scoring_feedback: str | None = None
    scoring_duration_ms: int = 0
