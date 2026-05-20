import { BarChart3, ClipboardCheck, FileSearch, ShieldCheck, Users, Briefcase } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.jsx";

const navItems = [
  { label: "Hồ sơ của tôi", href: "/my-cv", icon: FileSearch, roles: ["candidate"] },
  { label: "Tìm việc làm", href: "/browse-jobs", icon: Briefcase, roles: ["candidate"] },
  { label: "Quản lý tuyển dụng", href: "/recruiter", icon: Users, roles: ["recruiter", "admin"] },
  { label: "Quản trị hệ thống", href: "/admin", icon: ShieldCheck, roles: ["admin"] },
];

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 bg-white lg:block">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand-600 text-white shadow-sm">
            <ClipboardCheck size={21} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-950 uppercase tracking-tight">AI Tuyển dụng</p>
            <p className="text-xs text-slate-500 font-medium">Hệ thống phân tích CV</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-5">
          {navItems
            .filter((item) => item.roles.includes(user?.role))
            .map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-all ${
                    isActive ? "bg-brand-50 text-brand-700 shadow-sm" : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                <item.icon size={19} />
                {item.label}
              </NavLink>
            ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-4 shadow-inner">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 size={17} className="text-brand-600" />
              Báo cáo xếp hạng
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500 font-medium">
              Thứ tự ứng viên được sắp xếp dựa trên điểm phù hợp của AI.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}