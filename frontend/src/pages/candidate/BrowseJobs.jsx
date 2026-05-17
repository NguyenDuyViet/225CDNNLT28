import { Briefcase, ArrowRight, Send, Play, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";

import AssessmentForm from "../../components/forms/AssessmentForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { cvService } from "../../services/cvService.js";
import { jdService } from "../../services/jdService.js";


function JobCard({ job, onApply, loading }) {
  const [showDetails, setShowDetails] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false); // Trạng thái Xem thêm cho raw_text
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
          
          {/* PHẦN HIỂN THỊ RAW_TEXT VỚI XEM THÊM */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Mô tả chi tiết</p>
            <div className="relative">
              <div 
                className={`text-sm text-slate-700 leading-relaxed whitespace-pre-wrap ${!isExpanded ? "line-clamp-3" : ""}`}
              >
                {job.raw_text}
              </div>
              
              {/* Chỉ hiện nút nếu text đủ dài (khoảng > 150 ký tự) */}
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
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [assessmentStarted, setAssessmentStarted] = useState(null);
  const [assessmentQuestions, setAssessmentQuestions] = useState(null);
  const [cvUploadState, setCVUploadState] = useState(null); // { jobId, applicationId }
  const [selectedCVFile, setSelectedCVFile] = useState(null);
  const { execute: loadJobs, loading: jobsLoading, error: jobsError } = useAsync(jdService.browseJobs);
  const { execute: applyToJob, loading: applyLoading, error: applyError } = useAsync(jdService.applyToJob);
  const { execute: startAssessment, loading: assessmentLoading } = useAsync(jdService.startAssessment);
  const { execute: startAssessmentWithCV, loading: cvAssessmentLoading } = useAsync(jdService.startAssessmentWithCV);
  const { execute: startAssessmentWithProfileCV, loading: profileCvLoading } = useAsync(
    jdService.startAssessmentWithProfileCV
  );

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

  const tryStartWithProfileCV = async (jobId, applicationId) => {
    try {
      await cvService.getLatest();
      const assessment = await startAssessmentWithProfileCV(jobId);
      if (!assessment?.id) return false;
      openAssessmentForm(assessment, applicationId, jobId);
      return true;
    } catch {
      return false;
    }
  };

  const handleApply = async (jobId, coverLetter) => {
    try {
      if (!jobId) {
        throw new Error("Job ID is missing");
      }

      const application = await applyToJob({
        job_description_id: jobId,
        cover_letter: coverLetter || null,
      });

      if (!application || !application.id) {
        throw new Error("Invalid application response from server");
      }

      setApplications((prev) => [...prev, application]);

      const startedWithProfile = await tryStartWithProfileCV(jobId, application.id);
      if (!startedWithProfile) {
        setCVUploadState({
          jobId,
          applicationId: application.id,
        });
        setSelectedCVFile(null);
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        "Lỗi khi ứng tuyển. Vui lòng thử lại.";

      alert(errorMessage);
      throw error;
    }
  };

  const handleCVFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!validTypes.includes(file.type)) {
        alert("Vui lòng tải file PDF hoặc DOCX");
        return;
      }
      setSelectedCVFile(file);
    }
  };

  const handleCVUploadAndStartAssessment = async () => {
    if (!selectedCVFile || !cvUploadState) {
      alert("Vui lòng chọn file CV");
      return;
    }

    try {
      console.log("Starting assessment with CV:", selectedCVFile.name);
      console.log("Job ID:", cvUploadState.jobId);
      console.log("File size:", selectedCVFile.size, "bytes");
      console.log("File type:", selectedCVFile.type);
      
      const assessment = await startAssessmentWithCV(cvUploadState.jobId, selectedCVFile);
      
      console.log("Assessment created with CV:", assessment);
      
      if (!assessment || !assessment.id) {
        throw new Error("Invalid assessment response from server");
      }
      
      openAssessmentForm(assessment, cvUploadState.applicationId, cvUploadState.jobId);
      setCVUploadState(null);
      setSelectedCVFile(null);
    } catch (error) {
      console.error("Error starting assessment with CV:", error);
      console.error("Full error response:", error.response);
      console.error("Error details:", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        errors: error.response?.data?.errors,
        detail: error.response?.data?.detail,
      });
      
      const errorMessage = 
        error.response?.data?.detail || 
        error.response?.data?.message ||
        (error.response?.data?.errors ? JSON.stringify(error.response.data.errors) : null) ||
        error.message || 
        "Lỗi khi xử lý CV và tạo câu hỏi. Vui lòng thử lại.";
      
      alert(errorMessage);
    }
  };

  const handleStartAssessment = async (jobId, applicationId) => {
    try {
      if (!jobId) {
        throw new Error("Job ID is missing");
      }

      const startedWithProfile = await tryStartWithProfileCV(jobId, applicationId);
      if (startedWithProfile) return;

      try {
        await cvService.getLatest();
      } catch {
        setCVUploadState({ jobId, applicationId });
        return;
      }

      const assessment = await startAssessment(jobId);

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

  const handleCVUploadCancel = () => {
    setCVUploadState(null);
    setSelectedCVFile(null);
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
                          <>✓ Bài đánh giá hoàn tất (Điểm: {application.assessment.score?.toFixed(0)}%)</>
                        ) : (
                          <>⏱ Đang chờ làm bài đánh giá</>
                        )}
                      </p>
                    </div>
                    {!application.assessment?.is_completed && (
                      <button onClick={() => handleStartAssessment(job.id, application.id)} disabled={assessmentLoading || profileCvLoading || cvAssessmentLoading} className="btn-primary">
                        <Play size={16} /> {assessmentLoading || profileCvLoading ? "Đang chuẩn bị..." : "Làm bài đánh giá"}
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

      {/* CV Upload Modal */}
      {cvUploadState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <Card className="w-full max-w-md space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Tải CV của bạn</h2>
              <p className="mt-1 text-sm text-slate-600">
                Bạn chưa có CV trong hồ sơ. Tải CV để hệ thống tạo câu hỏi đánh giá phù hợp, hoặc cập nhật CV tại mục Hồ sơ của tôi để không cần tải lại.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block">
                  <span className="label text-sm">File CV (PDF hoặc DOCX)</span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc"
                    onChange={handleCVFileSelect}
                    className="input mt-2"
                    disabled={cvAssessmentLoading}
                  />
                  <p className="mt-1 text-xs text-slate-500">Định dạng hỗ trợ: PDF, DOCX</p>
                </label>
              </div>

              {selectedCVFile && (
                <div className="rounded-md bg-blue-50 p-3">
                  <p className="text-sm text-blue-900">
                    <strong>Đã chọn:</strong> {selectedCVFile.name}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCVUploadCancel}
                className="btn-secondary flex-1"
                disabled={cvAssessmentLoading}
              >
                Hủy
              </button>
              <button
                onClick={handleCVUploadAndStartAssessment}
                className="btn-primary flex-1"
                disabled={!selectedCVFile || cvAssessmentLoading}
              >
                {cvAssessmentLoading ? "Đang xử lý CV..." : "Tạo câu hỏi"}
              </button>
            </div>

            {cvAssessmentLoading && (
              <p className="text-center text-sm text-slate-600">
                Đang đọc CV và tạo câu hỏi cá nhân hóa bằng AI...
              </p>
            )}
          </Card>
        </div>
      )}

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