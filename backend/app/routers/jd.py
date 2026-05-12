from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import json

from app.core.database import get_db
from app.dependencies import get_current_user
from app.models.user import User, UserRole
from app.schemas.application import ApplicationCreate, ApplicationResponse
from app.schemas.assessment import (
    AssessmentRequest,
    AssessmentStart,
    AssessmentSubmit,
    AssessmentResponse,
    AssessmentDetailResponse,
)
from app.schemas.jd import (
    JDAnalyzeRequest,
    JDCreateRequest,
    JDResponse,
    JDListResponse,
    JDDetailResponse,
)
from app.services.application_service import application_service
from app.services.assessment_service import assessment_service
from app.services.jd_service import jd_service
from app.utils.json import loads_list


router = APIRouter(prefix="/jd", tags=["JD Processing"])


# Recruiter endpoints
@router.post("/create", response_model=JDResponse, status_code=status.HTTP_201_CREATED)
async def create_job_posting(
    payload: JDCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JDResponse:
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can create job postings"
        )
    jd = await jd_service.create_job_description(
        db,
        current_user,
        payload.title,
        payload.raw_text.strip(),
    )
    return jd_service.to_response(jd)


@router.get("/my-jobs", response_model=list[JDListResponse])
async def get_recruiter_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JDListResponse]:
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can view their jobs"
        )
    jobs = jd_service.get_recruiter_jobs(db, current_user.id)
    return [jd_service.to_list_response(job) for job in jobs]


@router.put("/{job_id}/toggle-status", response_model=JDResponse)
async def toggle_job_status(
    job_id: int,
    is_active: bool,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JDResponse:
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can modify jobs"
        )
    jd = jd_service.toggle_job_status(db, job_id, current_user.id, is_active)
    if not jd:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or you don't have permission to modify it"
        )
    return jd_service.to_response(jd)


@router.delete("/{job_id}")
async def delete_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can delete jobs"
        )
    success = jd_service.delete_job(db, job_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or you don't have permission to delete it"
        )
    return {"message": "Job deleted successfully"}


# Candidate endpoints
@router.get("/browse", response_model=list[JDListResponse])
async def browse_job_postings(
    db: Session = Depends(get_db),
) -> list[JDListResponse]:
    jobs = jd_service.get_active_jobs(db)
    return [jd_service.to_list_response(job) for job in jobs]


@router.get("/{job_id}", response_model=JDDetailResponse)
async def get_job_details(
    job_id: int,
    db: Session = Depends(get_db),
) -> JDDetailResponse:
    jd = jd_service.get_job_by_id(db, job_id)
    if not jd:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    return jd_service.to_detail_response(jd)


@router.post("/apply", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
async def apply_to_job(
    payload: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    if current_user.role != UserRole.candidate:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can apply to jobs"
        )
    application = application_service.apply_to_job(
        db,
        current_user,
        payload.job_description_id,
        payload.cover_letter,
    )
    if not application:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not apply to this job. Either the job doesn't exist, is inactive, or you already applied."
        )
    return application_service.to_response(application)


@router.get("/my-applications", response_model=list[ApplicationResponse])
async def get_my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApplicationResponse]:
    if current_user.role != UserRole.candidate:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can view their applications"
        )
    applications = application_service.get_candidate_applications(db, current_user.id)
    return [application_service.to_response(app) for app in applications]


@router.get("/job/{job_id}/applications", response_model=list[ApplicationResponse])
async def get_job_applications(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can view job applications"
        )
    applications = application_service.get_job_applications(db, job_id, current_user.id)
    if applications is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or you don't have permission to view applications"
        )
    
    # Return applications with embedded assessment data
    result = []
    for app in applications:
        response = application_service.to_response(app)
        assessment_data = None
        if app.assessment:
            assessment_data = {
                "id": app.assessment.id,
                "score": app.assessment.score,
                "is_completed": app.assessment.is_completed,
                "completed_at": app.assessment.completed_at,
            }
        result.append({
            **response.model_dump(),
            "candidate_name": app.candidate.full_name if app.candidate else "N/A",
            "assessment": assessment_data,
        })
    
    return result


# Assessment endpoints
@router.post("/assessment/start", response_model=AssessmentStart, status_code=status.HTTP_201_CREATED)
async def start_assessment(
    payload: AssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != UserRole.candidate:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can take assessments"
        )
    
    # Check if application exists
    from app.models.application import Application
    application = db.query(Application).filter(
        Application.candidate_id == current_user.id,
        Application.job_description_id == payload.job_description_id,
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You need to apply to this job first"
        )
    
    assessment = await assessment_service.create_assessment(
        db,
        current_user,
        application.id,
        payload.job_description_id,
    )
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not create assessment"
        )
    
    # Parse and format questions properly
    questions_raw = loads_list(assessment.questions)
    questions = []
    for q in questions_raw:
        if isinstance(q, dict):
            questions.append(q)
        elif isinstance(q, str):
            try:
                parsed = json.loads(q)
                if isinstance(parsed, dict):
                    questions.append(parsed)
                else:
                    questions.append({"question": q, "type": "short_answer"})
            except:
                questions.append({"question": q, "type": "short_answer"})
        else:
            questions.append({"question": str(q), "type": "short_answer"})
    
    return AssessmentStart(
        id=assessment.id,
        application_id=assessment.application_id,
        questions=questions,
        is_completed=assessment.is_completed,
        created_at=assessment.created_at,
    )


@router.post("/assessment/{assessment_id}/submit", response_model=AssessmentResponse)
async def submit_assessment(
    assessment_id: int,
    payload: AssessmentSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentResponse:
    if current_user.role != UserRole.candidate:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only candidates can submit assessments"
        )
    
    # Extract answers in order
    answer_dict = {a.question_index: a.answer for a in payload.answers}
    answers = [answer_dict.get(i, "") for i in range(len(answer_dict))]
    
    assessment = assessment_service.submit_assessment(
        db,
        assessment_id,
        current_user.id,
        answers,
    )
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment not found or already completed"
        )
    
    return assessment_service.to_response(assessment)


@router.get("/assessment/{assessment_id}", response_model=AssessmentDetailResponse)
async def get_assessment(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentDetailResponse:
    assessment = assessment_service.get_assessment(db, assessment_id, current_user.id)
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assessment not found"
        )
    
    return assessment_service.to_detail_response(assessment)


@router.get("/job/{job_id}/assessments")
async def get_job_assessments(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != UserRole.recruiter:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only recruiters can view assessments"
        )
    
    assessments = assessment_service.get_job_assessments(db, job_id, current_user.id)
    
    if assessments is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or you don't have permission to view assessments"
        )
    
    return [
        {
            "id": a.id,
            "candidate_id": a.candidate_id,
            "candidate_name": a.candidate.full_name,
            "score": a.score,
            "is_completed": a.is_completed,
            "completed_at": a.completed_at,
        }
        for a in assessments
    ]


# Analysis endpoint (existing)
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
