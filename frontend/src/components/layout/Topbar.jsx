import { LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.jsx";

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const homePath = (user?.role === "recruiter" || user?.role === "admin") ? "/recruiter" : "/my-cv";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getRoleLabel = (role) => {
    switch(role) {
      case "candidate": return "Ứng viên";
      case "recruiter": return "Nhà tuyển dụng";
      case "admin": return "Quản trị viên";
      default: return "Khách";
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link to={homePath} className="text-sm font-bold text-slate-950 lg:hidden">
            Hệ thống Tuyển dụng AI
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Phân hệ:</span>
            <span className="text-sm font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-100">
              {getRoleLabel(user?.role)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold text-slate-900">{user?.full_name || "Người dùng"}</p>
            <p className="text-[11px] font-medium text-slate-400">{user?.email}</p>
          </div>
          <div className="h-8 w-px bg-slate-200 mx-1 hidden sm:block"></div>
          <button 
            className="btn-secondary px-3 py-1.5 flex items-center gap-2 hover:text-red-600 transition-colors" 
            onClick={handleLogout} 
            title="Đăng xuất"
          >
            <LogOut size={18} />
            <span className="text-xs font-bold hidden md:inline">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}