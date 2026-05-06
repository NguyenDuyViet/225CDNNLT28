import Badge from "../ui/Badge.jsx";

export default function SkillList({ title, items = [], tone = "blue" }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-slate-950">{title}</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.length ? (
          items.map((item) => (
            <Badge key={item} tone={tone}>
              {item}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-slate-500">No items detected.</span>
        )}
      </div>
    </div>
  );
}
