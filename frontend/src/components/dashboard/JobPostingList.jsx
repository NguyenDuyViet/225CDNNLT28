import { CheckCircle, Trash2, ToggleLeft, ToggleRight, Users } from "lucide-react";
import { useState } from "react";

import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { jdService } from "../../services/jdService.js";

export default function JobPostingList({ jobs, onDelete, onToggle, onViewApplications }) {
  const [updatingIds, setUpdatingIds] = useState(new Set());

  const handleDelete = async (jobId) => {
    if (!confirm("Bạn có chắc chắn muốn xóa tin tuyển dụng này không?")) return;

    try {
      await jdService.deleteJob(jobId);
      onDelete?.(jobId);
    } catch (error) {
      alert("Lỗi khi xóa tin tuyển dụng: " + error.message);
    }
  };

  const handleToggle = async (jobId, currentStatus) => {
    setUpdatingIds(prev => new Set([...prev, jobId]));
    try {
      await jdService.toggleJobStatus(jobId, !currentStatus);
      onToggle?.(jobId, !currentStatus);
    } catch (error) {
      alert("Lỗi khi cập nhật trạng thái: " + error.message);
    } finally {
      setUpdatingIds(prev => {
        const next = new Set(prev);
        next.delete(jobId);
        return next;
      });
    }
  };

  if (jobs.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Chưa có tin tuyển dụng"
        description="Hãy tạo tin tuyển dụng đầu tiên để bắt đầu thu hút ứng viên."
      />
    );
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <Card key={job.id} className="p-4 border-l-4 border-l-transparent hover:border-l-brand-500 transition-all">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <h3 className="font-bold text-slate-900 text-lg">{job.title}</h3>
              <p className="mt-1 text-sm text-slate-500">
                Ngày tạo: {new Date(job.created_at).toLocaleDateString("vi-VN")}
              </p>
              <div className="mt-3 flex gap-2 flex-wrap">
                {job.required_skills?.slice(0, 3).map((skill, idx) => (
                  <span key={idx} className="inline-block rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600 border border-blue-100">
                    {skill}
                  </span>
                ))}
                {job.required_skills?.length > 3 && (
                  <span className="text-xs text-slate-400 self-center">+{job.required_skills.length - 3} kỹ năng khác</span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {/* Nút chuyển đổi trạng thái */}
              <button
                onClick={() => handleToggle(job.id, job.is_active)}
                disabled={updatingIds.has(job.id)}
                className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition-colors ${
                  job.is_active
                    ? "bg-green-50 text-green-700 hover:bg-green-100"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {updatingIds.has(job.id) ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : job.is_active ? (
                  <ToggleRight size={18} />
                ) : (
                  <ToggleLeft size={18} />
                )}
                {job.is_active ? "Đang chạy" : "Đã tắt"}
              </button>

              {/* Nút xem danh sách ứng tuyển */}
              <button
                onClick={() => onViewApplications?.(job.id)}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Users size={16} />
                Ứng viên
              </button>

              {/* Nút xóa */}
              <button
                onClick={() => handleDelete(job.id)}
                className="flex items-center justify-center gap-2 rounded-md bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 transition-colors"
              >
                <Trash2 size={16} />
                Xóa
              </button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}