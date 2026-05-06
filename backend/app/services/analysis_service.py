from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.models.analysis_result import AnalysisResult
from app.models.cv import CV
from app.models.job_description import JobDescription
from app.models.user import User
from app.schemas.analysis import AnalysisResponse, CandidateRankingItem
from app.services.ai_service import ai_service
from app.services.cv_service import cv_service
from app.services.jd_service import jd_service
from app.utils.json import dumps_list, loads_list


class AnalysisService:
    async def analyze(
        self,
        db: Session,
        user: User,
        cv_id: int | None,
        cv_text: str | None,
        job_description_id: int | None,
        job_description_text: str | None,
        job_title: str,
    ) -> AnalysisResult:
        cv = db.get(CV, cv_id) if cv_id else None
        if cv is None and cv_text:
            cv = await cv_service.create_cv(db, user, cv_text)
        if cv is None:
            raise ValueError("cv_id or cv_text is required")

        jd = db.get(JobDescription, job_description_id) if job_description_id else None
        if jd is None and job_description_text:
            jd = await jd_service.create_job_description(
                db,
                user,
                job_title,
                job_description_text,
            )
        if jd is None:
            raise ValueError("job_description_id or job_description_text is required")

        match = await ai_service.match_cv_with_jd(cv.raw_text, jd.raw_text)
        result = AnalysisResult(
            cv_id=cv.id,
            job_description_id=jd.id,
            match_score=match.match_score,
            extracted_skills=dumps_list(match.extracted_skills),
            missing_skills=dumps_list(match.missing_skills),
            interview_questions=dumps_list(match.interview_questions),
            improvement_suggestions=dumps_list(match.improvement_suggestions),
            summary=match.summary,
        )
        db.add(result)
        db.commit()
        db.refresh(result)
        return result

    def get_analysis(self, db: Session, analysis_id: int) -> AnalysisResult | None:
        return db.scalar(
            select(AnalysisResult)
            .options(
                joinedload(AnalysisResult.cv).joinedload(CV.owner),
                joinedload(AnalysisResult.job_description),
            )
            .where(AnalysisResult.id == analysis_id)
        )

    def list_rankings(self, db: Session) -> list[CandidateRankingItem]:
        results = db.scalars(
            select(AnalysisResult)
            .options(joinedload(AnalysisResult.cv).joinedload(CV.owner))
            .order_by(desc(AnalysisResult.match_score), desc(AnalysisResult.created_at))
        ).all()
        return [
            CandidateRankingItem(
                candidate_id=result.cv.owner.id,
                candidate_name=result.cv.owner.full_name,
                candidate_email=result.cv.owner.email,
                cv_id=result.cv_id,
                analysis_id=result.id,
                match_score=result.match_score,
                missing_skills=loads_list(result.missing_skills),
                created_at=result.created_at,
            )
            for result in results
        ]

    def to_response(self, result: AnalysisResult) -> AnalysisResponse:
        return AnalysisResponse(
            id=result.id,
            cv_id=result.cv_id,
            job_description_id=result.job_description_id,
            match_score=result.match_score,
            extracted_skills=loads_list(result.extracted_skills),
            missing_skills=loads_list(result.missing_skills),
            interview_questions=loads_list(result.interview_questions),
            improvement_suggestions=loads_list(result.improvement_suggestions),
            summary=result.summary,
            created_at=result.created_at,
        )


analysis_service = AnalysisService()
