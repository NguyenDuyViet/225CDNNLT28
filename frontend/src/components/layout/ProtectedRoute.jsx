import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.jsx";

export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles?.length && !roles.includes(user?.role)) {
    return <Navigate to="/analyze" replace />;
  }

  return children;
}
