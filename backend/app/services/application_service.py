from sqlalchemy.orm import Session

from app.models.application import Application, ApplicationStatus
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.application import ApplicationResponse, ApplicationDetailResponse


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
        return db.query(Application).filter(Application.job_description_id == job_id).all()

    def to_response(self, application: Application) -> ApplicationResponse:
        return ApplicationResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_description_id=application.job_description_id,
            status=application.status.value,
            cover_letter=application.cover_letter,
            applied_at=application.applied_at,
            updated_at=application.updated_at,
        )

    def to_detail_response(self, application: Application) -> ApplicationDetailResponse:
        return ApplicationDetailResponse(
            id=application.id,
            candidate_id=application.candidate_id,
            job_description_id=application.job_description_id,
            status=application.status.value,
            cover_letter=application.cover_letter,
            applied_at=application.applied_at,
            updated_at=application.updated_at,
            candidate_name=application.candidate.full_name,
            job_title=application.job_description.title,
        )


application_service = ApplicationService()
