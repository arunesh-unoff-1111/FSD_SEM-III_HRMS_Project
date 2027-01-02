import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getErrorMessage } from "../../utils/formatters.js";
import { AuthShowcase } from "../../components/AuthShowcase.jsx";

export const RegisterPage = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success("Account created. Welcome to Northstar HR!");
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ns-ambient-bg relative grid min-h-screen overflow-hidden text-slate-100 lg:grid-cols-[minmax(400px,46%)_1fr]">
      <div
        aria-hidden="true"
        className="ns-dot-grid pointer-events-none fixed bottom-4 left-4 h-24 w-24 opacity-40"
      />

      {/* Left Form Panel */}
      <div className="relative z-10 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-12 xl:px-16">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/35 bg-[#0e1938] font-display text-sm font-extrabold text-white shadow-[0_6px_22px_rgba(37,99,235,0.3)]">
            NH
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Northstar HR
          </span>
        </div>

        <div className="mx-auto my-10 w-full max-w-md">
          <div className="text-center lg:text-left">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-[36px] [text-wrap:balance]">
              Create Your Account
            </h1>
            <p className="mt-2 text-sm text-slate-300/85">
              Join Northstar HR and start managing your team smarter. Public sign-up creates an Employee account.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3.5 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email"
                aria-label="Work Email"
                className="ns-input pl-10 py-3"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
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

            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                aria-label="Confirm Password"
                className="ns-input pl-10 pr-10 py-3"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-white"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ns-btn-primary mt-2 w-full rounded-full py-3"
            >
              <span>{submitting ? "Creating account..." : "Create Account"}</span>
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-sky-400 hover:text-sky-300 hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 lg:text-left">
          Northstar HR · Human Resource Management System
        </p>
      </div>

      {/* Right Showcase Panel */}
      <div className="relative border-t border-white/[0.06] lg:border-t-0 lg:border-l">
        <AuthShowcase />
      </div>
    </div>
  );
};
