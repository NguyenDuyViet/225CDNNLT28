
import { RefreshCw, Users, Plus, Briefcase, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";

import CandidateTable from "../../components/dashboard/CandidateTable.jsx";
import JobPostingList from "../../components/dashboard/JobPostingList.jsx";
import JobPostingForm from "../../components/forms/JobPostingForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { dashboardService } from "../../services/dashboardService.js";
import { jdService } from "../../services/jdService.js";

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState("candidates");
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [errorCandidates, setErrorCandidates] = useState("");
  const [errorJobs, setErrorJobs] = useState("");
  const [showJobForm, setShowJobForm] = useState(false);
  const [selectedJobApplications, setSelectedJobApplications] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobApplications, setJobApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);

  const [selectedDetail, setSelectedDetail] = useState(null); // Lưu dữ liệu bài test
  const [isModalOpen, setIsModalOpen] = useState(false); // Trạng thái đóng/mở Modal

  
   const handleViewAssessment = async (assessmentId) => {
      if (!assessmentId) return;
      setLoadingAssessment(true);
      try {
        // Gọi API GET /assessment/{id}
        const data = await jdService.getAssessmentDetail(assessmentId);
        setSelectedAssessment(data);
      } catch (err) {
        alert("Không thể tải chi tiết câu trả lời");
      } finally {
        setLoadingAssessment(false);
      }
    };

  const loadCandidates = async () => {
    setLoadingCandidates(true);
    setErrorCandidates("");
    try {
      setCandidates(await dashboardService.candidates());
    } catch (err) {
      setErrorCandidates(err.response?.data?.detail || "Lỗi khi tải danh sách ứng viên");
    } finally {
      setLoadingCandidates(false);
    }
  };

  const loadJobs = async () => {
    setLoadingJobs(true);
    setErrorJobs("");
    try {
      const data = await jdService.getMyJobs();
      setJobs(data || []);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || "Lỗi khi tải danh sách tin tuyển dụng");
    } finally {
      setLoadingJobs(false);
    }
  };

  const loadJobApplications = async (jobId) => {
    setLoadingApplications(true);
    setSelectedJobId(jobId);
    try {
      const data = await jdService.getJobApplications(jobId);
      setJobApplications(data || []);
      setSelectedJobApplications(jobId);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || "Lỗi khi tải danh sách đơn ứng tuyển");
    } finally {
      setLoadingApplications(false);
    }
  };

  useEffect(() => {
    loadCandidates();
    loadJobs();
  }, []);

  const handleJobCreated = () => {
    loadJobs();
  };

  const handleJobDeleted = (jobId) => {
    setJobs(jobs.filter(j => j.id !== jobId));
  };

  const handleJobToggled = (jobId, newStatus) => {
    setJobs(jobs.map(j => j.id === jobId ? { ...j, is_active: newStatus } : j));
  };

  const tabs = [
    { id: "candidates", label: "Ứng viên", icon: Users },
    { id: "jobs", label: "Tin tuyển dụng", icon: Briefcase },
  ];

const handleOpenAssessment = async (assessmentId) => {
  try {
    // Gọi hàm getAssessment từ jdService bạn vừa gửi
    const data = await jdService.getAssessment(assessmentId);
    setSelectedDetail(data); // Lưu dữ liệu gồm candidate_name, questions, answers
    setIsModalOpen(true); // Mở Modal
  } catch (err) {
    alert("Không thể lấy chi tiết câu trả lời!");
  }
};
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Trang quản lý Nhà tuyển dụng</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">
            {activeTab === "candidates" ? "Xếp hạng ứng viên" : "Quản lý công việc"}
          </h1>
        </div>
        <button className="btn-secondary" type="button" onClick={() => {
          if (activeTab === "candidates") loadCandidates();
          else loadJobs();
        }}>
          <RefreshCw size={17} />
          Làm mới
        </button>
      </div>

      {/* Tabs - Các mục chuyển đổi */}
      <div className="flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedJobApplications(null);
              }}
              className={`flex items-center gap-2 border-b-2 px-4 py-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-brand-600 text-brand-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Ứng viên */}
      {activeTab === "candidates" && (
        <Card title="Danh sách ứng viên" description="Được sắp xếp theo điểm phù hợp của AI từ cao xuống thấp.">
          {loadingCandidates && <p className="text-sm text-slate-600">Đang tải danh sách ứng viên...</p>}
          {!loadingCandidates && errorCandidates && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errorCandidates}
            </div>
          )}
          {!loadingCandidates && !errorCandidates && candidates.length === 0 && (
            <EmptyState
              icon={Users}
              title="Chưa có ứng viên nào"
              description="Phân tích CV của ứng viên để hiển thị trên bảng xếp hạng."
            />
          )}
          {!loadingCandidates && !errorCandidates && candidates.length > 0 && (
            <CandidateTable candidates={candidates} />
          )}
        </Card>
      )}

      {/* Tab Tin tuyển dụng */}
      {activeTab === "jobs" && !selectedJobApplications && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowJobForm(true)}
              className="btn-primary"
            >
              <Plus size={17} />
              Tạo tin tuyển dụng mới
            </button>
          </div>

          <Card title="Tin tuyển dụng của bạn" description="Quản lý và theo dõi các đơn ứng tuyển cho các bài đăng của bạn.">
            {loadingJobs && <p className="text-sm text-slate-600">Đang tải danh sách bài đăng...</p>}
            {!loadingJobs && errorJobs && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {errorJobs}
              </div>
            )}
            {!loadingJobs && !errorJobs && (
              <JobPostingList
                jobs={jobs}
                onDelete={handleJobDeleted}
                onToggle={handleJobToggled}
                onViewApplications={loadJobApplications}
              />
            )}
          </Card>
        </div>
      )}

      {/* Tab Chi tiết đơn ứng tuyển của một công việc */}
      {activeTab === "jobs" && selectedJobApplications && (
        <Card title="Đơn ứng tuyển & Đánh giá kỹ năng">
          <button
            onClick={() => setSelectedJobApplications(null)}
            className="btn-secondary mb-4"
          >
            ← Quay lại danh sách tin tuyển dụng
          </button>

          {loadingApplications && <p className="text-sm text-slate-600">Đang tải thông tin đánh giá...</p>}
          {!loadingApplications && jobApplications.length === 0 && (
            <EmptyState
              icon={Users}
              title="Chưa có đơn ứng tuyển nào"
              description="Ứng viên sẽ xuất hiện tại đây sau khi họ ứng tuyển vào vị trí này."
            />
          )}
          {!loadingApplications && jobApplications.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700">
                    <th className="px-4 py-3 text-left font-semibold">Tên ứng viên</th>
                    <th className="px-4 py-3 text-left font-semibold">Ngày ứng tuyển</th>
                    <th className="px-4 py-3 text-left font-semibold">Trạng thái đánh giá</th>
                    <th className="px-4 py-3 text-left font-semibold">Điểm kiểm tra</th>
                    <th className="px-4 py-3 text-left font-semibold">Trạng thái hồ sơ</th>
                    <th className="px-4 py-3 text-left font-semibold">Thư xin việc</th>
                    <th className="px-4 py-3 text-left font-semibold">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {jobApplications.map((app) => (
                    <tr key={app.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">{app.candidate_name || "Không xác định"}</td>
                      <td className="px-4 py-3 text-slate-600">{new Date(app.applied_at).toLocaleDateString("vi-VN")}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${
                          app.assessment?.is_completed
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}>
                          {app.assessment?.is_completed ? "Đã hoàn thành" : "Đang chờ"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {app.assessment?.is_completed ? (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  app.assessment.score >= 75
                                    ? "bg-green-500"
                                    : app.assessment.score >= 50
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{ width: `${app.assessment.score}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-900">{app.assessment.score?.toFixed(0)}%</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">--</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${
                          app.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : app.status === "accepted"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {app.status === "pending" ? "Chờ duyệt" : 
                           app.status === "accepted" ? "Chấp nhận" : "Từ chối"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs italic">
                        {app.cover_letter ? app.cover_letter.substring(0, 50) + "..." : "Không có thư xin việc"}
                      </td>
                   <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Nút Xem bài test AI */}
                          {app.assessment && (
                            <button
                              onClick={() => handleOpenAssessment(app.assessment.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <Eye size={14} /> Bài test AI
                            </button>
                          )}
                          
                          {/* Nút Xem CV gốc */}
                          {app.cv && app.cv.file_path && (
                            <a
                              href={`http://localhost:8000/${app.cv.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <Briefcase size={14} /> CV Gốc
                            </a>
                          )}
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Cửa sổ tạo tin tuyển dụng mới */}
      {showJobForm && (
        <JobPostingForm
          onClose={() => setShowJobForm(false)}
          onSuccess={handleJobCreated}
        />
      )}

      {/* MODAL CHI TIẾT CÂU TRẢ LỜI */}
{isModalOpen && selectedDetail && (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col scale-in-center">
      
      {/* Header Modal */}
      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Nội dung phỏng vấn AI</h3>
          <p className="text-sm text-brand-600 font-medium">Ứng viên: {selectedDetail.candidate_name}</p>
        </div>
        <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
          <X size={24} className="text-slate-500" />
        </button>
      </div>

      {/* Nội dung Q&A */}
      <div className="p-6 overflow-y-auto space-y-6">
        {selectedDetail.questions.map((q, index) => (
          <div key={index} className="space-y-3">
            <div className="flex gap-3">
              <span className="flex-none w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
                {index + 1}
              </span>
              <p className="font-bold text-slate-800 pt-0.5">{q.question}</p>
            </div>
            <div className="ml-10 p-4 bg-slate-50 border border-slate-100 rounded-xl">
              <p className="text-slate-700 italic">
                <span className="font-bold text-slate-400 not-italic mr-2">Trả lời:</span>
                {selectedDetail.answers && selectedDetail.answers[index] 
                  ? selectedDetail.answers[index] 
                  : "Ứng viên không để lại câu trả lời."}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-100 text-right bg-slate-50">
        <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 bg-slate-950 text-white rounded-lg font-bold hover:bg-slate-800 transition-colors">
          Đóng
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}