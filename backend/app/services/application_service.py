from sqlalchemy.orm import Session, joinedload

from app.models.application import Application, ApplicationStatus
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.application import ApplicationResponse, ApplicationDetailResponse
from app.services.cv_service import cv_service


class ApplicationService:
    def apply_to_job(
        self,
        db: Session,
        candidate: User,
        job_description_id: int,
        cover_letter: str | None = None,
    ) -> Application | None:
        # Check if job exists and is active
        jd = db.query(JobDescription).filter(JobDescription.id == job_description_id).first()
        if not jd or not jd.is_active:
            return None

        # Check if candidate already applied
        existing = db.query(Application).filter(
            Application.candidate_id == candidate.id,
            Application.job_description_id == job_description_id,
        ).first()
        if existing:
            return None

        application = Application(
            candidate_id=candidate.id,
            job_description_id=job_description_id,
            cover_letter=cover_letter,
        )
        db.add(application)
        db.commit()
        db.refresh(application)
        return application

    def get_candidate_applications(self, db: Session, candidate_id: int) -> list[Application]:
        return db.query(Application).filter(Application.candidate_id == candidate_id).all()

    def get_job_applications(self, db: Session, job_id: int, recruiter_id: int) -> list[Application] | None:
        # Verify that recruiter owns the job
        jd = db.query(JobDescription).filter(
            JobDescription.id == job_id,
            JobDescription.creator_id == recruiter_id
        ).first()
        if not jd:
            return None
        
        applications = (
            db.query(Application)
            .options(
                joinedload(Application.candidate),
                joinedload(Application.assessment),
                joinedload(Application.job_description),
            )
            .filter(Application.job_description_id == job_id)
            .all()
        )
        
        # Sort by assessment score descending (completed assessments first, then by score)
        def sort_key(app):
            if app.assessment and app.assessment.score is not None:
                return (-app.assessment.score, 0)  # Negative score for descending, 0 for priority
            return (0, 1)  # No score, lower priority
        
        return sorted(applications, key=sort_key)

    def to_response(self, application: Application) -> ApplicationResponse:
        return ApplicationResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_description_id=application.job_description_id,
            status=application.status.value,
            cover_letter=application.cover_letter,
            applied_at=application.applied_at.isoformat() if application.applied_at else None,
            updated_at=application.updated_at.isoformat() if application.updated_at else None,
        )

    def to_detail_response(
        self, application: Application, db: Session | None = None
    ) -> ApplicationDetailResponse:
        candidate_name = None
        if application.candidate:
            candidate_name = (
                application.candidate.full_name
                or application.candidate.email
                or "Ứng viên chưa đặt tên"
            )

        job_title = None
        if application.job_description:
            job_title = application.job_description.title

        assessment_data = None
        if application.assessment:
            assessment_data = {
                "id": application.assessment.id,
                "score": application.assessment.score,
                "is_completed": application.assessment.is_completed,
                "completed_at": application.assessment.completed_at.isoformat()
                if application.assessment.completed_at
                else None,
            }

        cv_id = None
        cv_file_name = None
        has_cv = False
        if db is not None:
            latest_cv = cv_service.get_latest_cv(db, application.candidate_id)
            if latest_cv:
                cv_id = latest_cv.id
                cv_file_name = latest_cv.file_name
                has_cv = True

        return ApplicationDetailResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_description_id=application.job_description_id,
            status=application.status.value,
            cover_letter=application.cover_letter,
            applied_at=application.applied_at.isoformat() if application.applied_at else None,
            updated_at=application.updated_at.isoformat() if application.updated_at else None,
            candidate_name=candidate_name,
            job_title=job_title,
            assessment=assessment_data,
            cv_id=cv_id,
            cv_file_name=cv_file_name,
            has_cv=has_cv,
        )


application_service = ApplicationService()
