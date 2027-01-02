import React, { useCallback, useEffect, useState } from "react";
import { Wallet, Plus, FileText, Pencil, Trash2, Printer } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { employeeService, payrollService } from "../../services/hrmsService.js";
import { formatCurrency, formatDate, getErrorMessage, MONTH_NAMES } from "../../utils/formatters.js";
import {
  ConfirmDialog,
  EmptyState,
  ErrorNotice,
  GlassPanel,
  Modal,
  PageHeader,
  StatCard,
  StatusLabel,
  TableSkeleton
} from "../../components/UIPrimitives.jsx";

const now = new Date();
const EMPTY_FORM = {
  employee: "",
  month: now.getMonth() + 1,
  year: now.getFullYear(),
  basicSalary: "",
  allowances: "0",
  bonuses: "0",
  deductions: "0",
  tax: "0",
  status: "draft",
  notes: ""
};

export const PayrollPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";

  const [payrolls, setPayrolls] = useState([]);
  const [summary, setSummary] = useState({ totalNet: 0, totalGross: 0, totalDeductions: 0 });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(now.getFullYear());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [slipTarget, setSlipTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPayrolls = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await payrollService.getAll({
        month: monthFilter || undefined,
        year: yearFilter || undefined
      });
      setPayrolls(data.payrolls || []);
      setSummary(data.summary || { totalNet: 0, totalGross: 0, totalDeductions: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter]);

  useEffect(() => {
    loadPayrolls();
  }, [loadPayrolls]);

  useEffect(() => {
    if (isAdmin) {
      employeeService.getAll({ limit: 100 }).then(({ data }) => setEmployees(data.employees || [])).catch(() => {});
    }
  }, [isAdmin]);

  const previewNet =
    (Number(form.basicSalary) || 0) +
    (Number(form.allowances) || 0) +
    (Number(form.bonuses) || 0) -
    (Number(form.deductions) || 0) -
    (Number(form.tax) || 0);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      employee: item.employee?._id || "",
      month: item.month,
      year: item.year,
      basicSalary: String(item.basicSalary ?? 0),
      allowances: String(item.allowances ?? 0),
      bonuses: String(item.bonuses ?? 0),
      deductions: String(item.deductions ?? 0),
      tax: String(item.tax ?? 0),
      status: item.status || "draft",
      notes: item.notes || ""
    });
    setModalOpen(true);
  };

  const handleEmployeePick = (empId) => {
    const picked = employees.find((e) => e._id === empId);
    setForm((prev) => ({
      ...prev,
      employee: empId,
      basicSalary: picked?.baseSalary ? String(picked.baseSalary) : prev.basicSalary
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        month: Number(form.month),
        year: Number(form.year),
        basicSalary: Number(form.basicSalary) || 0,
        allowances: Number(form.allowances) || 0,
        bonuses: Number(form.bonuses) || 0,
        deductions: Number(form.deductions) || 0,
        tax: Number(form.tax) || 0
      };
      if (editing) {
        await payrollService.update(editing._id, payload);
        toast.success("Payroll record updated.");
      } else {
        await payrollService.create(payload);
        toast.success("Payroll record created.");
      }
      setModalOpen(false);
      loadPayrolls();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await payrollService.remove(deleteTarget._id);
      toast.success("Payroll record deleted.");
      setDeleteTarget(null);
      loadPayrolls();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payroll"
        subtitle={
          isAdmin
            ? "Manage monthly compensation, net salary calculations, and salary slips."
            : "View your salary history and download printable salary slips."
        }
        actions={
          isAdmin && (
            <button type="button" onClick={openCreate} className="ns-btn-primary">
              <Plus className="h-4 w-4" />
              <span>Generate Payroll</span>
            </button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Gross Earnings" value={formatCurrency(summary.totalGross)} subtext="Basic + Allowances + Bonuses" icon={Wallet} accent="blue" />
        <StatCard label="Total Deductions & Tax" value={formatCurrency(summary.totalDeductions)} subtext="Deductions + Tax" icon={Wallet} accent="amber" />
        <StatCard label="Total Net Payable" value={formatCurrency(summary.totalNet)} subtext="Net = Gross − Deductions − Tax" icon={Wallet} accent="teal" />
      </div>

      {/* Filters */}
      <GlassPanel className="flex flex-wrap items-center gap-3 p-4">
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="ns-select py-2"
        >
          <option value="">All Months</option>
          {MONTH_NAMES.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <input
          type="number"
          min="2000"
          max="2100"
          value={yearFilter}
          onChange={(e) => setYearFilter(Number(e.target.value))}
          className="ns-input w-28 py-2 font-mono"
        />
      </GlassPanel>

      {error && <ErrorNotice message={error} onRetry={loadPayrolls} />}

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : payrolls.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payroll records found"
          description={
            isAdmin
              ? "Generate monthly salary records to begin tracking payroll."
              : "Your salary slips will appear here once processed by HR."
          }
          actionLabel={isAdmin ? "Generate Payroll" : undefined}
          onAction={openCreate}
        />
      ) : (
        <GlassPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="ns-table-head">
                <tr>
                  <th className="px-5 py-3.5">Period</th>
                  {isAdmin && <th className="px-5 py-3.5">Employee</th>}
                  <th className="px-5 py-3.5 text-right">Basic</th>
                  <th className="px-5 py-3.5 text-right">Allowances / Bonus</th>
                  <th className="px-5 py-3.5 text-right">Deductions / Tax</th>
                  <th className="px-5 py-3.5 text-right">Net Salary</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {payrolls.map((item) => (
                  <tr key={item._id} className="ns-table-row">
                    <td className="px-5 py-3.5 font-medium text-white whitespace-nowrap">
                      {MONTH_NAMES[item.month - 1]} {item.year}
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-white">{item.employee?.user?.name || "Unknown"}</p>
                        <p className="text-xs text-slate-400">
                          {item.employee?.employeeId} · {item.employee?.department?.name || "Unassigned"}
                        </p>
                      </td>
                    )}
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-200 tabular-nums">
                      {formatCurrency(item.basicSalary)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-emerald-300 tabular-nums">
                      +{formatCurrency((item.allowances || 0) + (item.bonuses || 0))}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-rose-300 tabular-nums">
                      -{formatCurrency((item.deductions || 0) + (item.tax || 0))}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-teal-300 tabular-nums">
                      {formatCurrency(item.netSalary)}
                    </td>
                    <td className="px-5 py-3.5"><StatusLabel status={item.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSlipTarget(item)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                          title="View Salary Slip"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-blue-300"
                              title="Edit payroll"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                              title="Delete payroll"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Payroll Record" : "Generate Monthly Payroll"}
        subtitle="Net Salary = Basic + Allowances + Bonuses − Deductions − Tax"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && (
            <div>
              <label className="ns-label">Employee *</label>
              <select
                required
                value={form.employee}
                onChange={(e) => handleEmployeePick(e.target.value)}
                className="ns-select w-full"
              >
                <option value="">Select employee</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.user?.name} ({e.employeeId})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="ns-label">Month *</label>
              <select
                disabled={Boolean(editing)}
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className="ns-select w-full"
              >
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ns-label">Year *</label>
              <input
                type="number"
                disabled={Boolean(editing)}
                min="2000"
                max="2100"
                required
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Basic Salary *</label>
              <input
                type="number"
                min="0"
                required
                value={form.basicSalary}
                onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Allowances</label>
              <input
                type="number"
                min="0"
                value={form.allowances}
                onChange={(e) => setForm({ ...form, allowances: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Bonuses</label>
              <input
                type="number"
                min="0"
                value={form.bonuses}
                onChange={(e) => setForm({ ...form, bonuses: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Deductions</label>
              <input
                type="number"
                min="0"
                value={form.deductions}
                onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Tax</label>
              <input
                type="number"
                min="0"
                value={form.tax}
                onChange={(e) => setForm({ ...form, tax: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="ns-select w-full"
              >
                <option value="draft">Draft</option>
                <option value="processed">Processed</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="ns-glass-subcard flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-slate-300">Calculated Net Salary</span>
            <span className="font-mono text-lg font-bold text-teal-300 tabular-nums">
              {formatCurrency(previewNet)}
            </span>
          </div>

          <div>
            <label className="ns-label">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="ns-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="ns-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="ns-btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Payroll"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Salary Slip Modal (kept crisp white for professional PDF printing) */}
      {slipTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setSlipTarget(null)}
        >
          <div
            className="salary-slip-printable w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">Northstar HR</h2>
                <p className="text-sm text-slate-500">
                  Salary Slip · {MONTH_NAMES[slipTarget.month - 1]} {slipTarget.year}
                </p>
              </div>
              <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-800">
                {slipTarget.status}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Employee Name</p>
                <p className="font-semibold text-slate-900">{slipTarget.employee?.user?.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Employee ID</p>
                <p className="font-mono font-medium text-slate-900">{slipTarget.employee?.employeeId}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="text-slate-800">{slipTarget.employee?.department?.name || "Unassigned"}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Designation</p>
                <p className="text-slate-800">{slipTarget.employee?.designation}</p>
              </div>
              {slipTarget.paymentDate && (
                <div>
                  <p className="text-xs text-slate-500">Payment Date</p>
                  <p className="tabular-nums text-slate-800">{formatDate(slipTarget.paymentDate)}</p>
                </div>
              )}
            </div>

            <div className="mt-6 divide-y divide-slate-100 border-y border-slate-200 text-sm">
              <div className="flex justify-between py-2.5">
                <span className="text-slate-600">Basic Salary</span>
                <span className="font-mono tabular-nums">{formatCurrency(slipTarget.basicSalary)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-slate-600">Allowances</span>
                <span className="font-mono text-emerald-700 tabular-nums">+{formatCurrency(slipTarget.allowances)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-slate-600">Bonuses</span>
                <span className="font-mono text-emerald-700 tabular-nums">+{formatCurrency(slipTarget.bonuses)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-slate-600">Deductions</span>
                <span className="font-mono text-red-700 tabular-nums">-{formatCurrency(slipTarget.deductions)}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-slate-600">Tax</span>
                <span className="font-mono text-red-700 tabular-nums">-{formatCurrency(slipTarget.tax)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="font-display text-base font-semibold text-slate-900">Net Payable</span>
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(slipTarget.netSalary)}
              </span>
            </div>

            <div className="no-print mt-8 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSlipTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete payroll record?"
        message="This will permanently remove the selected monthly payroll record."
        confirmLabel="Delete Record"
        loading={deleting}
      />
    </div>
  );
};
