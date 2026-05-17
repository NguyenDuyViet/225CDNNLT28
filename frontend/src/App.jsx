import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth.jsx";

import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import CandidateAnalyze from "./pages/candidate/CandidateAnalyze.jsx";
import AnalysisResult from "./pages/candidate/AnalysisResult.jsx";
import BrowseJobs from "./pages/candidate/BrowseJobs.jsx";
import RecruiterDashboard from "./pages/recruiter/RecruiterDashboard.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";

// Component điều hướng thông minh dựa trên Role
function HomeRedirect() {
  const { user } = useAuth();
  if (user?.role === "recruiter" || user?.role === "admin") {
    return <Navigate to="/recruiter" replace />;
  }
  return <Navigate to="/my-cv" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Trang chủ tự điều hướng */}
        <Route index element={<HomeRedirect />} />

        {/* Luồng Ứng viên: Đổi từ 'analyze' thành 'my-cv' cho đúng nghĩa lưu hồ sơ */}
        <Route path="my-cv" element={
          <ProtectedRoute roles={["candidate"]}>
            <CandidateAnalyze />
          </ProtectedRoute>
        } />
        <Route path="analysis/:id" element={<AnalysisResult />} />
        <Route path="browse-jobs" element={
          <ProtectedRoute roles={["candidate"]}>
            <BrowseJobs />
          </ProtectedRoute>
        } />

        {/* Luồng Nhà tuyển dụng */}
        <Route path="recruiter" element={
          <ProtectedRoute roles={["recruiter", "admin"]}>
            <RecruiterDashboard />
          </ProtectedRoute>
        } />

        {/* Luồng Admin */}
        <Route path="admin" element={
          <ProtectedRoute roles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}