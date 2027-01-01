import React, { useCallback, useEffect, useState } from "react";
import { Clock, LogIn, LogOut, Plus, Download } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { attendanceService, employeeService } from "../../services/hrmsService.js";
import { exportToCSV, formatDate, formatTime, getErrorMessage, MONTH_NAMES } from "../../utils/formatters.js";
import {
  EmptyState,
  ErrorNotice,
  Modal,
  PageHeader,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

export const AttendancePage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";
  const isManagerOrAdmin = isAdmin || user?.role === "manager";

  const now = new Date();
  const [tab, setTab] = useState(isManagerOrAdmin ? "team" : "my");
  const [todayRecord, setTodayRecord] = useState(null);
  const [hasProfile, setHasProfile] = useState(true);
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clockBusy, setClockBusy] = useState(false);

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [statusFilter, setStatusFilter] = useState("");

  const [markOpen, setMarkOpen] = useState(false);
  const [markForm, setMarkForm] = useState({
    employee: "",
    date: now.toISOString().slice(0, 10),
    status: "present",
    workingHours: "8",
    notes: ""
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [todayRes, listRes] = await Promise.all([
        attendanceService.getToday(),
        tab === "my"
          ? attendanceService.getMy({ month, year })
          : attendanceService.getAll({ month, year, status: statusFilter || undefined })
      ]);
      setTodayRecord(todayRes.data.attendance);
      setHasProfile(todayRes.data.hasEmployeeProfile);
      setRecords(listRes.data.attendance || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, month, year, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isAdmin) {
      employeeService.getAll({ limit: 100 }).then(({ data }) => setEmployees(data.employees || [])).catch(() => {});
    }
  }, [isAdmin]);

  const handleClock = async (direction) => {
    setClockBusy(true);
    try {
      const res = direction === "in"
        ? await attendanceService.checkIn()
        : await attendanceService.checkOut();
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setClockBusy(false);
    }
  };

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await attendanceService.mark(markForm);
      toast.success("Attendance record saved.");
      setMarkOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      `attendance-${year}-${String(month).padStart(2, "0")}.csv`,
      ["Date", "Employee", "ID", "Check In", "Check Out", "Hours", "Status"],
      records.map((r) => [
        r.date,
        r.employee?.user?.name || user.name,
        r.employee?.employeeId || "",
        formatTime(r.checkIn),
        formatTime(r.checkOut),
        r.workingHours || 0,
        r.status
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        subtitle="Track daily check-ins, working hours, late arrivals, and monthly logs."
        actions={
          <>
            {records.length > 0 && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setMarkOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Mark Attendance</span>
              </button>
            )}
          </>
        }
      />

      {/* Self-Service Clock Widget */}
      {hasProfile && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Today · {formatDate(now)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-slate-700 tabular-nums">
              <span>Check In: <strong className="font-mono text-slate-900">{formatTime(todayRecord?.checkIn)}</strong></span>
              <span>Check Out: <strong className="font-mono text-slate-900">{formatTime(todayRecord?.checkOut)}</strong></span>
              {todayRecord?.workingHours > 0 && (
                <span>Hours: <strong className="font-mono text-slate-900">{Number(todayRecord.workingHours).toFixed(2)}h</strong></span>
              )}
              {todayRecord && <StatusLabel status={todayRecord.status} />}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {!todayRecord ? (
              <button
                type="button"
                disabled={clockBusy}
                onClick={() => handleClock("in")}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>{clockBusy ? "Checking in..." : "Check In"}</span>
              </button>
            ) : !todayRecord.checkOut ? (
              <button
                type="button"
                disabled={clockBusy}
                onClick={() => handleClock("out")}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                <span>{clockBusy ? "Checking out..." : "Check Out"}</span>
              </button>
            ) : (
              <span className="text-sm font-medium text-emerald-700">Shift completed</span>
            )}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        {isManagerOrAdmin ? (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("team")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "team" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {isAdmin ? "All Attendance" : "Team Attendance"}
            </button>
            <button
              type="button"
              onClick={() => setTab("my")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === "my" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              My Attendance
            </button>
          </div>
        ) : (
          <span className="text-sm font-medium text-slate-700">Personal Attendance Log</span>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>{m}</option>
            ))}
          </select>
          <input
            type="number"
            min="2000"
            max="2100"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-sm text-slate-700"
          />
          {tab === "team" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="half-day">Half Day</option>
              <option value="absent">Absent</option>
              <option value="on-leave">On Leave</option>
            </select>
          )}
        </div>
      </div>

      {error && <ErrorNotice message={error} onRetry={loadData} />}

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No attendance records found"
          description="Check in to start logging daily attendance for this period."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  {tab === "team" && <th className="px-5 py-3">Employee</th>}
                  <th className="px-5 py-3">Check In</th>
                  <th className="px-5 py-3">Check Out</th>
                  <th className="px-5 py-3 text-right">Hours</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-slate-800">{rec.date}</td>
                    {tab === "team" && (
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{rec.employee?.user?.name || "Unknown"}</p>
                        <p className="text-xs text-slate-500">{rec.employee?.employeeId} · {rec.employee?.department?.name || "Unassigned"}</p>
                      </td>
                    )}
                    <td className="px-5 py-3 font-mono text-xs tabular-nums">{formatTime(rec.checkIn)}</td>
                    <td className="px-5 py-3 font-mono text-xs tabular-nums">{formatTime(rec.checkOut)}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                      {rec.workingHours ? `${Number(rec.workingHours).toFixed(2)}h` : "—"}
                    </td>
                    <td className="px-5 py-3"><StatusLabel status={rec.status} /></td>
                    <td className="px-5 py-3 text-xs text-slate-500">{rec.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Mark Attendance Modal */}
      <Modal
        open={markOpen}
        onClose={() => setMarkOpen(false)}
        title="Mark or Update Attendance"
        subtitle="Record or adjust an employee's attendance entry for any date."
      >
        <form onSubmit={handleMarkSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Employee *</label>
            <select
              required
              value={markForm.employee}
              onChange={(e) => setMarkForm({ ...markForm, employee: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.user?.name} ({e.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={markForm.date}
                onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status *</label>
              <select
                value={markForm.status}
                onChange={(e) => setMarkForm({ ...markForm, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half-day">Half Day</option>
                <option value="absent">Absent</option>
                <option value="on-leave">On Leave</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Working Hours</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={markForm.workingHours}
              onChange={(e) => setMarkForm({ ...markForm, workingHours: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={2}
              value={markForm.notes}
              onChange={(e) => setMarkForm({ ...markForm, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setMarkOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60">
              {saving ? "Saving..." : "Save Record"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
