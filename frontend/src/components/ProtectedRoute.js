import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (user === null) {
    return (
      <div
        data-testid="auth-loading"
        className="min-h-screen flex items-center justify-center text-ink-muted"
      >
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-ink animate-pulse" />
          <span className="tracking-label">Loading workspace</span>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
