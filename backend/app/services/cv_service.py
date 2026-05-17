from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.cv import CV
from app.models.user import User
from app.schemas.cv import CVResponse
from app.services.ai_service import ai_service
from app.utils.json import dumps_list, loads_list


class CVService:
    async def create_cv(
        self,
        db: Session,
        owner: User,
        raw_text: str,
        file_name: str | None = None,
        file_path: str | None = None, # <--- 1. THÊM THAM SỐ NÀY
    ) -> CV:
        info = await ai_service.extract_cv_info(raw_text)
        cv = CV(
            owner_id=owner.id,
            file_name=file_name,
            file_path=file_path, # <--- 2. LƯU VÀO DATABASE
            raw_text=raw_text,
            extracted_skills=dumps_list(info.skills),
            experience_summary=info.experience_summary,
            education_summary=info.education_summary,
        )
        db.add(cv)
        db.commit()
        db.refresh(cv)
        return cv

    def get_latest_cv(self, db: Session, owner_id: int) -> CV | None:
        return db.scalar(
            select(CV)
            .where(CV.owner_id == owner_id)
            .order_by(desc(CV.created_at))
            .limit(1)
        )

    def to_response(self, cv: CV) -> CVResponse:
        return CVResponse(
            id=cv.id,
            owner_id=cv.owner_id,
            file_name=cv.file_name,
            file_path=cv.file_path, # <--- 3. TRẢ VỀ CHO FRONTEND
            raw_text=cv.raw_text,
            extracted_skills=loads_list(cv.extracted_skills),
            experience_summary=cv.experience_summary,
            education_summary=cv.education_summary,
            created_at=cv.created_at,
        )


cv_service = CVService()
