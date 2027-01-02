import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { authService } from "../../services/hrmsService.js";
import { getErrorMessage } from "../../utils/formatters.js";
import { Modal } from "../../components/UIPrimitives.jsx";
import { AuthShowcase } from "../../components/AuthShowcase.jsx";

const REMEMBER_EMAIL_KEY = "northstar_remembered_email";

export const LoginPage = () => {
  const { login, setupInitialAdmin, dbConnected, needsSetup, checkStatus } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // First-run initial admin setup state
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showSetupForm, setShowSetupForm] = useState(false);

  // Forgot/reset password modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState("request");
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberEmail(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const trimmedEmail = email.trim();
      await login(trimmedEmail, password);
      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, trimmedEmail);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }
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
    <div className="ns-ambient-bg relative grid min-h-screen overflow-hidden text-slate-100 lg:grid-cols-[minmax(400px,46%)_1fr]">
      {/* Decorative dot grid bottom left */}
      <div
        aria-hidden="true"
        className="ns-dot-grid pointer-events-none fixed bottom-4 left-4 h-24 w-24 opacity-40"
      />

      {/* Left Form Panel */}
      <div className="relative z-10 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-12 xl:px-16">
        {/* Brand Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/35 bg-[#0e1938] font-display text-sm font-extrabold text-white shadow-[0_6px_22px_rgba(37,99,235,0.3)]">
            NH
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Northstar HR
          </span>
        </div>

        {/* Form Body */}
        <div className="mx-auto my-10 w-full max-w-md">
          {dbConnected === false && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100 backdrop-blur-md">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <p className="font-semibold text-amber-200">Database is not connected yet</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
                  Set <code className="font-mono text-amber-200">MONGO_URI</code> and{" "}
                  <code className="font-mono text-amber-200">JWT_SECRET</code> in your backend
                  environment to enable sign-in and live records.
                </p>
                <button
                  type="button"
                  onClick={checkStatus}
                  className="mt-2 text-xs font-semibold text-amber-200 underline hover:text-white"
                >
                  Recheck connection
                </button>
              </div>
            </div>
          )}

          {needsSetup && showSetupForm ? (
            <>
              <div className="text-center lg:text-left">
                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-[34px] [text-wrap:balance]">
                  Initial Admin Setup
                </h1>
                <p className="mt-2 text-sm text-slate-300/85">
                  No administrator exists yet. This one-time setup locks automatically once saved.
                </p>
              </div>

              {error && (
                <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3.5 py-2.5 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleSetupAdmin} className="mt-7 space-y-4">
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="ns-input pl-10 py-3"
                  />
                </div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Work Email"
                    aria-label="Work Email"
                    className="ns-input pl-10 py-3"
                  />
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showAdminPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Password (min 8 characters)"
                    aria-label="Password"
                    className="ns-input pl-10 pr-10 py-3"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-white"
                    aria-label={showAdminPassword ? "Hide password" : "Show password"}
                  >
                    {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="ns-btn-primary mt-2 w-full py-3"
                >
                  <span>{submitting ? "Creating account..." : "Create Admin Account"}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setShowSetupForm(false);
                }}
                className="mt-5 w-full text-center text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
              >
                Back to Sign In
              </button>
            </>
          ) : (
            <>
              <div className="text-center lg:text-left">
                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-[36px] [text-wrap:balance]">
                  Welcome Back
                </h1>
                <p className="mt-2 text-sm text-slate-300/85">
                  Sign in to Northstar HR and manage your team smarter.
                </p>
              </div>

              {error && (
                <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3.5 py-2.5 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-7 space-y-4">
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Work Email"
                    aria-label="Email address"
                    className="ns-input pl-10 py-3"
                  />
                </div>

                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    aria-label="Password"
                    className="ns-input pl-10 pr-10 py-3"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-white"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-0.5 text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-slate-300 select-none">
                    <input
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-white/10 accent-blue-500"
                    />
                    <span>Remember email</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setResetOpen(true)}
                    className="font-medium text-sky-400 transition-colors hover:text-sky-300 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="ns-btn-primary mt-2 w-full rounded-full py-3"
                >
                  <span>{submitting ? "Signing in..." : "Sign In"}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              {needsSetup && (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setShowSetupForm(true);
                  }}
                  className="ns-btn-secondary mt-4 w-full rounded-full py-2.5"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                  <span>First-time Admin Setup</span>
                </button>
              )}

              <p className="mt-6 text-center text-sm text-slate-400">
                New employee?{" "}
                <Link to="/register" className="font-semibold text-sky-400 hover:text-sky-300 hover:underline">
                  Create an account
                </Link>
              </p>
            </>
          )}
        </div>

        {/* Quiet Footer */}
        <p className="text-center text-xs text-slate-500 lg:text-left">
          Northstar HR · Human Resource Management System
        </p>
      </div>

      {/* Right Smartphone & Feature Showcase */}
      <div className="relative border-t border-white/[0.06] lg:border-t-0 lg:border-l">
        <AuthShowcase />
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
              <label className="ns-label">Email</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@company.com"
                className="ns-input"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="ns-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={resetLoading} className="ns-btn-primary">
                <KeyRound className="h-4 w-4" />
                <span>{resetLoading ? "Sending..." : "Request Token"}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetConfirm} className="space-y-4">
            <div>
              <label className="ns-label">Reset token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="ns-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="ns-label">New password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="ns-input"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setResetStep("request")}
                className="ns-btn-secondary"
              >
                Back
              </button>
              <button type="submit" disabled={resetLoading} className="ns-btn-primary">
                {resetLoading ? "Updating..." : "Reset Password"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
