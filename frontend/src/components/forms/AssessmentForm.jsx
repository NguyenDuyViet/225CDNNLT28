import { CheckCircle, Send, X } from "lucide-react";
import { useEffect, useState, useMemo } from "react";

import Card from "../../components/ui/Card.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { jdService } from "../../services/jdService.js";

export default function AssessmentForm({ assessmentId, questions, onClose, onSuccess }) {
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [scoringInfo, setScoringInfo] = useState(null);
  const [error, setError] = useState("");
  const { execute: submitAssessment, loading } = useAsync(jdService.submitAssessment);

  // Memoize parsed questions to prevent recalculation on every render
  const parsedQuestions = useMemo(() => {
    return questions?.map((q) => {
      // If it's already an object with question property, return it
      if (typeof q === 'object' && q.question) {
        return q;
      }
      // If it's a string, try to parse it
      if (typeof q === 'string') {
        try {
          const parsed = JSON.parse(q);
          return typeof parsed === 'object' ? parsed : { question: q, type: "short_answer" };
        }
        catch {
          // If JSON parse fails, treat it as plain text
          return { question: q, type: "short_answer" };
        }
      }
      // Fallback
      return { question: String(q), type: "short_answer" };
    }) || [];
  }, [questions]);

  // Initialize answers only when parsedQuestions changes
  useEffect(() => {
    const initialAnswers = {};
    parsedQuestions.forEach((_, idx) => {
      initialAnswers[idx] = "";
    });
    setAnswers(initialAnswers);
  }, [parsedQuestions.length]); // Only depend on length to avoid unnecessary resets

  const handleAnswerChange = (index, value) => {
    setAnswers(prev => ({
      ...prev,
      [index]: value,
    }));
    console.log(`Answer ${index} changed to:`, value); // Debug log
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const submissionAnswers = Object.entries(answers).map(([idx, answer]) => ({
        question_index: parseInt(idx),
        answer: answer.trim(),
      }));

      const result = await submitAssessment(assessmentId, { answers: submissionAnswers });
      setScore(result.score);
      setScoringInfo({
        method: result.scoring_method,
        label: result.scoring_label,
        feedback: result.scoring_feedback,
        durationMs: result.scoring_duration_ms,
      });
      setSubmitted(true);
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Lỗi khi nộp bài đánh giá");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!parsedQuestions || parsedQuestions.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
        <Card className="w-full max-w-2xl p-6">
          <p className="text-center text-slate-600">Đang tải câu hỏi đánh giá...</p>
        </Card>
      </div>
    );
  }

  const handleScoreClose = () => {
    onClose?.();
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50 p-4">
        <Card className="relative w-full max-w-md p-8">
          <button
            type="button"
            onClick={handleScoreClose}
            className="absolute right-4 top-4 text-slate-500 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X size={24} />
          </button>
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="text-green-600" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-950">Đã nộp bài đánh giá!</h2>
            
            <div className="mt-6 rounded-lg bg-gradient-to-r from-green-50 to-blue-50 p-6 border border-green-200">
              <p className="text-sm font-medium text-slate-600 mb-2">Điểm đánh giá của bạn</p>
              <p className="text-5xl font-bold text-green-600">{score?.toFixed(0)}/100</p>
              <div className="mt-4 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    score >= 75
                      ? "bg-green-500"
                      : score >= 50
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600">
                {score >= 75 ? "🎉 Xuất sắc!" : score >= 50 ? "👍 Làm tốt lắm!" : "💪 Hãy tiếp tục cố gắng!"}
              </p>
              {scoringInfo && (
                <div
                  className={`mt-4 rounded-lg border px-3 py-2 text-left text-xs ${
                    scoringInfo.method?.startsWith("ai_")
                      ? "border-blue-200 bg-blue-50 text-blue-900"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  <p className="font-semibold">{scoringInfo.label}</p>
                  {scoringInfo.durationMs > 0 && (
                    <p className="mt-1 text-slate-600">
                      Thời gian xử lý: {(scoringInfo.durationMs / 1000).toFixed(1)} giây
                      {scoringInfo.method?.startsWith("ai_")
                        ? " (bình thường khi gọi AI)"
                        : " (chấm cục bộ — không gọi AI)"}
                    </p>
                  )}
                  {scoringInfo.feedback && <p className="mt-1">{scoringInfo.feedback}</p>}
                  {!scoringInfo.method?.startsWith("ai_") && (
                    <p className="mt-1 font-medium">
                      Để chấm bằng AI: cấu hình API key trong backend/.env, dùng model còn quota
                      (ví dụ GEMINI_MODEL=gemini-2.5-flash), rồi khởi động lại backend.
                    </p>
                  )}
                </div>
              )}
            </div>
            
            <p className="mt-6 text-slate-600 text-sm">
              Bài đánh giá của bạn đã được nộp thành công. Nhà tuyển dụng sẽ xem xét câu trả lời của bạn sớm.
            </p>
            <button
              type="button"
              onClick={handleScoreClose}
              className="btn-primary mt-6 w-full"
            >
              Đóng
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50 overflow-y-auto p-4 pt-8">
      <Card className="w-full max-w-2xl my-6 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 mb-6 flex items-center justify-between bg-white pb-4">
          <h2 className="text-2xl font-bold text-slate-950">Đánh giá công việc</h2>
          <button
            onClick={onClose}
            disabled={loading || isSubmitting}
            className="text-slate-500 hover:text-slate-700 disabled:opacity-50 flex-shrink-0"
          >
            <X size={24} />
          </button>
        </div>

        <p className="mb-6 text-sm text-slate-600">
          Vui lòng trả lời đầy đủ và trung thực tất cả {parsedQuestions.length} câu hỏi. 
          Bài đánh giá của bạn sẽ được nhà tuyển dụng xem xét.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {parsedQuestions.map((q, idx) => (
            <div key={idx} className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex items-start gap-3 mb-3">
                <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
                  {idx + 1}
                </div>
                <p className="text-sm font-medium text-slate-900 pt-0.5">
                  {q.question || q}
                </p>
              </div>
              <textarea
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent min-h-24 resize-y text-slate-900 placeholder-slate-400"
                value={answers[idx] || ""}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
                placeholder={`Câu trả lời của bạn cho câu hỏi ${idx + 1}...`}
                required
              />
              <p className="text-xs text-slate-500 text-right">
                {(answers[idx] || "").length} ký tự
              </p>
            </div>
          ))}

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="sticky bottom-0 bg-white flex gap-3 border-t border-slate-200 pt-6 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading || isSubmitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={loading || isSubmitting}
            >
              <Send size={17} />
              {isSubmitting ? "Đang chấm bài (AI có thể mất 10–30 giây)..." : "Nộp bài đánh giá"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}