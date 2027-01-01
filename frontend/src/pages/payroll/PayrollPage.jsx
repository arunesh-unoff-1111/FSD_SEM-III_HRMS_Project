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
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Generate Payroll</span>
            </button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Gross Earnings" value={formatCurrency(summary.totalGross)} subtext="Basic + Allowances + Bonuses" icon={Wallet} accent="navy" />
        <StatCard label="Total Deductions & Tax" value={formatCurrency(summary.totalDeductions)} subtext="Deductions + Tax" icon={Wallet} accent="amber" />
        <StatCard label="Total Net Payable" value={formatCurrency(summary.totalNet)} subtext="Net = Gross - Deductions - Tax" icon={Wallet} accent="emerald" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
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
          className="w-28 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-700"
        />
      </div>

      {error && <ErrorNotice message={error} onRetry={loadPayrolls} />}

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : payrolls.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payroll records found"
          description={isAdmin ? "Generate monthly salary records to begin tracking payroll." : "Your salary slips will appear here once processed by HR."}
          actionLabel={isAdmin ? "Generate Payroll" : undefined}
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Period</th>
                  {isAdmin && <th className="px-5 py-3">Employee</th>}
                  <th className="px-5 py-3 text-right">Basic</th>
                  <th className="px-5 py-3 text-right">Allowances / Bonus</th>
                  <th className="px-5 py-3 text-right">Deductions / Tax</th>
                  <th className="px-5 py-3 text-right">Net Salary</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrolls.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                      {MONTH_NAMES[item.month - 1]} {item.year}
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{item.employee?.user?.name || "Unknown"}</p>
                        <p className="text-xs text-slate-500">{item.employee?.employeeId} · {item.employee?.department?.name || "Unassigned"}</p>
                      </td>
                    )}
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">{formatCurrency(item.basicSalary)}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-emerald-700 tabular-nums">
                      +{formatCurrency((item.allowances || 0) + (item.bonuses || 0))}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-red-700 tabular-nums">
                      -{formatCurrency((item.deductions || 0) + (item.tax || 0))}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(item.netSalary)}
                    </td>
                    <td className="px-5 py-3.5"><StatusLabel status={item.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSlipTarget(item)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          title="View Salary Slip"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              title="Edit payroll"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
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
        </div>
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
              <label className="mb-1 block text-xs font-medium text-slate-700">Employee *</label>
              <select
                required
                value={form.employee}
                onChange={(e) => handleEmployeePick(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
              <label className="mb-1 block text-xs font-medium text-slate-700">Month *</label>
              <select
                disabled={Boolean(editing)}
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Year *</label>
              <input
                type="number"
                disabled={Boolean(editing)}
                min="2000"
                max="2100"
                required
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Basic Salary *</label>
              <input
                type="number"
                min="0"
                required
                value={form.basicSalary}
                onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Allowances</label>
              <input
                type="number"
                min="0"
                value={form.allowances}
                onChange={(e) => setForm({ ...form, allowances: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Bonuses</label>
              <input
                type="number"
                min="0"
                value={form.bonuses}
                onChange={(e) => setForm({ ...form, bonuses: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Deductions</label>
              <input
                type="number"
                min="0"
                value={form.deductions}
                onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Tax</label>
              <input
                type="number"
                min="0"
                value={form.tax}
                onChange={(e) => setForm({ ...form, tax: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="processed">Processed</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">Calculated Net Salary</span>
            <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(previewNet)}
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Payroll"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Salary Slip Modal */}
      {slipTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          onClick={() => setSlipTarget(null)}
        >
          <div
            className="salary-slip-printable w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">Northstar HR</h2>
                <p className="text-sm text-slate-500">
                  Salary Slip · {MONTH_NAMES[slipTarget.month - 1]} {slipTarget.year}
                </p>
              </div>
              <StatusLabel status={slipTarget.status} />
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
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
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
