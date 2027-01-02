import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export const UnauthorizedPage = () => (
  <div className="ns-ambient-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
    <div className="ns-glass-panel max-w-md p-8">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/15 text-rose-300">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="font-display text-2xl font-bold text-white">Access restricted</h1>
      <p className="mt-2 text-sm text-slate-400">
        Your current role does not have permission to view this page. Contact HR if you believe this is a mistake.
      </p>
      <Link to="/" className="ns-btn-primary mt-6">
        Return to Dashboard
      </Link>
    </div>
  </div>
);
