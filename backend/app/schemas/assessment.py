from datetime import datetime

from pydantic import BaseModel, Field


class AssessmentQuestion(BaseModel):
    question: str
    type: str = Field(default="short_answer")  # short_answer, multiple_choice, etc


class AssessmentRequest(BaseModel):
    job_description_id: int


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

    model_config = {"from_attributes": True}


class AssessmentDetailResponse(AssessmentResponse):
    questions: list[AssessmentQuestion]
    answers: list[str] | None = None
