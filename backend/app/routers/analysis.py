from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models.user import User, UserRole
from app.schemas.analysis import AnalysisResponse, AnalyzeRequest, CandidateRankingItem
from app.services.analysis_service import analysis_service


router = APIRouter(tags=["Analysis"])


@router.post("/cv/analyze", response_model=AnalysisResponse, status_code=status.HTTP_201_CREATED)
async def analyze_cv_against_jd(
    payload: AnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    try:
        result = await analysis_service.analyze(
            db=db,
            user=current_user,
            cv_id=payload.cv_id,
            cv_text=payload.cv_text,
            job_description_id=payload.job_description_id,
            job_description_text=payload.job_description_text,
            job_title=payload.job_title,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    return analysis_service.to_response(result)


@router.get(
    "/candidates",
    response_model=list[CandidateRankingItem],
    dependencies=[Depends(require_roles(UserRole.recruiter, UserRole.admin))],
)
def list_candidates(db: Session = Depends(get_db)) -> list[CandidateRankingItem]:
    return analysis_service.list_rankings(db)


@router.get("/analysis/{analysis_id}", response_model=AnalysisResponse)
def get_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    result = analysis_service.get_analysis(db, analysis_id)
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")

    owns_result = result.cv.owner_id == current_user.id
    can_view_all = current_user.role in {UserRole.recruiter, UserRole.admin}
    if not owns_result and not can_view_all:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )
    return analysis_service.to_response(result)
