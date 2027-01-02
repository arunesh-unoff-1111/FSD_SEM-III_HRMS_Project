import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Users,
  Download,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Building2
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { departmentService, employeeService } from "../../services/hrmsService.js";
import {
  exportToCSV,
  formatDate,
  getErrorMessage
} from "../../utils/formatters.js";
import {
  ConfirmDialog,
  EmptyState,
  ErrorNotice,
  GlassPanel,
  Modal,
  PageHeader,
  PaginationBar,
  StatusLabel,
  TableSkeleton,
  UserAvatar
} from "../../components/UIPrimitives.jsx";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  employeeId: "",
  department: "",
  designation: "",
  phone: "",
  dateOfJoining: new Date().toISOString().slice(0, 10),
  employmentStatus: "active",
  role: "employee",
  baseSalary: "",
  address: "",
  profileImage: ""
};

export const EmployeesPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const { data } = await departmentService.getAll();
      setDepartments(data.departments || []);
    } catch {
      // Handled by main fetch
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await employeeService.getAll({
        search: search.trim() || undefined,
        department: deptFilter || undefined,
        status: statusFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 10
      });
      setEmployees(data.employees || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, statusFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    const timer = setTimeout(loadEmployees, 220);
    return () => clearTimeout(timer);
  }, [loadEmployees]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    setEditing(emp);
    setForm({
      name: emp.user?.name || "",
      email: emp.user?.email || "",
      password: "",
      employeeId: emp.employeeId || "",
      department: emp.department?._id || "",
      designation: emp.designation || "",
      phone: emp.phone || "",
      dateOfJoining: emp.dateOfJoining ? new Date(emp.dateOfJoining).toISOString().slice(0, 10) : "",
      employmentStatus: emp.employmentStatus || "active",
      role: emp.user?.role === "manager" ? "manager" : "employee",
      baseSalary: emp.baseSalary || "",
      address: emp.address || "",
      profileImage: emp.profileImage || ""
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        department: form.department || null,
        baseSalary: Number(form.baseSalary) || 0
      };
      if (editing) {
        delete payload.password;
        await employeeService.update(editing._id, payload);
        toast.success("Employee record updated.");
      } else {
        await employeeService.create(payload);
        toast.success("Employee added successfully.");
      }
      setModalOpen(false);
      loadEmployees();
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
      await employeeService.remove(deleteTarget._id);
      toast.success("Employee removed.");
      setDeleteTarget(null);
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      "employees-directory.csv",
      ["Employee ID", "Name", "Email", "Department", "Designation", "Phone", "Joined", "Status"],
      employees.map((e) => [
        e.employeeId,
        e.user?.name || "",
        e.user?.email || "",
        e.department?.name || "Unassigned",
        e.designation,
        e.phone,
        formatDate(e.dateOfJoining),
        e.employmentStatus
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        subtitle={`${total} employee record${total === 1 ? "" : "s"} in directory`}
        actions={
          <>
            {employees.length > 0 && (
              <button type="button" onClick={handleExport} className="ns-btn-teal">
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={openCreateModal} className="ns-btn-primary">
                <Plus className="h-4 w-4" />
                <span>Add Employee</span>
              </button>
            )}
          </>
        }
      />

      {/* Search, Filters & View Toggle */}
      <GlassPanel className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, ID, email, or designation..."
            className="ns-input py-2 pl-10"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="ns-select py-2"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>{d.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="ns-select py-2"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="on-leave">On Leave</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [field, ord] = e.target.value.split(":");
            setSortBy(field);
            setSortOrder(ord);
          }}
          className="ns-select py-2"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="employeeId:asc">ID (A–Z)</option>
          <option value="dateOfJoining:desc">Recently Joined</option>
          <option value="designation:asc">Designation (A–Z)</option>
        </select>

        {/* Grid / Table Toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0a1229]/80 p-1">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              viewMode === "grid"
                ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                : "text-slate-400 hover:text-white"
            }`}
            aria-label="Card grid view"
            title="Card grid view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              viewMode === "table"
                ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                : "text-slate-400 hover:text-white"
            }`}
            aria-label="Table view"
            title="Table view"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </GlassPanel>

      {error && <ErrorNotice message={error} onRetry={loadEmployees} />}

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : employees.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees found"
          description={
            search || deptFilter || statusFilter
              ? "Try adjusting your search or filter criteria."
              : "Start building your workforce directory by adding your first employee."
          }
          actionLabel={isAdmin && !search && !deptFilter && !statusFilter ? "Add First Employee" : undefined}
          onAction={openCreateModal}
        />
      ) : viewMode === "grid" ? (
        <GlassPanel className="overflow-hidden">
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {employees.map((emp) => (
              <div key={emp._id} className="ns-glass-subcard flex flex-col justify-between p-5 hover:border-white/[0.15]">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar src={emp.profileImage} name={emp.user?.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-white">
                          {emp.user?.name || "Unlinked User"}
                        </p>
                        <p className="truncate text-xs text-slate-400">{emp.designation}</p>
                      </div>
                    </div>
                    <StatusLabel status={emp.employmentStatus} />
                  </div>

                  <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-3.5 text-xs text-slate-300">
                    <p className="flex items-center gap-2 truncate">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">{emp.department?.name || "Unassigned"}</span>
                      <span className="ml-auto font-mono text-[11px] text-teal-300 tabular-nums">{emp.employeeId}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">{emp.user?.email || "—"}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="tabular-nums">{emp.phone || "—"}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <Link
                    to={`/employees/${emp._id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 hover:underline"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Profile</span>
                  </Link>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(emp)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-blue-300"
                        title="Edit employee"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(emp)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        title="Delete employee"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <PaginationBar page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </GlassPanel>
      ) : (
        <GlassPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="ns-table-head">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Employee ID</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Designation</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {employees.map((emp) => (
                  <tr key={emp._id} className="ns-table-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar src={emp.profileImage} name={emp.user?.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">
                            {emp.user?.name || "Unlinked User"}
                          </p>
                          <p className="truncate text-xs text-slate-400">{emp.user?.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-teal-300 tabular-nums">
                      {emp.employeeId}
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {emp.department?.name || "Unassigned"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-200">{emp.designation}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(emp.dateOfJoining)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusLabel status={emp.employmentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/employees/${emp._id}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
                          title="View profile"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(emp)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-blue-300"
                              title="Edit employee"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(emp)}
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                              title="Delete employee"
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
          <PaginationBar page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </GlassPanel>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Employee" : "Add New Employee"}
        subtitle={
          editing
            ? "Update employee details and role assignment."
            : "Creates both the login account and linked employee record."
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="ns-label">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="ns-input"
              />
            </div>
            {!editing && (
              <div>
                <label className="ns-label">Temporary Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="ns-input"
                />
              </div>
            )}
            <div>
              <label className="ns-label">Employee ID *</label>
              <input
                type="text"
                required
                placeholder="EMP101"
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                className="ns-input font-mono uppercase"
              />
            </div>
            <div>
              <label className="ns-label">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="ns-select w-full"
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ns-label">Designation *</label>
              <input
                type="text"
                required
                placeholder="Software Engineer"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Phone *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Date of Joining *</label>
              <input
                type="date"
                required
                value={form.dateOfJoining}
                onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Account Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="ns-select w-full"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            <div>
              <label className="ns-label">Status</label>
              <select
                value={form.employmentStatus}
                onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}
                className="ns-select w-full"
              >
                <option value="active">Active</option>
                <option value="on-leave">On Leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="ns-label">Base Monthly Salary (optional)</label>
              <input
                type="number"
                min="0"
                value={form.baseSalary}
                onChange={(e) => setForm({ ...form, baseSalary: e.target.value })}
                className="ns-input font-mono"
              />
            </div>
            <div>
              <label className="ns-label">Profile Image URL (optional)</label>
              <input
                type="url"
                placeholder="https://..."
                value={form.profileImage}
                onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
                className="ns-input"
              />
            </div>
          </div>
          <div>
            <label className="ns-label">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="ns-input"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="ns-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="ns-btn-primary">
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Employee"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete employee record?"
        message={`This will permanently remove ${deleteTarget?.user?.name || "this employee"} (${deleteTarget?.employeeId}), their user login, attendance logs, and leave requests.`}
        confirmLabel="Delete Employee"
        loading={deleting}
      />
    </div>
  );
};
