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
import { ErrorNotice, PageHeader, TableSkeleton } from "../../components/UIPrimitives.jsx";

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
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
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
              className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-700"
            />
            {attendanceReport?.employees?.length > 0 && (
              <button
                type="button"
                onClick={handleExportAttendance}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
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
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-1 font-display text-base font-semibold text-slate-900">
                Department Headcount Status
              </h2>
              <p className="mb-4 text-xs text-slate-500">Active, on-leave, and inactive employees</p>
              {!reports?.departmentBreakdown?.length ? (
                <p className="py-12 text-center text-sm text-slate-400">No department data available.</p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reports.departmentBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="active" name="Active" stackId="a" fill="#0d9488" />
                      <Bar dataKey="onLeave" name="On Leave" stackId="a" fill="#2563eb" />
                      <Bar dataKey="inactive" name="Inactive" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {isAdmin && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="mb-1 font-display text-base font-semibold text-slate-900">
                  Annual Payroll Trend ({year})
                </h2>
                <p className="mb-4 text-xs text-slate-500">Gross vs net salary disbursed per month</p>
                {!reports?.payrollTrend?.length ? (
                  <p className="py-12 text-center text-sm text-slate-400">No payroll records for {year}.</p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reports.payrollTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <Tooltip formatter={(val) => formatCurrency(val)} />
                        <Legend />
                        <Bar dataKey="totalGross" name="Gross" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="totalNet" name="Net" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Monthly Attendance Summary Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Monthly Attendance Summary — {MONTH_NAMES[month - 1]} {year}
              </h2>
            </div>
            {!attendanceReport?.employees?.length ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No attendance logs recorded for {MONTH_NAMES[month - 1]} {year}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Employee</th>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3 text-right">Present</th>
                      <th className="px-5 py-3 text-right">Late</th>
                      <th className="px-5 py-3 text-right">Half Day</th>
                      <th className="px-5 py-3 text-right">Absent</th>
                      <th className="px-5 py-3 text-right">Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendanceReport.employees.map((row) => (
                      <tr key={row.employeeId} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{row.name}</p>
                          <p className="font-mono text-xs text-slate-500">{row.employeeId}</p>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{row.department}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums">{row.present}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-amber-700 tabular-nums">{row.late}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">{row.halfDay}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-red-700 tabular-nums">{row.absent}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                          {row.totalHours.toFixed(2)}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
