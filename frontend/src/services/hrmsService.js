import api from "./api.js";

export const authService = {
  getSetupStatus: () => api.get("/auth/setup-status"),
  setupAdmin: (payload) => api.post("/auth/setup-admin", payload),
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  logout: () => api.post("/auth/logout"),
  getMe: () => api.get("/auth/me"),
  updateProfile: (payload) => api.put("/auth/profile", payload),
  changePassword: (payload) => api.put("/auth/change-password", payload),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload),
  resetPassword: (payload) => api.post("/auth/reset-password", payload),
  listUsers: (params) => api.get("/auth/users", { params })
};

export const employeeService = {
  getMyProfile: () => api.get("/employees/me"),
  getAll: (params) => api.get("/employees", { params }),
  getById: (id) => api.get(`/employees/${id}`),
  create: (payload) => api.post("/employees", payload),
  update: (id, payload) => api.put(`/employees/${id}`, payload),
  remove: (id) => api.delete(`/employees/${id}`)
};

export const departmentService = {
  getAll: () => api.get("/departments"),
  getById: (id) => api.get(`/departments/${id}`),
  create: (payload) => api.post("/departments", payload),
  update: (id, payload) => api.put(`/departments/${id}`, payload),
  remove: (id) => api.delete(`/departments/${id}`)
};

export const attendanceService = {
  checkIn: (payload = {}) => api.post("/attendance/check-in", payload),
  checkOut: (payload = {}) => api.post("/attendance/check-out", payload),
  getToday: () => api.get("/attendance/today"),
  getMy: (params) => api.get("/attendance/my", { params }),
  getAll: (params) => api.get("/attendance", { params }),
  mark: (payload) => api.post("/attendance", payload),
  getReport: (params) => api.get("/attendance/report", { params })
};

export const leaveService = {
  getBalance: () => api.get("/leaves/balance"),
  getMy: () => api.get("/leaves/my"),
  getAll: (params) => api.get("/leaves", { params }),
  apply: (payload) => api.post("/leaves", payload),
  updateStatus: (id, payload) => api.put(`/leaves/${id}/status`, payload)
};

export const payrollService = {
  getMy: () => api.get("/payroll/my"),
  getAll: (params) => api.get("/payroll", { params }),
  getById: (id) => api.get(`/payroll/${id}`),
  create: (payload) => api.post("/payroll", payload),
  update: (id, payload) => api.put(`/payroll/${id}`, payload),
  remove: (id) => api.delete(`/payroll/${id}`)
};

export const notificationService = {
  getAll: (params) => api.get("/notifications", { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
  remove: (id) => api.delete(`/notifications/${id}`)
};

export const dashboardService = {
  getAdmin: () => api.get("/dashboard/admin"),
  getManager: () => api.get("/dashboard/manager"),
  getEmployee: () => api.get("/dashboard/employee"),
  getReports: (params) => api.get("/dashboard/reports", { params })
};
