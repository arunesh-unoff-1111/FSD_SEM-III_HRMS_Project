import React, { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { useAuth } from "../../context/AuthContext.jsx";
import { attendanceService, dashboardService } from "../../services/hrmsService.js";
import { exportToCSV, formatCurrency, getErrorMessage, MONTH_NAMES } from "../../utils/formatters.js";
import {
  DARK_TOOLTIP_STYLE,
  ErrorNotice,
  GlassPanel,
  PageHeader,
  SectionTitle,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const ReportsPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [reports, setReports] = useState(null);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [repRes, attRes] = await Promise.all([
        dashboardService.getReports({ year, month }),
        attendanceService.getReport({ year, month })
      ]);
      setReports(repRes.data);
      setAttendanceReport(attRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportAttendance = () => {
    if (!attendanceReport?.employees?.length) return;
    exportToCSV(
      `monthly-attendance-${year}-${String(month).padStart(2, "0")}.csv`,
      ["Employee ID", "Name", "Department", "Present", "Late", "Half Day", "Absent", "On Leave", "Total Hours"],
      attendanceReport.employees.map((e) => [
        e.employeeId,
        e.name,
        e.department,
        e.present,
        e.late,
        e.halfDay,
        e.absent,
        e.onLeave,
        e.totalHours
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Department workforce breakdown, monthly attendance totals, and payroll trends."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="ns-select py-2"
            >
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
            <input
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="ns-input w-24 py-2 font-mono"
            />
            {attendanceReport?.employees?.length > 0 && (
              <button type="button" onClick={handleExportAttendance} className="ns-btn-teal">
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        }
      />

      {error && <ErrorNotice message={error} onRetry={loadReports} />}

      {loading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassPanel className="p-5 sm:p-6">
              <SectionTitle
                title="Department Headcount Status"
                subtitle="Active, on-leave, and inactive employees"
              />
              {!reports?.departmentBreakdown?.length ? (
                <p className="py-12 text-center text-sm text-slate-400">No department data available.</p>
              ) : (
                <div className="mt-5 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reports.departmentBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip {...DARK_TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                      <Bar dataKey="active" name="Active" stackId="a" fill="#2dd4bf" />
                      <Bar dataKey="onLeave" name="On Leave" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="inactive" name="Inactive" stackId="a" fill="#64748b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassPanel>

            {isAdmin && (
              <GlassPanel className="p-5 sm:p-6">
                <SectionTitle
                  title={`Annual Payroll Trend (${year})`}
                  subtitle="Gross vs net salary disbursed per month"
                />
                {!reports?.payrollTrend?.length ? (
                  <p className="py-12 text-center text-sm text-slate-400">No payroll records for {year}.</p>
                ) : (
                  <div className="mt-5 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reports.payrollTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                        <Tooltip {...DARK_TOOLTIP_STYLE} formatter={(val) => formatCurrency(val)} />
                        <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                        <Bar dataKey="totalGross" name="Gross" fill="#6366f1" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="totalNet" name="Net" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </GlassPanel>
            )}
          </div>

          {/* Monthly Attendance Summary Table */}
          <GlassPanel className="overflow-hidden">
            <div className="border-b border-white/[0.07] px-5 py-4 sm:px-6">
              <SectionTitle
                title={`Monthly Attendance Summary — ${MONTH_NAMES[month - 1]} ${year}`}
              />
            </div>
            {!attendanceReport?.employees?.length ? (
              <p className="px-5 py-12 text-center text-sm text-slate-400">
                No attendance logs recorded for {MONTH_NAMES[month - 1]} {year}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="ns-table-head">
                    <tr>
                      <th className="px-5 py-3.5">Employee</th>
                      <th className="px-5 py-3.5">Department</th>
                      <th className="px-5 py-3.5 text-right">Present</th>
                      <th className="px-5 py-3.5 text-right">Late</th>
                      <th className="px-5 py-3.5 text-right">Half Day</th>
                      <th className="px-5 py-3.5 text-right">Absent</th>
                      <th className="px-5 py-3.5 text-right">Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {attendanceReport.employees.map((row) => (
                      <tr key={row.employeeId} className="ns-table-row">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-white">{row.name}</p>
                          <p className="font-mono text-xs text-teal-300">{row.employeeId}</p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-300">{row.department}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-teal-300 tabular-nums">{row.present}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-amber-300 tabular-nums">{row.late}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums">{row.halfDay}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-rose-300 tabular-nums">{row.absent}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-white tabular-nums">
                          {row.totalHours.toFixed(2)}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassPanel>
        </>
      )}
    </div>
  );
};
