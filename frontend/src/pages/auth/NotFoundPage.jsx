import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export const NotFoundPage = () => (
  <div className="ns-ambient-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
    <div className="ns-glass-panel max-w-md p-8">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/25 bg-blue-500/15 text-blue-300">
        <Compass className="h-6 w-6" />
      </div>
      <p className="font-mono text-sm font-semibold text-teal-300">404</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">
        The page you requested does not exist or may have been moved.
      </p>
      <Link to="/" className="ns-btn-primary mt-6">
        Back to Dashboard
      </Link>
    </div>
  </div>
);
