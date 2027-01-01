import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
      <Compass className="h-6 w-6" />
    </div>
    <p className="font-mono text-sm font-medium text-blue-700">404</p>
    <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">Page not found</h1>
    <p className="mt-2 max-w-md text-sm text-slate-500">
      The page you requested does not exist or may have been moved.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
    >
      Back to Dashboard
    </Link>
  </div>
);
