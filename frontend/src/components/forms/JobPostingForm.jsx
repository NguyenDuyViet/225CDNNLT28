import { Send, X } from "lucide-react";
import { useState } from "react";

import Card from "../../components/ui/Card.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { jdService } from "../../services/jdService.js";

export default function JobPostingForm({ onClose, onSuccess }) {
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const { execute, loading, error } = useAsync(jdService.createPosting);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      await execute({
        title: title || "Vị trí chưa đặt tên",
        raw_text: rawText.trim(),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      console.error("Lỗi khi tạo tin tuyển dụng:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <Card className="w-full max-w-2xl shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-950">Tạo tin tuyển dụng mới</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="label font-semibold text-slate-700">Chức danh công việc *</span>
            <input
              className="input mt-2"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="VD: Kỹ sư phần mềm cấp cao, Chuyên viên phân tích dữ liệu..."
              required
            />
          </label>

          <label className="block">
            <span className="label font-semibold text-slate-700">Mô tả công việc chi tiết *</span>
            <textarea
              className="input mt-2 min-h-64 resize-y text-sm leading-relaxed"
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              placeholder="Dán toàn bộ mô tả công việc bao gồm: yêu cầu kỹ năng, trách nhiệm, quyền lợi và bằng cấp cần thiết để AI có thể phân tích chính xác nhất..."
              required
              minLength={20}
            />
            <p className="mt-2 text-xs text-slate-400 italic">
              * Gợi ý: Nội dung càng chi tiết, AI sẽ phân tích độ phù hợp của ứng viên càng chính xác.
            </p>
          </label>

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error.response?.data?.detail || "Đã xảy ra lỗi khi lưu tin tuyển dụng. Vui lòng thử lại."}
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1 py-2.5"
              disabled={loading}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="btn-primary flex-1 py-2.5 flex items-center justify-center gap-2"
              disabled={loading}
            >
              <Send size={17} />
              {loading ? "Đang xử lý..." : "Tạo bài đăng"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}