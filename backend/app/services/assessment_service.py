from datetime import datetime
from sqlalchemy.orm import Session

from app.models.assessment import Assessment
from app.models.application import Application
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.assessment import (
    AssessmentQuestion,
    AssessmentResponse,
    AssessmentDetailResponse,
)
from app.services.ai_service import ai_service
from app.utils.json import dumps_list, loads_list


class AssessmentService:
    async def create_assessment(
        self,
        db: Session,
        candidate: User,
        application_id: int,
        job_description_id: int,
    ) -> Assessment | None:
        """Create a new assessment for an application"""
        # Verify application exists and belongs to candidate
        application = db.query(Application).filter(
            Application.id == application_id,
            Application.candidate_id == candidate.id,
            Application.job_description_id == job_description_id,
        ).first()
        
        if not application:
            return None

        # Check if assessment already exists
        existing = db.query(Assessment).filter(
            Assessment.application_id == application_id
        ).first()
        if existing:
            return existing

        # Get job description
        jd = db.query(JobDescription).filter(JobDescription.id == job_description_id).first()
        if not jd:
            return None

        # Generate questions
        questions_data = await ai_service.generate_assessment_questions(jd.raw_text)
        
        # Create assessment
        assessment = Assessment(
            application_id=application_id,
            job_description_id=job_description_id,
            candidate_id=candidate.id,
            questions=dumps_list([{"question": q.question, "type": q.type} for q in questions_data]),
        )
        
        db.add(assessment)
        db.commit()
        db.refresh(assessment)
        return assessment

    def submit_assessment(
        self,
        db: Session,
        assessment_id: int,
        candidate_id: int,
        answers: list[str],
    ) -> Assessment | None:
        """Submit assessment answers and calculate score"""
        assessment = db.query(Assessment).filter(
            Assessment.id == assessment_id,
            Assessment.candidate_id == candidate_id,
        ).first()
        
        if not assessment or assessment.is_completed:
            return None

        # Store answers
        assessment.answers = dumps_list(answers)
        
        # Calculate score (simple scoring: based on answer length and completeness)
        score = self._calculate_score(answers)
        assessment.score = score
        assessment.is_completed = True
        assessment.completed_at = datetime.utcnow()
        
        db.commit()
        db.refresh(assessment)
        return assessment

    def get_assessment(self, db: Session, assessment_id: int, candidate_id: int) -> Assessment | None:
        return db.query(Assessment).filter(
            Assessment.id == assessment_id,
            Assessment.candidate_id == candidate_id,
        ).first()

    def get_job_assessments(self, db: Session, job_id: int, recruiter_id: int):
        """Get all assessments for a job posting with candidate info"""
        # Verify recruiter owns the job
        jd = db.query(JobDescription).filter(
            JobDescription.id == job_id,
            JobDescription.creator_id == recruiter_id,
        ).first()
        if not jd:
            return None

        assessments = db.query(Assessment).filter(
            Assessment.job_description_id == job_id
        ).order_by(Assessment.score.desc()).all()
        return assessments

    def to_response(self, assessment: Assessment) -> AssessmentResponse:
        return AssessmentResponse(
            id=assessment.id,
            application_id=assessment.application_id,
            job_description_id=assessment.job_description_id,
            candidate_id=assessment.candidate_id,
            score=assessment.score,
            is_completed=assessment.is_completed,
            created_at=assessment.created_at,
            completed_at=assessment.completed_at,
        )

    def to_detail_response(self, assessment: Assessment) -> AssessmentDetailResponse:
        questions_data = loads_list(assessment.questions)
        questions = [
            AssessmentQuestion(
                question=q.get("question", "") if isinstance(q, dict) else str(q),
                type=q.get("type", "short_answer") if isinstance(q, dict) else "short_answer",
            )
            for q in questions_data
        ]
        
        answers = None
        if assessment.answers:
            answers = loads_list(assessment.answers)
        
        return AssessmentDetailResponse(
            id=assessment.id,
            application_id=assessment.application_id,
            job_description_id=assessment.job_description_id,
            candidate_id=assessment.candidate_id,
            score=assessment.score,
            is_completed=assessment.is_completed,
            created_at=assessment.created_at,
            completed_at=assessment.completed_at,
            questions=questions,
            answers=answers,
        )

    def _calculate_score(self, answers: list[str]) -> float:
        """Calculate assessment score based on answers"""
        if not answers:
            return 0.0
        
        total_chars = sum(len(answer.strip()) for answer in answers if answer.strip())
        avg_length = total_chars / len(answers)
        
        # Score based on answer completeness (length)
        # 100+ chars per answer = 100%, 50+ = 75%, 20+ = 50%, <20 = 25%
        if avg_length >= 100:
            return 100.0
        elif avg_length >= 50:
            return 75.0
        elif avg_length >= 20:
            return 50.0
        else:
            return 25.0


assessment_service = AssessmentService()
