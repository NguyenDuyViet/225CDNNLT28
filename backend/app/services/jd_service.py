from sqlalchemy.orm import Session

from app.models.application import Application, ApplicationStatus
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.jd import JDResponse, JDListResponse, JDDetailResponse
from app.services.ai_service import ai_service
from app.utils.json import dumps_list, loads_list


class JDService:
    async def create_job_description(
        self,
        db: Session,
        creator: User,
        title: str,
        raw_text: str,
    ) -> JobDescription:
        info = await ai_service.extract_jd_info(raw_text)
        jd = JobDescription(
            creator_id=creator.id,
            title=title,
            raw_text=raw_text,
            required_skills=dumps_list(info.required_skills),
            responsibilities=dumps_list(info.responsibilities),
        )
        db.add(jd)
        db.commit()
        db.refresh(jd)
        return jd

    def to_response(self, jd: JobDescription) -> JDResponse:
        return JDResponse(
            id=jd.id,
            creator_id=jd.creator_id,
            title=jd.title,
            raw_text=jd.raw_text,
            required_skills=loads_list(jd.required_skills),
            responsibilities=loads_list(jd.responsibilities),
            is_active=jd.is_active,
            created_at=jd.created_at,
        )

    def to_list_response(self, jd: JobDescription) -> JDListResponse:
        return JDListResponse(
            id=jd.id,
            title=jd.title,
            required_skills=loads_list(jd.required_skills),
            responsibilities=loads_list(jd.responsibilities),
            is_active=jd.is_active,
            created_at=jd.created_at,
        )

    def to_detail_response(self, jd: JobDescription) -> JDDetailResponse:
        return JDDetailResponse(
            id=jd.id,
            title=jd.title,
            raw_text=jd.raw_text,
            creator_id=jd.creator_id,
            required_skills=loads_list(jd.required_skills),
            responsibilities=loads_list(jd.responsibilities),
            is_active=jd.is_active,
            created_at=jd.created_at,
        )

    def get_active_jobs(self, db: Session) -> list[JobDescription]:
        return db.query(JobDescription).filter(JobDescription.is_active == True).all()

    def get_job_by_id(self, db: Session, job_id: int) -> JobDescription | None:
        return db.query(JobDescription).filter(JobDescription.id == job_id).first()

    def get_recruiter_jobs(self, db: Session, recruiter_id: int) -> list[JobDescription]:
        return db.query(JobDescription).filter(JobDescription.creator_id == recruiter_id).all()

    def toggle_job_status(self, db: Session, job_id: int, recruiter_id: int, is_active: bool) -> JobDescription | None:
        jd = db.query(JobDescription).filter(
            JobDescription.id == job_id,
            JobDescription.creator_id == recruiter_id
        ).first()
        if jd:
            jd.is_active = is_active
            db.commit()
            db.refresh(jd)
        return jd

    def delete_job(self, db: Session, job_id: int, recruiter_id: int) -> bool:
        jd = db.query(JobDescription).filter(
            JobDescription.id == job_id,
            JobDescription.creator_id == recruiter_id
        ).first()
        if jd:
            db.delete(jd)
            db.commit()
            return True
        return False


jd_service = JDService()
