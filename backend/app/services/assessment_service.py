from datetime import datetime
from sqlalchemy.orm import Session

from sqlalchemy.orm import joinedload

from app.models.assessment import Assessment
from app.models.application import Application
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.assessment import (
    AssessmentQuestion,
    AssessmentResponse,
    AssessmentDetailResponse,
    AssessmentSubmitResponse,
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

    async def submit_assessment_async(
        self,
        db: Session,
        assessment_id: int,
        candidate_id: int,
        answers: list[str],
    ) -> tuple[Assessment, dict] | None:
        """Submit assessment answers and calculate score using AI"""
        assessment = db.query(Assessment).filter(
            Assessment.id == assessment_id,
            Assessment.candidate_id == candidate_id,
        ).first()
        
        if not assessment or assessment.is_completed:
            return None

        # Get job description for AI scoring context
        jd = db.query(JobDescription).filter(
            JobDescription.id == assessment.job_description_id
        ).first()

        # Parse questions from JSON
        from app.utils.json import loads_list
        questions_data = loads_list(assessment.questions)

        if not any(answer.strip() for answer in answers):
            return None

        # Use AI to score the assessment
        score_result = await ai_service.score_assessment(
            jd.raw_text if jd else "",
            questions_data,
            answers,
        )

        score = score_result.get("score")
        if score is None:
            return None

        # Store answers and score
        assessment.answers = dumps_list(answers)
        assessment.score = float(score)
        assessment.is_completed = True
        assessment.completed_at = datetime.utcnow()
        
        print(
            f"Assessment {assessment_id} - score={score_result['score']}% "
            f"method={score_result.get('scoring_method')} "
            f"duration_ms={score_result.get('scoring_duration_ms')} "
            f"answers={len(answers)}"
        )

        db.commit()
        db.refresh(assessment)
        return assessment, score_result

    def submit_assessment(
        self,
        db: Session,
        assessment_id: int,
        candidate_id: int,
        answers: list[str],
    ) -> Assessment | None:
        """Deprecated: Use submit_assessment_async instead"""
        assessment = db.query(Assessment).filter(
            Assessment.id == assessment_id,
            Assessment.candidate_id == candidate_id,
        ).first()
        
        if not assessment or assessment.is_completed:
            return None

        # Store answers
        assessment.answers = dumps_list(answers)
        
        # Use fallback scoring when called from sync context
        score = self._calculate_score_fallback(answers)
        assessment.score = score
        assessment.is_completed = True
        assessment.completed_at = datetime.utcnow()
        
        print(f"Assessment {assessment_id} - Fallback score: {score}% from {len(answers)} answers")
        
        db.commit()
        db.refresh(assessment)
        return assessment

    def get_assessment(self, db: Session, assessment_id: int) -> Assessment | None:
        # BỎ lọc theo candidate_id để ai cũng xem được bài này qua ID
        return db.query(Assessment)\
            .options(joinedload(Assessment.candidate))\
            .filter(Assessment.id == assessment_id)\
            .first()

    def get_job_assessments(self, db: Session, job_id: int):
        """Lấy toàn bộ bài test của Job mà không cần check người tạo Job là ai"""
        # BỎ ĐOẠN CHECK JobDescription.creator_id == recruiter_id
        
        assessments = db.query(Assessment)\
            .options(joinedload(Assessment.candidate))\
            .filter(Assessment.job_description_id == job_id)\
            .order_by(Assessment.score.desc())\
            .all()
        return assessments

    def to_submit_response(
        self, assessment: Assessment, score_meta: dict
    ) -> AssessmentSubmitResponse:
        base = self.to_response(assessment)
        return AssessmentSubmitResponse(
            **base.model_dump(),
            scoring_method=score_meta.get("scoring_method", "unknown"),
            scoring_label=score_meta.get("scoring_label", ""),
            scoring_feedback=score_meta.get("feedback"),
            scoring_duration_ms=int(score_meta.get("scoring_duration_ms") or 0),
        )

    def to_response(self, assessment: Assessment) -> AssessmentResponse:
        candidate_name = None
        if assessment.candidate:
            candidate_name = (
                assessment.candidate.full_name
                or assessment.candidate.email
                or "Ứng viên chưa đặt tên"
            )

        return AssessmentResponse(
            id=assessment.id,
            application_id=assessment.application_id,
            job_description_id=assessment.job_description_id,
            candidate_id=assessment.candidate_id,
            score=assessment.score,
            is_completed=assessment.is_completed,
            created_at=assessment.created_at,
            completed_at=assessment.completed_at,
            candidate_name=candidate_name,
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
        
        candidate_name = None
        if assessment.candidate:
            candidate_name = (
                assessment.candidate.full_name
                or assessment.candidate.email
                or "Ứng viên chưa đặt tên"
            )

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
            candidate_name=candidate_name,
        )

    def _calculate_score_fallback(self, answers: list[str]) -> float:
        """Fallback scoring based on answer length - only used if AI evaluation fails"""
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
