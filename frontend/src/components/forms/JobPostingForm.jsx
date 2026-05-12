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
        title: title || "Untitled Position",
        raw_text: rawText.trim(),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      console.error("Error creating job posting:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <Card className="w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-950">Create Job Posting</h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="label">Job Title *</span>
            <input
              className="input mt-2"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g., Senior Frontend Engineer"
              required
            />
          </label>

          <label className="block">
            <span className="label">Job Description *</span>
            <textarea
              className="input mt-2 min-h-64 resize-y"
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              placeholder="Paste the full job description including requirements, responsibilities, qualifications, etc."
              required
              minLength={20}
            />
          </label>

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error.response?.data?.detail || error.message}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={loading}
            >
              <Send size={17} />
              {loading ? "Creating..." : "Create Posting"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
