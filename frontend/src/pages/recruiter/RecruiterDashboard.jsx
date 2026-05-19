import { RefreshCw, Users, Plus, Briefcase, Eye, X, FileText } from "lucide-react";
import { useEffect, useState } from "react";

import JobPostingList from "../../components/dashboard/JobPostingList.jsx";
import JobPostingForm from "../../components/forms/JobPostingForm.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { jdService } from "../../services/jdService.js";

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState("candidates");
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [errorJobs, setErrorJobs] = useState("");
  
  // State tab 1
  const [selectedJobForCandidates, setSelectedJobForCandidates] = useState(null);
  const [candidateTabApplications, setCandidateTabApplications] = useState([]);
  const [loadingCandidateTab, setLoadingCandidateTab] = useState(false);
  
  // State tab 2
  const [showJobForm, setShowJobForm] = useState(false);
  const [selectedJobApplications, setSelectedJobApplications] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobApplications, setJobApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);

  // State Modal AI
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // State tab 3
  const [selectedJobForLeaderboard, setSelectedJobForLeaderboard] = useState(null);
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const handleOpenAssessment = async (assessmentId) => {
    try {
      const data = await jdService.getAssessment(assessmentId);
      setSelectedDetail(data); 
      setIsModalOpen(true); 
    } catch (err) {
      alert("Không thể lấy chi tiết câu trả lời!");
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

  const loadCandidateTabApplications = async (jobId) => {
    setLoadingCandidateTab(true);
    try {
      const data = await jdService.getJobApplications(jobId);
      setCandidateTabApplications(data || []);
      setSelectedJobForCandidates(jobId);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || "Lỗi khi tải danh sách ứng viên");
    } finally {
      setLoadingCandidateTab(false);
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

  const loadLeaderboard = async (jobId) => {
    setLoadingLeaderboard(true);
    setSelectedJobForLeaderboard(jobId);
    try {
      const data = await jdService.getJobAssessments(jobId);
      setLeaderboardData(data || []);
    } catch (err) {
      setErrorJobs(err.response?.data?.detail || "Lỗi khi tải bảng xếp hạng");
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const tabs = [
    { id: "candidates", label: "Ứng viên", icon: Users },
    { id: "jobs", label: "Tin tuyển dụng", icon: Briefcase },
    { id: "leaderboard", label: "Bảng xếp hạng", icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Trang quản lý Nhà tuyển dụng</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">
            {activeTab === "candidates"
              ? "Ứng viên theo tin tuyển dụng"
              : activeTab === "leaderboard"
              ? "Bảng xếp hạng"
              : "Quản lý công việc"}
          </h1>
        </div>
        <button className="btn-secondary" type="button" onClick={() => loadJobs()}>
          <RefreshCw size={17} />
          Làm mới
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedJobApplications(null);
                setSelectedJobForCandidates(null);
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

      {/* ========================================================================= */}
      {/* --- TAB 1: ỨNG VIÊN --- */}
      {/* ========================================================================= */}
      {activeTab === "candidates" && !selectedJobForCandidates && (
        <Card title="Chọn tin tuyển dụng" description="Mỗi tin tuyển dụng có danh sách ứng viên riêng.">
          <div className="grid gap-3">
            {loadingJobs && <p className="text-sm text-slate-600">Đang tải danh sách tin...</p>}
            {!loadingJobs && jobs.length === 0 && (
              <EmptyState
                icon={Briefcase}
                title="Chưa có tin tuyển dụng"
                description="Tạo tin tuyển dụng để xem ứng viên ứng tuyển."
              />
            )}
            {!loadingJobs && jobs.map((job) => (
              <button
                key={job.id}
                onClick={() => loadCandidateTabApplications(job.id)}
                className="p-4 border border-slate-200 rounded-lg hover:border-brand-600 hover:bg-blue-50 transition-all text-left"
              >
                <div className="font-semibold text-slate-900">{job.title}</div>
                <div className="text-sm text-slate-600 mt-1">Xem danh sách ứng viên đã ứng tuyển</div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {activeTab === "candidates" && selectedJobForCandidates && (
        <Card
          title={`Ứng viên — ${jobs.find((j) => j.id === selectedJobForCandidates)?.title || "Tin tuyển dụng"}`}
          description="Danh sách ứng viên đã ứng tuyển cho vị trí này."
        >
          <button
            onClick={() => setSelectedJobForCandidates(null)}
            className="btn-secondary mb-4"
          >
            ← Quay lại chọn tin tuyển dụng
          </button>

          {loadingCandidateTab && <p className="text-sm text-slate-600">Đang tải danh sách ứng viên...</p>}
          {!loadingCandidateTab && candidateTabApplications.length === 0 && (
            <EmptyState
              icon={Users}
              title="Chưa có ứng viên nào"
              description="Ứng viên sẽ xuất hiện sau khi ứng tuyển vào vị trí này."
            />
          )}
          {!loadingCandidateTab && candidateTabApplications.length > 0 && (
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
                  {candidateTabApplications.map((app) => (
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
                            <span className="font-bold text-slate-900">{app.assessment.score?.toFixed(0)}/100</span>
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
                        {/* NÚT HÀNH ĐỘNG ĐỒNG BỘ */}
                        <div className="flex flex-wrap items-center gap-2">
                          {app.assessment && (
                            <button
                              onClick={() => handleOpenAssessment(app.assessment.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <Eye size={14} /> Bài test
                            </button>
                          )}
                          
                          {app.cv && app.cv.file_path ? (
                            <a
                              href={`http://localhost:8000/${app.cv.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <FileText size={14} /> Xem CV
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Chưa có CV</span>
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

      {/* ========================================================================= */}
      {/* --- TAB 2: TIN TUYỂN DỤNG --- */}
      {/* ========================================================================= */}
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
                            <span className="font-bold text-slate-900">{app.assessment.score?.toFixed(0)}/100</span>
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
                        {/* NÚT HÀNH ĐỘNG ĐỒNG BỘ */}
                        <div className="flex flex-wrap items-center gap-2">
                          {app.assessment && (
                            <button
                              onClick={() => handleOpenAssessment(app.assessment.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <Eye size={14} /> Bài test
                            </button>
                          )}
                          
                          {app.cv && app.cv.file_path ? (
                            <a
                              href={`http://localhost:8000/${app.cv.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold transition-all shadow-sm"
                            >
                              <FileText size={14} /> Xem CV
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Chưa có CV</span>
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

      {/* ========================================================================= */}
      {/* --- TAB 3: BẢNG XẾP HẠNG --- */}
      {/* ========================================================================= */}
      {activeTab === "leaderboard" && !selectedJobForLeaderboard && (
        <Card title="Chọn công việc để xem bảng xếp hạng" description="Chọn một vị trí để xem danh sách ứng viên được sắp xếp theo điểm đánh giá.">
          <div className="grid gap-3">
            {loadingJobs && <p className="text-sm text-slate-600">Đang tải danh sách bài đăng...</p>}
            {!loadingJobs && jobs.length === 0 && (
              <EmptyState
                icon={Briefcase}
                title="Chưa có tin tuyển dụng"
                description="Tạo một tin tuyển dụng trước để xem bảng xếp hạng."
              />
            )}
            {!loadingJobs && jobs.map((job) => (
              <button
                key={job.id}
                onClick={() => loadLeaderboard(job.id)}
                className="p-4 border border-slate-200 rounded-lg hover:border-brand-600 hover:bg-blue-50 transition-all text-left"
              >
                <div className="font-semibold text-slate-900">{job.title}</div>
                <div className="text-sm text-slate-600 mt-1">Xem danh sách ứng viên đã hoàn thành đánh giá</div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {activeTab === "leaderboard" && selectedJobForLeaderboard && (
        <Card title="Bảng xếp hạng ứng viên">
          <button
            onClick={() => setSelectedJobForLeaderboard(null)}
            className="btn-secondary mb-4"
          >
            ← Quay lại chọn công việc
          </button>

          {loadingLeaderboard && <p className="text-sm text-slate-600">Đang tải bảng xếp hạng...</p>}
          {!loadingLeaderboard && leaderboardData.length === 0 && (
            <EmptyState
              icon={Users}
              title="Chưa có ứng viên nào hoàn thành đánh giá"
              description="Các ứng viên sẽ xuất hiện tại đây sau khi họ hoàn thành bài đánh giá."
            />
          )}
          {!loadingLeaderboard && leaderboardData.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700">
                    <th className="px-4 py-3 text-left font-semibold">Xếp hạng</th>
                    <th className="px-4 py-3 text-left font-semibold">Tên ứng viên</th>
                    <th className="px-4 py-3 text-left font-semibold">Điểm</th>
                    <th className="px-4 py-3 text-left font-semibold">Đánh giá</th>
                    <th className="px-4 py-3 text-left font-semibold">Ngày hoàn thành</th>
                    <th className="px-4 py-3 text-left font-semibold">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboardData.map((assessment, index) => (
                    <tr key={assessment.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-white ${
                          index === 0 ? "bg-yellow-500" : 
                          index === 1 ? "bg-slate-400" : 
                          index === 2 ? "bg-orange-600" : 
                          "bg-slate-300"
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{assessment.candidate_name || assessment.candidate?.full_name || "Không xác định"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-16 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                assessment.score >= 75
                                  ? "bg-green-500"
                                  : assessment.score >= 50
                                  ? "bg-yellow-500"
                                  : "bg-red-500"
                              }`}
                              style={{ width: `${assessment.score}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-900 min-w-12">{assessment.score?.toFixed(1)}/100</span>
                        
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${
                          assessment.score >= 75
                            ? "bg-green-100 text-green-800"
                            : assessment.score >= 50
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {assessment.score >= 75 ? "🌟 Xuất sắc" : 
                           assessment.score >= 50 ? "👍 Tốt" : "💪 Cần cải thiện"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {assessment.completed_at 
                          ? new Date(assessment.completed_at).toLocaleDateString("vi-VN")
                          : "--"
                        }
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleOpenAssessment(assessment.id)}
                          className="flex items-center gap-1 text-brand-600 hover:text-brand-700 font-bold"
                        >
                          <Eye size={16} /> Chi tiết
                        </button>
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
            
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Nội dung phỏng vấn AI</h3>
                <p className="text-sm text-brand-600 font-medium">Ứng viên: {selectedDetail.candidate_name}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X size={24} className="text-slate-500" />
              </button>
            </div>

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