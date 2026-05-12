import { BarChart3, ClipboardCheck, FileSearch, ShieldCheck, Users, Briefcase } from "lucide-react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.jsx";

const navItems = [
  { label: "Analyze", href: "/analyze", icon: FileSearch, roles: ["candidate", "recruiter", "admin"] },
  { label: "Browse Jobs", href: "/browse-jobs", icon: Briefcase, roles: ["candidate"] },
  { label: "Recruiter", href: "/recruiter", icon: Users, roles: ["recruiter", "admin"] },
  { label: "Admin", href: "/admin", icon: ShieldCheck, roles: ["admin"] },
];

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 bg-white lg:block">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand-600 text-white">
            <ClipboardCheck size={21} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-950">AI Recruitment</p>
            <p className="text-xs text-slate-500">CV analysis system</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-4 py-5">
          {navItems
            .filter((item) => item.roles.includes(user?.role || "candidate"))
            .map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BarChart3 size={17} />
              Ranking ready
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Candidate ranking is sorted by match score.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
