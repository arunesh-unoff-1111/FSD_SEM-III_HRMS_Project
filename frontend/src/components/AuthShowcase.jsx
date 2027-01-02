import React from "react";
import {
  ShieldCheck,
  Users,
  Building2,
  Clock,
  CalendarDays,
  Wallet,
  BarChart3,
  ChevronRight,
  Search,
  Home,
  FileBarChart2,
  MoreHorizontal
} from "lucide-react";
import authOfficeImg from "../assets/auth_office.jpg";

const FEATURES = [
  { label: "Authentication and Authorization", icon: ShieldCheck },
  { label: "Employee Management", icon: Users },
  { label: "Department Management", icon: Building2 },
  { label: "Attendance Management", icon: Clock },
  { label: "Leave Management", icon: CalendarDays },
  { label: "Payroll Management", icon: Wallet },
  { label: "Dashboard and Reports", icon: BarChart3 }
];

// Reusable visual showcase inspired by Reference Image 1 (smartphone preview + module cards)
export const AuthShowcase = () => {
  return (
    <div className="relative flex h-full w-full flex-col justify-center overflow-hidden px-6 py-10 sm:px-10 lg:px-8 xl:px-12">
      {/* Atmospheric office backdrop softly blended into midnight navy */}
      <img
        src={authOfficeImg}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#071029]/95 via-[#0a1433]/80 to-[#0d1636]/95"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="ns-dot-grid pointer-events-none absolute top-6 right-6 h-24 w-28 opacity-55"
      />

      <div className="relative z-10 flex flex-col items-center gap-8 xl:flex-row xl:items-center xl:justify-center xl:gap-9">
        {/* Smartphone Mockup displaying illustrative workspace preview */}
        <div className="relative mx-auto w-[270px] shrink-0 sm:w-[288px]">
          <div className="rounded-[40px] border-[5px] border-slate-700/90 bg-[#050917] p-2.5 shadow-[0_32px_90px_rgba(0,0,0,0.72),0_0_60px_rgba(59,130,246,0.18)] ring-1 ring-white/15">
            {/* Notch */}
            <div className="mx-auto mb-2 flex h-5 w-24 items-center justify-center rounded-full bg-black">
              <div className="h-1.5 w-8 rounded-full bg-slate-800" />
            </div>

            {/* Inner Phone Screen */}
            <div className="overflow-hidden rounded-[28px] border border-white/[0.06] bg-gradient-to-b from-[#0d1734] via-[#091229] to-[#070d1f] px-3.5 pt-3 pb-2.5 text-white">
              {/* Mock App Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 to-indigo-600 font-display text-[10px] font-bold">
                    NH
                  </div>
                  <span className="font-display text-xs font-semibold text-white">Northstar HR</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-violet-500/80 to-blue-500/80 text-[9px] font-bold">
                    HR
                  </div>
                </div>
              </div>

              {/* Greeting + Sample Preview notice */}
              <div className="mt-4 flex items-end justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold leading-tight text-white">
                    Welcome Back
                  </p>
                  <p className="text-[10px] text-slate-400">Manage, Track and Grow</p>
                </div>
                <span className="text-[9px] font-medium text-teal-300/80">Sample preview</span>
              </div>

              {/* 2x2 KPI Preview Tiles */}
              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300">
                    <Users className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 text-[9px] text-slate-400">Employees</p>
                  <p className="font-display text-xs font-semibold text-white">Directory</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 text-[9px] text-slate-400">Attendance</p>
                  <p className="font-display text-xs font-semibold text-white">Daily Logs</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
                    <CalendarDays className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 text-[9px] text-slate-400">Leaves</p>
                  <p className="font-display text-xs font-semibold text-white">Approvals</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
                    <Wallet className="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 text-[9px] text-slate-400">Payroll</p>
                  <p className="font-display text-xs font-semibold text-white">Salary Slips</p>
                </div>
              </div>

              {/* Mini Department Ring Preview */}
              <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.04] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-medium text-slate-200">
                  <span>Departments</span>
                  <ChevronRight className="h-3 w-3 text-slate-400" />
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <svg viewBox="0 0 36 36" className="h-12 w-12 shrink-0 -rotate-90">
                    <circle cx="18" cy="18" r="13" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
                    <circle cx="18" cy="18" r="13" fill="none" stroke="#3b82f6" strokeWidth="5" strokeDasharray="36 82" />
                    <circle cx="18" cy="18" r="13" fill="none" stroke="#8b5cf6" strokeWidth="5" strokeDasharray="24 82" strokeDashoffset="-36" />
                    <circle cx="18" cy="18" r="13" fill="none" stroke="#2dd4bf" strokeWidth="5" strokeDasharray="22 82" strokeDashoffset="-60" />
                  </svg>
                  <div className="min-w-0 flex-1 space-y-1 text-[9px] text-slate-300">
                    <div className="flex items-center justify-between">
                      <span className="truncate">Engineering</span>
                      <span className="text-blue-300">Core</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="truncate">HR & People</span>
                      <span className="text-violet-300">Ops</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="truncate">Finance</span>
                      <span className="text-teal-300">Admin</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Tab Bar */}
              <div className="mt-3 grid grid-cols-4 border-t border-white/[0.08] pt-2 text-[8px] text-slate-400">
                <div className="flex flex-col items-center gap-0.5 text-sky-400">
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>Team</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <FileBarChart2 className="h-3.5 w-3.5" />
                  <span>Reports</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                  <span>More</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stacked Glass Feature Showcase Cards */}
        <div className="hidden w-full max-w-[300px] flex-col gap-2.5 lg:flex">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.label}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.09] bg-[#0f1a38]/75 px-3.5 py-2.5 shadow-[0_8px_28px_rgba(2,6,23,0.45)] backdrop-blur-xl transition-colors duration-200 hover:border-blue-400/30 hover:bg-[#15244d]/80"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.06] text-blue-300">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <span className="flex-1 text-[13px] font-medium leading-snug text-slate-100">
                  {feat.label}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Horizontal Feature Grid for Tablet/Mobile */}
      <div className="relative z-10 mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:hidden">
        {FEATURES.slice(0, 6).map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.label}
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0f1a38]/70 px-2.5 py-2 text-[11px] font-medium text-slate-200"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-blue-300" />
              <span className="truncate">{feat.label.replace(" Management", "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
