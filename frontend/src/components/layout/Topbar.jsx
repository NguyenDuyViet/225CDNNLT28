import { LogOut } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.jsx";

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const mobileLinks = [
    { label: "Analyze", href: "/analyze", visible: true },
    { label: "Recruiter", href: "/recruiter", visible: ["recruiter", "admin"].includes(user?.role) },
    { label: "Admin", href: "/admin", visible: user?.role === "admin" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link to="/analyze" className="text-sm font-bold text-slate-950 lg:hidden">
            AI Recruitment
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-sm text-slate-500">Workspace</span>
            <span className="text-sm font-semibold capitalize text-slate-900">{user?.role || "candidate"}</span>
          </div>
        </div>

        <nav className="hidden items-center gap-2 md:flex lg:hidden">
          <NavLink className="text-sm font-medium text-slate-600" to="/analyze">
            Analyze
          </NavLink>
          {["recruiter", "admin"].includes(user?.role) && (
            <NavLink className="text-sm font-medium text-slate-600" to="/recruiter">
              Recruiter
            </NavLink>
          )}
          {user?.role === "admin" && (
            <NavLink className="text-sm font-medium text-slate-600" to="/admin">
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-900">{user?.full_name || "User"}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <button className="btn-secondary px-3" type="button" onClick={handleLogout} title="Logout">
            <LogOut size={17} />
          </button>
        </div>
      </div>
      <nav className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
        {mobileLinks
          .filter((link) => link.visible)
          .map((link) => (
            <NavLink
              key={link.href}
              to={link.href}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-semibold ${
                  isActive ? "bg-brand-50 text-brand-700" : "text-slate-600"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
      </nav>
    </header>
  );
}
