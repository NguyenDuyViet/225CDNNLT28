from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import json
from sqlalchemy.orm import joinedload
from app.models.cv import CV
from app.models.application import Application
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


# Candidate endpoints\\\
#@router.get("/browse", response_model=list[JDListResponse])
#   db: Session = Depends(get_db),
#) -> list[JDListResponse]:
#   jobs = jd_service.get_active_jobs(db)
  #  return [jd_service.to_list_response(job) for job in jobs]###
# Tìm đến phần Candidate endpoints trong file của bạn và sửa lại như sau:

@router.get("/browse", response_model=list[JDDetailResponse]) # 1. Đổi schema ở đây
async def browse_job_postings(
    db: Session = Depends(get_db),
) -> list[JDDetailResponse]:
    jobs = jd_service.get_active_jobs(db)
    # 2. Sử dụng hàm to_detail_response để lấy đầy đủ các trường (bao gồm raw_text)
    return [jd_service.to_detail_response(job) for job in jobs]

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


@router.get("/job/{job_id}/applications")
async def get_job_applications(
    job_id: int,
    db: Session = Depends(get_db),
    # BỎ current_user ở đây để không cần Token nữa
):
    # Sử dụng joinedload để ép Server lấy luôn tên ứng viên từ bảng User
    applications = db.query(Application)\
        .options(joinedload(Application.candidate))\
        .filter(Application.job_description_id == job_id)\
        .all()

    if not applications:
        return [] # Trả về mảng rỗng nếu không có ai nộp bài
    
    result = []
    for app in applications:
        # Lấy tên: ưu tiên full_name, nếu không có thì lấy email, cuối cùng là N/A
        candidate_name = "N/A"
        if app.candidate:
            candidate_name = app.candidate.full_name or app.candidate.email or "Ứng viên chưa đặt tên"

        assessment_data = None
        if app.assessment:
            assessment_data = {
                "id": app.assessment.id,
                "score": app.assessment.score,
                "is_completed": app.assessment.is_completed,
                "completed_at": app.assessment.completed_at,
            }

            # ---> ĐOẠN THÊM MỚI: TÌM CV CỦA ỨNG VIÊN <---
        cv_data = None
        if app.candidate_id:
            # Truy vấn lấy CV mới nhất mà ứng viên này đã upload
            candidate_cv = db.query(CV).filter(CV.owner_id == app.candidate_id).order_by(CV.id.desc()).first()
            if candidate_cv and candidate_cv.file_path:
                cv_data = {
                    "file_path": candidate_cv.file_path,
                    "file_name": candidate_cv.file_name
                }
        # ---------------------------------------------
            
        result.append({
            "id": app.id,
            "applied_at": app.applied_at,
            "status": app.status,
            "cover_letter": app.cover_letter,
            "candidate_name": candidate_name, # Key này phải khớp với React
            "assessment": assessment_data,
            "cv": cv_data, # <--- ĐÃ BỔ SUNG TRƯỜNG NÀY ĐỂ REACT ĐỌC ĐƯỢC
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


# 1. API lấy chi tiết 1 bài test
@router.get("/assessment/{assessment_id}")
async def get_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    # BỎ current_user ở đây
):
    assessment = assessment_service.get_assessment(db, assessment_id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Không thấy bài test")
    return assessment_service.to_detail_response(assessment)

# 2. API lấy danh sách bài test theo Job
@router.get("/job/{job_id}/assessments")
async def get_job_assessments(
    job_id: int,
    db: Session = Depends(get_db),
    # BỎ current_user ở đây
):
    # Gọi service (truyền mỗi job_id)
    assessments = assessment_service.get_job_assessments(db, job_id)
    
    if not assessments:
        return []
    
    # Dùng to_response để trả về kèm tên ứng viên cho Frontend
    return [assessment_service.to_response(a) for a in assessments]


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
