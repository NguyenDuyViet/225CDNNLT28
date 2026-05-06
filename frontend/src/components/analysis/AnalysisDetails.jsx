import { HelpCircle, Sparkles } from "lucide-react";

import Card from "../ui/Card.jsx";
import SkillList from "./SkillList.jsx";

export default function AnalysisDetails({ analysis }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Skills">
        <div className="space-y-6">
          <SkillList title="Extracted skills" items={analysis.extracted_skills} tone="green" />
          <SkillList title="Missing skills" items={analysis.missing_skills} tone="red" />
        </div>
      </Card>

      <Card title="AI suggestions">
        <ul className="space-y-3">
          {(analysis.improvement_suggestions || []).map((suggestion) => (
            <li key={suggestion} className="flex gap-3 text-sm leading-6 text-slate-700">
              <Sparkles className="mt-1 shrink-0 text-brand-600" size={16} />
              {suggestion}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Interview questions" className="lg:col-span-2">
        <ol className="grid gap-3 md:grid-cols-2">
          {(analysis.interview_questions || []).map((question, index) => (
            <li key={question} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex gap-3">
                <HelpCircle className="mt-0.5 shrink-0 text-brand-600" size={18} />
                <span className="text-sm font-medium leading-6 text-slate-800">
                  {index + 1}. {question}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
