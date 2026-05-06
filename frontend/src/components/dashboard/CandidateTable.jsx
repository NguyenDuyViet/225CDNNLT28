import { Eye } from "lucide-react";
import { Link } from "react-router-dom";

import ProgressBar from "../ui/ProgressBar.jsx";

export default function CandidateTable({ candidates = [] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Candidate</th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Score</th>
              <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Missing skills</th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {candidates.map((candidate) => (
              <tr key={candidate.analysis_id}>
                <td className="px-4 py-4">
                  <p className="text-sm font-semibold text-slate-950">{candidate.candidate_name}</p>
                  <p className="text-xs text-slate-500">{candidate.candidate_email}</p>
                </td>
                <td className="px-4 py-4">
                  <div className="w-36">
                    <div className="mb-2 text-sm font-semibold text-slate-900">
                      {Math.round(candidate.match_score)}%
                    </div>
                    <ProgressBar value={candidate.match_score} />
                  </div>
                </td>
                <td className="px-4 py-4">
                  <p className="max-w-sm truncate text-sm text-slate-600">
                    {candidate.missing_skills?.join(", ") || "None"}
                  </p>
                </td>
                <td className="px-4 py-4 text-right">
                  <Link className="btn-secondary px-3" to={`/analysis/${candidate.analysis_id}`}>
                    <Eye size={16} />
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
