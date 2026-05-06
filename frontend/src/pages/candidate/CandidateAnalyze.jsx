import { FileText, Send, UploadCloud } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Card from "../../components/ui/Card.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { cvService } from "../../services/cvService.js";

export default function CandidateAnalyze() {
  const [file, setFile] = useState(null);
  const [cvText, setCvText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jdText, setJdText] = useState("");
  const navigate = useNavigate();
  const { execute, loading, error } = useAsync(cvService.analyze);

  const handleSubmit = async (event) => {
    event.preventDefault();

    let cvPayload = cvText;
    if (file) {
      const uploaded = await cvService.upload({ file });
      cvPayload = null;
      const result = await execute({
        cv_id: uploaded.id,
        job_description_text: jdText,
        job_title: jobTitle || "Untitled Role",
      });
      navigate(`/analysis/${result.id}`);
      return;
    }

    const result = await execute({
      cv_text: cvPayload,
      job_description_text: jdText,
      job_title: jobTitle || "Untitled Role",
    });
    navigate(`/analysis/${result.id}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-brand-700">Candidate analysis</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">Analyze CV against job description</h1>
      </div>

      <form className="grid gap-6 lg:grid-cols-2" onSubmit={handleSubmit}>
        <Card title="CV input" description="Upload a PDF/DOCX/TXT file or paste CV content.">
          <div className="space-y-4">
            <label className="block">
              <span className="label">Upload CV</span>
              <div className="mt-2 flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <UploadCloud className="text-slate-400" size={30} />
                <input
                  className="mt-4 block w-full max-w-xs text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700"
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
              </div>
            </label>

            <label className="block">
              <span className="label">Paste CV text</span>
              <textarea
                className="input mt-2 min-h-72 resize-y"
                value={cvText}
                onChange={(event) => setCvText(event.target.value)}
                placeholder="Paste candidate CV text here..."
                disabled={Boolean(file)}
              />
            </label>
          </div>
        </Card>

        <Card title="Job description" description="Add role context and requirements for matching.">
          <div className="space-y-4">
            <label className="block">
              <span className="label">Job title</span>
              <div className="relative mt-2">
                <FileText className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input
                  className="input pl-10"
                  value={jobTitle}
                  onChange={(event) => setJobTitle(event.target.value)}
                  placeholder="Senior Fullstack Engineer"
                />
              </div>
            </label>

            <label className="block">
              <span className="label">Job description</span>
              <textarea
                className="input mt-2 min-h-96 resize-y"
                value={jdText}
                onChange={(event) => setJdText(event.target.value)}
                placeholder="Paste job description here..."
                required
              />
            </label>

            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button
              className="btn-primary w-full"
              type="submit"
              disabled={loading || (!file && cvText.trim().length < 20) || jdText.trim().length < 20}
            >
              <Send size={17} />
              {loading ? "Analyzing..." : "Analyze match"}
            </button>
          </div>
        </Card>
      </form>
    </div>
  );
}
