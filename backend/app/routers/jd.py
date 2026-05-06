from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.jd import JDAnalyzeRequest, JDResponse
from app.services.jd_service import jd_service


router = APIRouter(prefix="/jd", tags=["JD Processing"])


@router.post("/analyze", response_model=JDResponse, status_code=status.HTTP_201_CREATED)
async def analyze_job_description(
    payload: JDAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JDResponse:
    jd = await jd_service.create_job_description(
        db,
        current_user,
        payload.title,
        payload.raw_text.strip(),
    )
    return jd_service.to_response(jd)
