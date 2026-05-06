import { Award } from "lucide-react";

import ProgressBar from "../ui/ProgressBar.jsx";

export default function ScoreCard({ score }) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">Match score</p>
          <p className="mt-2 text-4xl font-bold text-slate-950">{Math.round(score || 0)}%</p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Award size={26} />
        </div>
      </div>
      <div className="mt-5">
        <ProgressBar value={score} size="lg" />
      </div>
    </div>
  );
}
