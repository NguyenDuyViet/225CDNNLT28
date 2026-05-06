import { RefreshCw, Users } from "lucide-react";
import { useEffect, useState } from "react";

import CandidateTable from "../../components/dashboard/CandidateTable.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { dashboardService } from "../../services/dashboardService.js";

export default function RecruiterDashboard() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCandidates = async () => {
    setLoading(true);
    setError("");
    try {
      setCandidates(await dashboardService.candidates());
    } catch (err) {
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Recruiter dashboard</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">Candidate ranking</h1>
        </div>
        <button className="btn-secondary" type="button" onClick={loadCandidates}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <Card title="Candidates" description="Sorted by AI match score from highest to lowest.">
        {loading && <p className="text-sm text-slate-600">Loading candidates...</p>}
        {!loading && error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}
        {!loading && !error && candidates.length === 0 && (
          <EmptyState
            icon={Users}
            title="No candidates yet"
            description="Analyze candidate CVs to populate the ranking dashboard."
          />
        )}
        {!loading && !error && candidates.length > 0 && <CandidateTable candidates={candidates} />}
      </Card>
    </div>
  );
}
