import { Briefcase, ArrowRight, Send, Play, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // Thêm import useNavigate

import AssessmentForm from "../../components/forms/AssessmentForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { jdService } from "../../services/jdService.js";
import { cvService } from "../../services/cvService.js"; // Thêm import cvService

function JobCard({ job, onApply, loading }) {
  const [showDetails, setShowDetails] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false); 
  const [coverLetter, setCoverLetter] = useState("");

  const handleApply = async () => {
    try {
      await onApply(job.id, coverLetter);
      setCoverLetter("");
      setShowDetails(false);
    } catch (error) {
      console.error("Lỗi khi ứng tuyển:", error);
    }
  };

  return (
    <Card className="p-4">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-900">{job.title}</h3>
          <p className="mt-1 text-sm text-slate-600">
            Đã đăng: {new Date(job.created_at).toLocaleDateString("vi-VN")}
          </p>
        </div>
        <Briefcase className="text-brand-600" size={24} />
      </div>

      <div className="mb-4 space-y-3">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kỹ năng yêu cầu</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {job.required_skills?.map((skill, idx) => (
              <span key={idx} className="inline-block rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Trách nhiệm chính</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {job.responsibilities?.slice(0, 3).map((resp, idx) => (
              <span key={idx} className="inline-block rounded-full bg-purple-100 px-2 py-1 text-xs text-purple-700">
                {resp}
              </span>
            ))}
            {job.responsibilities?.length > 3 && (
              <span className="text-xs text-slate-500">+{job.responsibilities.length - 3} thêm</span>
            )}
          </div>
        </div>
      </div>

      {!showDetails ? (
        <button onClick={() => setShowDetails(true)} className="btn-secondary w-full">
          <ArrowRight size={16} />
          Xem chi tiết & Ứng tuyển
        </button>
      ) : (
        <div className="space-y-4 border-t border-slate-200 pt-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Mô tả chi tiết</p>
            <div className="relative">
              <div 
                className={`text-sm text-slate-700 leading-relaxed whitespace-pre-wrap ${!isExpanded ? "line-clamp-3" : ""}`}
              >
                {job.raw_text}
              </div>
              
              {job.raw_text?.length > 150 && (
                <button 
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="mt-1 text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1"
                >
                  {isExpanded ? (
                    <><ChevronUp size={14} /> Thu gọn</>
                  ) : (
                    <><ChevronDown size={14} /> Xem thêm</>
                  )}
                </button>
              )}
            </div>
          </div>

          <label className="block">
            <span className="label text-sm font-medium text-slate-700">Thư xin việc (Không bắt buộc)</span>
            <textarea
              className="input mt-2 min-h-24 resize-y"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Hãy chia sẻ lý do bạn quan tâm đến vị trí này..."
              maxLength={2000}
            />
            <p className="mt-1 text-xs text-slate-500">{coverLetter.length}/2000 ký tự</p>
          </label>

          <div className="flex gap-2">
            <button onClick={() => { setShowDetails(false); setIsExpanded(false); }} className="btn-secondary flex-1" disabled={loading}>
              Hủy bỏ
            </button>
            <button onClick={handleApply} className="btn-primary flex-1" disabled={loading}>
              <Send size={16} />
              {loading ? "Đang xử lý..." : "Ứng tuyển ngay"}
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function BrowseJobs() {
  const navigate = useNavigate(); // Khởi tạo hook điều hướng
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [assessmentStarted, setAssessmentStarted] = useState(null);
  const [assessmentQuestions, setAssessmentQuestions] = useState(null);
  
  const { execute: loadJobs, loading: jobsLoading, error: jobsError } = useAsync(jdService.browseJobs);
  const { execute: applyToJob, loading: applyLoading } = useAsync(jdService.applyToJob);
  const { execute: startAssessmentWithProfileCV, loading: profileCvLoading } = useAsync(jdService.startAssessmentWithProfileCV);
  // Đã xóa các hook liên quan đến upload file trực tiếp vì không còn dùng

  useEffect(() => {
    loadJobs().then((data) => setJobs(data || []));
    jdService.getMyApplications().then((apps) => setApplications(apps || [])).catch(() => {});
  }, [loadJobs]);

  const formatAssessmentQuestions = (questions) =>
    questions?.map((q) => {
      if (typeof q === "object" && q.question) return q;
      if (typeof q === "string") {
        try {
          return JSON.parse(q);
        } catch {
          return { question: q, type: "short_answer" };
        }
      }
      return { question: String(q), type: "short_answer" };
    }) || [];

  const openAssessmentForm = (assessment, applicationId, jobId) => {
    setAssessmentStarted({
      assessmentId: assessment.id,
      applicationId,
      jobId,
    });
    setAssessmentQuestions(formatAssessmentQuestions(assessment.questions));
  };

  const handleApply = async (jobId, coverLetter) => {
    try {
      if (!jobId) throw new Error("Job ID is missing");

      // 1. KIỂM TRA CV TRƯỚC KHI CHO PHÉP ỨNG TUYỂN
      try {
        await cvService.getLatest();
      } catch (err) {
        // Nếu không có CV (API trả về lỗi 404), hiển thị thông báo và điều hướng
        alert("Bạn chưa upload CV! Vui lòng cập nhật hồ sơ cá nhân trước khi ứng tuyển.");
        navigate("/candidate/cv"); // LƯU Ý: Sửa lại route này nếu đường dẫn trang upload CV của bạn khác
        return; // Dừng lại, không chạy code bên dưới nữa
      }

      // 2. NẾU ĐÃ CÓ CV -> TIẾN HÀNH ỨNG TUYỂN
      const application = await applyToJob({
        job_description_id: jobId,
        cover_letter: coverLetter || null,
      });

      if (!application || !application.id) {
        throw new Error("Invalid application response from server");
      }

      setApplications((prev) => [...prev, application]);

      // 3. TẠO CÂU HỎI AI TỪ CV ĐÃ CÓ VÀ MỞ BÀI TEST
      const assessment = await startAssessmentWithProfileCV(jobId);
      if (assessment?.id) {
        openAssessmentForm(assessment, application.id, jobId);
      }
      
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        "Lỗi khi ứng tuyển. Vui lòng thử lại.";
      alert(errorMessage);
    }
  };

  const handleStartAssessment = async (jobId, applicationId) => {
    try {
      if (!jobId) throw new Error("Job ID is missing");

      // Kiểm tra lại CV một lần nữa cho chắc chắn
      try {
        await cvService.getLatest();
      } catch {
        alert("Bạn chưa có CV trong hồ sơ! Vui lòng cập nhật CV.");
        navigate("/candidate/cv");
        return;
      }

      const assessment = await startAssessmentWithProfileCV(jobId);
      if (!assessment || !assessment.id) {
        throw new Error("Invalid assessment response from server");
      }

      openAssessmentForm(assessment, applicationId, jobId);
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        "Không thể bắt đầu bài đánh giá. Vui lòng thử lại.";

      alert(errorMessage);
    }
  };

  const handleAssessmentClose = () => {
    setAssessmentStarted(null);
    setAssessmentQuestions(null);
  };

  const handleAssessmentSuccess = () => {
    jdService.getMyApplications().then((apps) => setApplications(apps || []));
  };

  const getApplicationForJob = (jobId) => applications.find(app => app.job_description_id === jobId);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-brand-700">Cơ hội nghề nghiệp</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">Tìm kiếm vị trí phù hợp</h1>
      </div>

      {jobsLoading && <Card><p className="text-sm text-slate-600">Đang tải danh sách công việc...</p></Card>}

      {!jobsLoading && jobsError && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Lỗi: {jobsError.message}
        </div>
      )}

      {!jobsLoading && jobs.length === 0 && (
        <EmptyState icon={Briefcase} title="Hiện tại không có việc làm" description="Vui lòng quay lại sau để xem các cơ hội mới." />
      )}

      <div className="grid gap-4">
        {jobs.map((job) => {
          const application = getApplicationForJob(job.id);
          return (
            <div key={job.id}>
              {application ? (
                <Card className={`p-4 ${application.assessment?.is_completed ? "border-l-4 border-l-green-500" : "border-l-4 border-l-blue-500"}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{job.title}</p>
                      <p className={`mt-1 text-sm flex items-center gap-1 ${application.assessment?.is_completed ? "text-green-700" : "text-blue-700"}`}>
                        {application.assessment?.is_completed ? (
                          <>✓ Bài đánh giá hoàn tất (Điểm: {application.assessment.score?.toFixed(0)}/100)</>
                        ) : (
                          <>⏱ Đang chờ làm bài đánh giá</>
                        )}
                      </p>
                    </div>
                    {!application.assessment?.is_completed && (
                      <button onClick={() => handleStartAssessment(job.id, application.id)} disabled={profileCvLoading} className="btn-primary">
                        <Play size={16} /> {profileCvLoading ? "Đang chuẩn bị..." : "Làm bài đánh giá"}
                      </button>
                    )}
                  </div>
                </Card>
              ) : (
                <JobCard job={job} onApply={handleApply} loading={applyLoading} />
              )}
            </div>
          );
        })}
      </div>

      {/* ĐÃ XÓA TOÀN BỘ KHỐI MODAL UPLOAD CV CŨ Ở ĐÂY */}

      {assessmentStarted && assessmentQuestions && (
        <AssessmentForm
          assessmentId={assessmentStarted.assessmentId}
          questions={assessmentQuestions}
          onClose={handleAssessmentClose}
          onSuccess={handleAssessmentSuccess}
        />
      )}

    </div>
  );
}