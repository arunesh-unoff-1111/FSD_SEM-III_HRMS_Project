import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export const UnauthorizedPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
      <ShieldAlert className="h-6 w-6" />
    </div>
    <h1 className="font-display text-2xl font-bold text-slate-900">Access restricted</h1>
    <p className="mt-2 max-w-md text-sm text-slate-500">
      Your current role does not have permission to view this page. Contact HR if you believe this is a mistake.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
    >
      Return to Dashboard
    </Link>
  </div>
);
