import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="ns-ambient-bg flex min-h-screen flex-col items-center justify-center gap-3 text-slate-300">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 font-display text-sm font-bold text-white shadow-[0_8px_24px_rgba(59,130,246,0.35)]">
          NH
        </div>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-blue-400" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};
