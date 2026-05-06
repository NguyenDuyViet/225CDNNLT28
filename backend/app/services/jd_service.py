from sqlalchemy.orm import Session

from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.jd import JDResponse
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
            created_at=jd.created_at,
        )


jd_service = JDService()
