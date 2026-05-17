from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.cv import CVResponse, CVTextRequest
from app.services.cv_service import cv_service
from app.services.file_service import file_service


router = APIRouter(prefix="/cv", tags=["CV Processing"])


@router.get("/latest", response_model=CVResponse)
async def get_latest_cv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CVResponse:
    cv = cv_service.get_latest_cv(db, current_user.id)
    if not cv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chưa có CV trong hồ sơ",
        )
    return cv_service.to_response(cv)


@router.post("/upload", response_model=CVResponse, status_code=status.HTTP_201_CREATED)
async def upload_cv(
    file: UploadFile | None = File(default=None),
    raw_text: str | None = Form(default=None),
    file_name: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CVResponse:
    if file:
        raw_text = await file_service.extract_text(file)
        file_name = file.filename

    if not raw_text or len(raw_text.strip()) < 20:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="CV text must contain at least 20 characters",
        )

    cv = await cv_service.create_cv(db, current_user, raw_text.strip(), file_name)
    return cv_service.to_response(cv)


@router.post("/text", response_model=CVResponse, status_code=status.HTTP_201_CREATED)
async def create_cv_from_text(
    payload: CVTextRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CVResponse:
    cv = await cv_service.create_cv(
        db,
        current_user,
        payload.raw_text.strip(),
        payload.file_name,
    )
    return cv_service.to_response(cv)
