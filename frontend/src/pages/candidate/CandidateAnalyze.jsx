import { FileJson, Send, UploadCloud } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Card from "../../components/ui/Card.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { cvService } from "../../services/cvService.js";

export default function CandidateCVUpload() {
  const [file, setFile] = useState(null);
  const [cvText, setCvText] = useState("");
  const navigate = useNavigate();

  // Đăng ký hook với hàm upload từ service
  const { execute, loading, error } = useAsync(cvService.upload);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      // Truyền đúng tham số mà cvService.upload yêu cầu
      const result = await execute({
        file: file,
        rawText: cvText,
        fileName: file ? file.name : "My_CV_Text"
      });

      // Nếu thành công, chuyển hướng về trang Dashboard của ứng viên
      if (result) {
        navigate("/candidate/dashboard");
      }
    } catch (err) {
      console.error("Lỗi quá trình upload:", err);
    }
  };

  // Nút bấm sẽ bị khóa nếu không có file và văn bản quá ngắn
  const isInvalid = !file && cvText.trim().length < 50;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header className="text-center">
        <p className="text-sm font-semibold text-brand-700 uppercase tracking-wider">Hồ sơ cá nhân</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Cập nhật CV của bạn</h1>
        <p className="mt-2 text-slate-600">AI sẽ tự động phân tích kỹ năng từ CV để gợi ý việc làm phù hợp.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Tải lên hồ sơ" description="Hệ thống hỗ trợ định dạng PDF, DOCX hoặc dán văn bản thô.">
          <div className="space-y-6">
            
            {/* Khu vực chọn File */}
            <div className="group relative flex min-h-[200px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 transition-all hover:border-brand-500 hover:bg-brand-50">
              <UploadCloud className={`mb-4 ${file ? 'text-brand-600' : 'text-slate-400'}`} size={48} />
              <div className="text-center">
                <input
                  type="file"
                  id="cv-upload"
                  className="hidden"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] || null);
                    if (e.target.files?.[0]) setCvText(""); // Ưu tiên file thì xóa text
                  }}
                />
                <label htmlFor="cv-upload" className="btn-secondary cursor-pointer">
                  {file ? "Thay đổi file" : "Chọn file từ máy tính"}
                </label>
                {file && <p className="mt-3 text-sm font-semibold text-brand-700">Đã chọn: {file.name}</p>}
              </div>
            </div>

            <div className="flex items-center gap-4 py-2">
              <div className="h-px flex-1 bg-slate-200"></div>
              <span className="text-xs font-bold text-slate-400 uppercase">Hoặc</span>
              <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            {/* Khu vực dán văn bản CV */}
            <div>
              <span className="label mb-2 block font-medium">Dán nội dung CV vào đây</span>
              <textarea
                className="input min-h-[240px] w-full resize-none bg-white p-4 focus:ring-2 focus:ring-brand-500"
                value={cvText}
                onChange={(e) => setCvText(e.target.value)}
                placeholder="Ví dụ: Thông tin cá nhân, kỹ năng, kinh nghiệm làm việc..."
                disabled={Boolean(file)}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              className="btn-primary w-full py-4 text-base font-bold shadow-md transition-transform active:scale-[0.98]"
              type="submit"
              disabled={loading || isInvalid}
            >
              {loading ? (
                "Đang xử lý dữ liệu AI..."
              ) : (
                <>
                  <FileJson size={18} className="mr-2" />
                  Lưu hồ sơ & Phân tích kỹ năng
                </>
              )}
            </button>
          </div>
        </Card>
      </form>
    </div>
  );
}