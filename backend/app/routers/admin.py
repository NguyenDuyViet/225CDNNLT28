from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import require_roles
from app.models.analysis_result import AnalysisResult
from app.models.cv import CV
from app.models.job_description import JobDescription
from app.models.user import User, UserRole
from app.schemas.user import UserResponse, UserUpdateRequest


router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"],
    dependencies=[Depends(require_roles(UserRole.admin))],
)


@router.get("/users", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db)) -> list[User]:
    return list(db.scalars(select(User).order_by(User.created_at.desc())).all())


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    payload: UserUpdateRequest,
    db: Session = Depends(get_db),
) -> User:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/reports")
def get_reports(db: Session = Depends(get_db)) -> dict[str, int | float]:
    user_count = db.scalar(select(func.count(User.id))) or 0
    cv_count = db.scalar(select(func.count(CV.id))) or 0
    jd_count = db.scalar(select(func.count(JobDescription.id))) or 0
    analysis_count = db.scalar(select(func.count(AnalysisResult.id))) or 0
    average_score = db.scalar(select(func.avg(AnalysisResult.match_score))) or 0

    return {
        "users": user_count,
        "cvs": cv_count,
        "job_descriptions": jd_count,
        "analysis_results": analysis_count,
        "average_match_score": round(float(average_score), 2),
    }
