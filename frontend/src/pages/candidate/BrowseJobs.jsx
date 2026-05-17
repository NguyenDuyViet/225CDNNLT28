import { Briefcase, ArrowRight, Send, Play, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";

import AssessmentForm from "../../components/forms/AssessmentForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { useAsync } from "../../hooks/useAsync.js";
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
  
  const { execute: loadJobs, loading: jobsLoading, error: jobsError } = useAsync(jdService.browseJobs);
  const { execute: applyToJob, loading: applyLoading, error: applyError } = useAsync(jdService.applyToJob);
  const { execute: startAssessment, loading: assessmentLoading } = useAsync(jdService.startAssessment);

  useEffect(() => {
    loadJobs().then((data) => setJobs(data || []));
    jdService.getMyApplications().then((apps) => setApplications(apps || [])).catch(() => {});
  }, [loadJobs]);

  const handleApply = async (jobId, coverLetter) => {
    const application = await applyToJob({
      job_description_id: jobId,
      cover_letter: coverLetter || null,
    });
    setApplications(prev => [...prev, application]);
    if (application?.id) handleStartAssessment(jobId, application.id);
  };

  const handleStartAssessment = async (jobId, applicationId) => {
    try {
      const assessment = await startAssessment(jobId);
      setAssessmentStarted({ assessmentId: assessment.id, applicationId, jobId });
      
      const formattedQuestions = assessment.questions?.map(q => {
        if (typeof q === 'object' && q.question) return q;
        if (typeof q === 'string') {
          try { return JSON.parse(q); } catch { return { question: q, type: "short_answer" }; }
        }
        return { question: String(q), type: "short_answer" };
      }) || [];
      
      setAssessmentQuestions(formattedQuestions);
    } catch (error) {
      alert("Không thể bắt đầu bài đánh giá: " + (error.response?.data?.detail || error.message));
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
                          <>✓ Bài đánh giá hoàn tất (Điểm: {application.assessment.score?.toFixed(0)}%)</>
                        ) : (
                          <>⏱ Đang chờ làm bài đánh giá</>
                        )}
                      </p>
                    </div>
                    {!application.assessment?.is_completed && (
                      <button onClick={() => handleStartAssessment(job.id, application.id)} disabled={assessmentLoading} className="btn-primary">
                        <Play size={16} /> {assessmentLoading ? "Đang chuẩn bị..." : "Làm bài đánh giá"}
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