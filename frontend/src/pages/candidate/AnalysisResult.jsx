import { ArrowLeft, FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import AnalysisDetails from "../../components/analysis/AnalysisDetails.jsx";
import ScoreCard from "../../components/analysis/ScoreCard.jsx";
import Card from "../../components/ui/Card.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { dashboardService } from "../../services/dashboardService.js";

export default function AnalysisResult() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    dashboardService
      .analysis(id)
      .then((data) => mounted && setAnalysis(data))
      .catch((err) => mounted && setError(err.response?.data?.detail || err.message))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return <div className="card p-6 text-sm text-slate-600">Loading analysis...</div>;
  }

  if (error || !analysis) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="Analysis not found"
        description={error || "The selected analysis could not be loaded."}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Analysis result</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">CV match report</h1>
        </div>
        <Link className="btn-secondary" to="/analyze">
          <ArrowLeft size={17} />
          New analysis
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <ScoreCard score={analysis.match_score} />
        <Card title="Summary">
          <p className="text-sm leading-7 text-slate-700">{analysis.summary}</p>
        </Card>
      </div>

      <AnalysisDetails analysis={analysis} />
    </div>
  );
}
