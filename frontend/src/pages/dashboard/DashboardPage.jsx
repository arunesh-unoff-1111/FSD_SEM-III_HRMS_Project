import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Building2,
  UserCheck,
  CalendarClock,
  Wallet,
  Clock,
  ArrowRight,
  LogIn,
  LogOut,
  Mail,
  Phone,
  Briefcase,
  UserX
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { attendanceService, dashboardService } from "../../services/hrmsService.js";
import {
  formatCurrency,
  formatDate,
  formatTime,
  getErrorMessage
} from "../../utils/formatters.js";
import {
  DARK_TOOLTIP_STYLE,
  EmptyState,
  ErrorNotice,
  GlassPanel,
  MetricTile,
  PageHeader,
  SectionTitle,
  StatCard,
  StatusLabel,
  TableSkeleton,
  UserAvatar
} from "../../components/UIPrimitives.jsx";

const LEAVE_COLORS = {
  approved: "#2dd4bf",
  pending: "#fbbf24",
  rejected: "#fb7185"
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clockBusy, setClockBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res =
        user.role === "admin"
          ? await dashboardService.getAdmin()
          : user.role === "manager"
            ? await dashboardService.getManager()
            : await dashboardService.getEmployee();
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleClockAction = async (action) => {
    setClockBusy(true);
    try {
      const res =
        action === "in"
          ? await attendanceService.checkIn()
          : await attendanceService.checkOut();
      toast.success(res.data.message);
      loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClockBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-white/[0.07]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ns-glass-panel h-28 animate-pulse" />
          ))}
        </div>
        <TableSkeleton rows={5} columns={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle={`Welcome, ${user.name}`} />
        <ErrorNotice message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  // ADMIN DASHBOARD
  if (user.role === "admin" && data) {
    const { stats, charts, recentLeaves } = data;
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user.name}`}
          subtitle="Live organization overview across workforce, attendance, leave requests, and payroll."
          actions={
            <Link to="/employees" className="ns-btn-teal">
              <span>Manage Employees</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Employees"
            value={stats.totalEmployees}
            subtext={`${stats.activeEmployees} active · ${stats.inactiveEmployees} inactive`}
            icon={Users}
            accent="blue"
          />
          <StatCard
            label="Present Today"
            value={stats.todayPresent}
            subtext={`${stats.todaySummary?.late ?? 0} late arrivals`}
            icon={UserCheck}
            accent="teal"
          />
          <StatCard
            label="Absent Today"
            value={stats.todayAbsent}
            subtext={`${stats.onLeaveEmployees} employees on leave`}
            icon={UserX}
            accent="red"
          />
          <StatCard
            label="Pending Leaves"
            value={stats.pendingLeaves}
            subtext={`Departments: ${stats.totalDepartments}`}
            icon={CalendarClock}
            accent="amber"
          />
        </div>

        {/* Monthly Payroll Snapshot Strip */}
        <GlassPanel className="p-5 sm:p-6">
          <SectionTitle
            title="Monthly Payroll Overview"
            subtitle="Live current-month payroll totals from generated records"
            actions={
              <Link to="/payroll" className="ns-btn-secondary px-3.5 py-2 text-xs">
                Open Payroll
              </Link>
            }
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <MetricTile
              icon={Wallet}
              value={formatCurrency(stats.monthlyPayroll?.totalNet || 0)}
              label="Total Net Payable"
              accent="teal"
            />
            <MetricTile
              icon={Building2}
              value={stats.totalDepartments}
              label="Active Departments"
              accent="blue"
            />
            <MetricTile
              icon={Users}
              value={stats.activeEmployees}
              label="Active Workforce"
              accent="violet"
            />
          </div>
        </GlassPanel>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 7-Day Attendance Trend */}
          <GlassPanel className="p-5 sm:p-6 lg:col-span-2">
            <SectionTitle
              title="Attendance Trend"
              subtitle="Last 7 calendar days"
              actions={
                <Link to="/attendance" className="text-xs font-medium text-teal-300 hover:underline">
                  View log
                </Link>
              }
            />
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.attendanceTrend}>
                  <defs>
                    <linearGradient id="nsPresentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip {...DARK_TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="present" name="Present" stroke="#2dd4bf" strokeWidth={2.5} fill="url(#nsPresentGrad)" />
                  <Area type="monotone" dataKey="late" name="Late" stroke="#fbbf24" strokeWidth={2} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </GlassPanel>

          {/* Leave Status Pie */}
          <GlassPanel className="p-5 sm:p-6">
            <SectionTitle title="Leave Breakdown" subtitle="All requests by status" />
            {charts.leaveStats.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                No leave requests recorded yet.
              </div>
            ) : (
              <div className="mt-3 h-64 w-full">
                <ResponsiveContainer width="100%" height="84%">
                  <PieChart>
                    <Pie
                      data={charts.leaveStats}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={54}
                      outerRadius={82}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {charts.leaveStats.map((entry) => (
                        <Cell key={entry.name} fill={LEAVE_COLORS[entry.name] || "#64748b"} />
                      ))}
                    </Pie>
                    <Tooltip {...DARK_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-300">
                  {charts.leaveStats.map((entry) => (
                    <span key={entry.name} className="inline-flex items-center gap-1.5 capitalize tabular-nums">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: LEAVE_COLORS[entry.name] || "#64748b" }}
                      />
                      {entry.name}: {entry.value}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </GlassPanel>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Department Distribution */}
          <GlassPanel className="p-5 sm:p-6">
            <SectionTitle
              title="Department Overview"
              subtitle="Live assigned headcount"
              actions={
                <Link to="/departments" className="text-xs font-medium text-teal-300 hover:underline">
                  Departments
                </Link>
              }
            />
            {charts.departmentDistribution.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-sm text-slate-400">
                Add departments and employees to see distribution.
              </div>
            ) : (
              <div className="mt-5 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.departmentDistribution}>
                    <defs>
                      <linearGradient id="nsBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#60a5fa" />
                        <stop offset="100%" stopColor="#7c3aed" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip {...DARK_TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Employees" fill="url(#nsBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </GlassPanel>

          {/* Recent Leave Requests */}
          <GlassPanel className="overflow-hidden">
            <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <SectionTitle
                title="Recent Leave Requests"
                actions={
                  <Link to="/leaves" className="text-xs font-medium text-teal-300 hover:underline">
                    Review all
                  </Link>
                }
              />
            </div>
            {recentLeaves.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-slate-400">
                No recent leave applications.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {recentLeaves.map((leave) => (
                  <div
                    key={leave._id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        src={leave.employee?.profileImage}
                        name={leave.employee?.user?.name || "Employee"}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {leave.employee?.user?.name || "Employee"}
                        </p>
                        <p className="text-xs capitalize text-slate-400 tabular-nums">
                          {leave.leaveType} · {leave.totalDays} day(s) · {formatDate(leave.startDate)}
                        </p>
                      </div>
                    </div>
                    <StatusLabel status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </GlassPanel>
        </div>
      </div>
    );
  }

  // MANAGER DASHBOARD
  if (user.role === "manager" && data) {
    const { stats, charts, recentLeaves, departments, team } = data;
    return (
      <div className="space-y-6">
        <PageHeader
          title="Manager Dashboard"
          subtitle={
            departments.length > 0
              ? `Managing: ${departments.map((d) => d.name).join(", ")}`
              : "No department assigned yet. Contact HR to assign your team."
          }
          actions={
            <Link to="/leaves" className="ns-btn-teal">
              Review Leave Requests
            </Link>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Team Size" value={stats.teamSize} icon={Users} accent="blue" />
          <StatCard label="Present Today" value={stats.todayPresent} icon={UserCheck} accent="teal" />
          <StatCard label="Not Checked In" value={stats.todayAbsent} icon={Clock} accent="slate" />
          <StatCard label="Pending Leaves" value={stats.pendingLeaves} icon={CalendarClock} accent="amber" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <GlassPanel className="p-5 sm:p-6">
            <SectionTitle title="Team Attendance" subtitle="Last 7 calendar days" />
            <div className="mt-5 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.attendanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip {...DARK_TOOLTIP_STYLE} />
                  <Bar dataKey="present" name="Present" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="late" name="Late" fill="#fbbf24" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassPanel>

          <GlassPanel className="overflow-hidden">
            <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <SectionTitle
                title="Recent Team Leaves"
                actions={
                  <Link to="/leaves" className="text-xs font-medium text-teal-300 hover:underline">
                    View all
                  </Link>
                }
              />
            </div>
            {recentLeaves.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-slate-400">
                No leave requests in your department.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {recentLeaves.map((leave) => (
                  <div key={leave._id} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] sm:px-6">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {leave.employee?.user?.name || "Team Member"}
                      </p>
                      <p className="text-xs capitalize text-slate-400 tabular-nums">
                        {leave.leaveType} · {leave.totalDays} day(s) · {formatDate(leave.startDate)}
                      </p>
                    </div>
                    <StatusLabel status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </GlassPanel>
        </div>

        {team.length > 0 && (
          <GlassPanel className="overflow-hidden">
            <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <SectionTitle
                title="Team Members"
                actions={
                  <Link to="/employees" className="text-xs font-medium text-teal-300 hover:underline">
                    Directory
                  </Link>
                }
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="ns-table-head">
                  <tr>
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Designation</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {team.map((emp) => (
                    <tr key={emp._id} className="ns-table-row">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">{emp.employeeId}</td>
                      <td className="px-5 py-3.5 font-medium text-white">{emp.user?.name}</td>
                      <td className="px-5 py-3.5 text-slate-300">{emp.designation}</td>
                      <td className="px-5 py-3.5"><StatusLabel status={emp.employmentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>
        )}
      </div>
    );
  }

  // EMPLOYEE DASHBOARD — Inspired directly by Reference Image 2 hero profile layout
  return (
    <div className="space-y-6">
      {!data?.hasEmployeeProfile ? (
        <>
          <PageHeader
            title={`Hello, ${user.name}`}
            subtitle="Your account is active. HR has not yet linked an employee profile."
          />
          <EmptyState
            icon={Users}
            title="Employee profile pending setup"
            description="Your login is active, but HR needs to link your employee ID, department, and leave balances before you can mark attendance or apply for leave."
          />
        </>
      ) : (
        <>
          {/* Hero Employee Profile Card (Reference Image 2 signature layout) */}
          <GlassPanel className="p-5 sm:p-6">
            <SectionTitle
              title="Detail Employee"
              actions={
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusLabel status={data.employee?.employmentStatus || "active"} />
                  <Link to="/payroll" className="ns-btn-teal px-3.5 py-2 text-xs">
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Salary Slips</span>
                  </Link>
                </div>
              }
            />

            <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
              <UserAvatar src={data.employee?.profileImage} name={user.name} size="xl" />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                  {user.name}
                </h1>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Briefcase className="h-3.5 w-3.5 text-slate-500" />
                      <span>Role</span>
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-white">
                      {data.employee?.designation || "Employee"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Phone className="h-3.5 w-3.5 text-slate-500" />
                      <span>Phone Number</span>
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-white tabular-nums">
                      {data.employee?.phone || "—"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Mail className="h-3.5 w-3.5 text-slate-500" />
                      <span>Email Address</span>
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold text-white">{user.email}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-column Summary Metric Strip */}
            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <MetricTile
                icon={CalendarClock}
                value={data.leaveBalance?.casual ?? 0}
                label="Casual Leave Left"
                accent="blue"
              />
              <MetricTile
                icon={CalendarClock}
                value={data.leaveBalance?.sick ?? 0}
                label="Sick Leave Left"
                accent="teal"
              />
              <MetricTile
                icon={CalendarClock}
                value={data.leaveBalance?.earned ?? 0}
                label="Earned Leave Left"
                accent="violet"
              />
              <MetricTile
                icon={Wallet}
                value={data.latestPayroll ? formatCurrency(data.latestPayroll.netSalary) : "—"}
                label={
                  data.latestPayroll
                    ? `Latest Pay (${data.latestPayroll.month}/${data.latestPayroll.year})`
                    : "No Salary Slip Yet"
                }
                accent="emerald"
              />
            </div>
          </GlassPanel>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Today's Check-in Card */}
            <GlassPanel className="p-5 sm:p-6">
              <SectionTitle
                title="Today's Attendance"
                subtitle={formatDate(new Date())}
                actions={data.todayAttendance && <StatusLabel status={data.todayAttendance.status} />}
              />

              <div className="mt-5 grid grid-cols-2 gap-3.5">
                <div className="ns-glass-subcard p-4">
                  <p className="text-xs text-slate-400">Check In Time</p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
                    {data.todayAttendance ? formatTime(data.todayAttendance.checkIn) : "—"}
                  </p>
                </div>
                <div className="ns-glass-subcard p-4">
                  <p className="text-xs text-slate-400">Check Out Time</p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
                    {data.todayAttendance?.checkOut ? formatTime(data.todayAttendance.checkOut) : "—"}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {!data.todayAttendance ? (
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction("in")}
                    className="ns-btn-teal"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{clockBusy ? "Checking in..." : "Check In"}</span>
                  </button>
                ) : !data.todayAttendance.checkOut ? (
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction("out")}
                    className="ns-btn-primary"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{clockBusy ? "Checking out..." : "Check Out"}</span>
                  </button>
                ) : (
                  <p className="text-sm font-medium text-teal-300 tabular-nums">
                    Shift completed · {Number(data.todayAttendance.workingHours || 0).toFixed(2)} hours logged
                  </p>
                )}
                <Link to="/attendance" className="text-sm font-medium text-sky-400 hover:underline">
                  View history
                </Link>
              </div>
            </GlassPanel>

            {/* Recent Leave Applications */}
            <GlassPanel className="overflow-hidden">
              <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
                <SectionTitle
                  title="Recent Leave Applications"
                  actions={
                    <Link to="/leaves" className="text-xs font-medium text-teal-300 hover:underline">
                      Apply / View
                    </Link>
                  }
                />
              </div>
              {data.recentLeaves.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-slate-400">
                  You have not submitted any leave requests yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {data.recentLeaves.map((leave) => (
                    <div
                      key={leave._id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-6"
                    >
                      <div>
                        <p className="text-sm font-medium capitalize text-white">
                          {leave.leaveType} Leave
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {formatDate(leave.startDate)} – {formatDate(leave.endDate)} · {leave.totalDays} day(s)
                        </p>
                      </div>
                      <StatusLabel status={leave.status} />
                    </div>
                  ))}
                </div>
              )}
            </GlassPanel>
          </div>
        </>
      )}
    </div>
  );
};
