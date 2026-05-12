import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";
import AppLayout from "./components/layout/AppLayout.jsx";
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import CandidateAnalyze from "./pages/candidate/CandidateAnalyze.jsx";
import AnalysisResult from "./pages/candidate/AnalysisResult.jsx";
import BrowseJobs from "./pages/candidate/BrowseJobs.jsx";
import RecruiterDashboard from "./pages/recruiter/RecruiterDashboard.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";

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
        <Route index element={<Navigate to="/analyze" replace />} />
        <Route path="analyze" element={<CandidateAnalyze />} />
        <Route path="analysis/:id" element={<AnalysisResult />} />
        <Route
          path="browse-jobs"
          element={
            <ProtectedRoute roles={["candidate"]}>
              <BrowseJobs />
            </ProtectedRoute>
          }
        />
        <Route
          path="recruiter"
          element={
            <ProtectedRoute roles={["recruiter", "admin"]}>
              <RecruiterDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
