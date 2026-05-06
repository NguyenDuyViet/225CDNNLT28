export default function ProgressBar({ value, size = "md" }) {
  const percentage = Math.max(0, Math.min(100, Number(value) || 0));
  const height = size === "lg" ? "h-4" : "h-2.5";

  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-200 ${height}`}>
      <div
        className="h-full rounded-full bg-brand-600 transition-all"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
