import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { authService } from "../../services/hrmsService.js";
import { getErrorMessage } from "../../utils/formatters.js";
import { Modal } from "../../components/UIPrimitives.jsx";
import authOfficeImg from "../../assets/auth_office.jpg";

export const LoginPage = () => {
  const { login, setupInitialAdmin, dbConnected, needsSetup, checkStatus } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // First-run initial admin setup state
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showSetupForm, setShowSetupForm] = useState(false);

  // Forgot/reset password modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState("request");
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupAdmin = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await setupInitialAdmin({
        name: adminName.trim(),
        email: adminEmail.trim(),
        password: adminPassword
      });
      toast.success("Initial Admin account created.");
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to complete initial admin setup."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { data } = await authService.forgotPassword({ email: resetEmail.trim() });
      toast.info(data.message);
      if (data.devResetToken) {
        setResetToken(data.devResetToken);
      }
      setResetStep("confirm");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { data } = await authService.resetPassword({
        token: resetToken.trim(),
        newPassword
      });
      toast.success(data.message);
      setResetOpen(false);
      setResetStep("request");
      setResetToken("");
      setNewPassword("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-display text-sm font-bold text-white">
            NH
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            Northstar HR
          </span>
        </div>

        <div className="mx-auto my-10 w-full max-w-md">
          {dbConnected === false && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-medium">MongoDB Atlas is not connected yet</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Set <code className="font-mono">MONGO_URI</code> and{" "}
                  <code className="font-mono">JWT_SECRET</code> in your backend environment to
                  enable sign-in and live records.
                </p>
                <button
                  type="button"
                  onClick={checkStatus}
                  className="mt-2 text-xs font-semibold text-amber-900 underline"
                >
                  Recheck connection
                </button>
              </div>
            </div>
          )}

          {needsSetup && showSetupForm ? (
            <>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Set up initial Admin account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                No administrator exists yet. This one-time setup locks automatically once saved.
              </p>

              {error && (
                <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSetupAdmin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Full name</label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="HR Administrator"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Work email</label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@company.com"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                >
                  {submitting ? "Creating account..." : "Create Admin Account"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setShowSetupForm(false)}
                className="mt-4 w-full text-center text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Back to Sign In
              </button>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Sign in to your workspace
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Manage employees, attendance, leave requests, and monthly payroll in one place.
              </p>

              {error && (
                <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="block text-sm font-medium text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => setResetOpen(true)}
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                >
                  {submitting ? "Signing in..." : "Sign in"}
                </button>
              </form>

              {needsSetup && (
                <button
                  type="button"
                  onClick={() => setShowSetupForm(true)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  <span>First-time Admin Setup</span>
                </button>
              )}

              <p className="mt-6 text-center text-sm text-slate-600">
                New employee?{" "}
                <Link to="/register" className="font-semibold text-blue-700 hover:underline">
                  Create an account
                </Link>
              </p>
            </>
          )}
        </div>

        <p className="text-xs text-slate-400">
          Northstar HR · Human Resource Management System
        </p>
      </div>

      {/* Right Architectural Visual Panel */}
      <div className="relative hidden overflow-hidden bg-slate-900 lg:block">
        <img
          src={authOfficeImg}
          alt="Modern corporate office workspace"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/45 to-slate-900/20" />
        <div className="absolute inset-x-10 bottom-10 max-w-lg text-white">
          <p className="text-xs font-medium tracking-wide text-blue-200">
            Role-based HR operations
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight [text-wrap:balance]">
            One connected platform for people, attendance, leave, and payroll.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            Built with tailored workspaces for Admin/HR teams, Department Managers, and Employees.
          </p>
        </div>
      </div>

      {/* Forgot / Reset Password Modal */}
      <Modal
        open={resetOpen}
        onClose={() => {
          setResetOpen(false);
          setResetStep("request");
        }}
        title={resetStep === "request" ? "Reset your password" : "Enter reset token"}
        subtitle={
          resetStep === "request"
            ? "Provide your account email to generate a 15-minute reset token."
            : "Paste your reset token and choose a new password."
        }
      >
        {resetStep === "request" ? (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{resetLoading ? "Sending..." : "Request Token"}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetConfirm} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Reset token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">New password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetStep("request")}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {resetLoading ? "Updating..." : "Reset Password"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
