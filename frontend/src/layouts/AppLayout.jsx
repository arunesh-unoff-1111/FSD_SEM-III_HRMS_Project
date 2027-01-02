import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  Building2,
  Clock,
  CalendarDays,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  UserCircle2,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { notificationService } from "../services/hrmsService.js";
import { formatRelativeTime, getRoleLabel } from "../utils/formatters.js";
import { UserAvatar } from "../components/UIPrimitives.jsx";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/", icon: LayoutGrid, roles: ["admin", "manager", "employee"] },
  { label: "Employees", path: "/employees", icon: Users, roles: ["admin", "manager"] },
  { label: "Departments", path: "/departments", icon: Building2, roles: ["admin", "manager"] },
  { label: "Attendance", path: "/attendance", icon: Clock, roles: ["admin", "manager", "employee"] },
  { label: "Leave Management", path: "/leaves", icon: CalendarDays, roles: ["admin", "manager", "employee"] },
  { label: "Payroll", path: "/payroll", icon: Wallet, roles: ["admin", "manager", "employee"] },
  { label: "Reports", path: "/reports", icon: BarChart3, roles: ["admin", "manager"] },
  { label: "Notifications", path: "/notifications", icon: Bell, roles: ["admin", "manager", "employee"] },
  { label: "Settings", path: "/settings", icon: Settings, roles: ["admin", "manager", "employee"] }
];

const ROUTE_TITLES = {
  "/": "Dashboard",
  "/employees": "Employees",
  "/departments": "Departments",
  "/attendance": "Attendance",
  "/leaves": "Leave Management",
  "/payroll": "Payroll",
  "/reports": "Reports & Analytics",
  "/notifications": "Notifications",
  "/settings": "Settings"
};

export const AppLayout = () => {
  const { user, employee, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const bellRef = useRef(null);
  const profileRef = useRef(null);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => item.roles.includes(user?.role)),
    [user?.role]
  );

  const pageTitle = useMemo(() => {
    if (location.pathname.startsWith("/employees/")) return "Detail Employee";
    return ROUTE_TITLES[location.pathname] || "Northstar HR";
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const { data } = await notificationService.getAll();
        setNotifications(data.notifications?.slice(0, 5) || []);
        setUnreadCount(data.unreadCount || 0);
      } catch {
        // Silently skip if API unavailable
      }
    };
    loadNotifications();
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore error
    }
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="ns-glass-sidebar flex h-full flex-col p-3.5 text-slate-200">
      {/* Brand Lockup */}
      <div
        className={`flex items-center justify-between gap-2 pb-4 pt-1 ${
          collapsed && !isMobile ? "justify-center px-0" : "px-1.5"
        }`}
      >
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden whitespace-nowrap">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 font-display text-sm font-bold text-white shadow-[0_6px_18px_rgba(59,130,246,0.4)]">
            NH
          </div>
          {(!collapsed || isMobile) && (
            <span className="font-display text-base font-bold tracking-tight text-white">
              Northstar HR
            </span>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="mt-1 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? "bg-gradient-to-r from-blue-500 via-blue-500/95 to-indigo-500 text-white shadow-[0_8px_22px_rgba(59,130,246,0.38)]"
                    : "text-slate-300/85 hover:bg-white/[0.06] hover:text-white"
                } ${collapsed && !isMobile ? "justify-center px-2" : ""}`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isActive
                        ? "border-white/25 bg-white/15 text-white"
                        : "border-white/[0.06] bg-white/[0.04] text-slate-300 group-hover:border-white/[0.12] group-hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  {(!collapsed || isMobile) && item.path === "/notifications" && unreadCount > 0 && (
                    <span
                      className={`ml-auto rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        isActive ? "bg-white/20 text-white" : "bg-teal-500/20 text-teal-300"
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Divider & Logout */}
      <div className="mt-3 border-t border-white/[0.09] pt-3">
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? "Logout" : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-slate-300/85 transition-colors hover:bg-rose-500/12 hover:text-rose-200 whitespace-nowrap ${
            collapsed && !isMobile ? "justify-center px-2" : ""
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.04] text-slate-300">
            <LogOut className="h-4 w-4" />
          </span>
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="ns-ambient-bg relative flex min-h-screen w-full text-slate-100">
      {/* Subtle decorative corner dot grids */}
      <div
        aria-hidden="true"
        className="ns-dot-grid pointer-events-none fixed bottom-4 left-4 h-24 w-24 opacity-35 no-print"
      />
      <div
        aria-hidden="true"
        className="ns-dot-grid pointer-events-none fixed right-4 bottom-4 h-24 w-24 opacity-35 no-print"
      />

      {/* Desktop Floating Glass Sidebar Column */}
      <aside
        className={`relative z-20 hidden shrink-0 p-4 pr-0 transition-[width] duration-200 lg:flex lg:flex-col no-print ${
          collapsed ? "w-[96px]" : "w-[264px]"
        }`}
      >
        <div className="sticky top-4 flex h-[calc(100vh-2rem)] flex-col gap-3">
          {/* Top-left Circular Collapse Toggle matching Reference Image 2 */}
          <div className={`flex ${collapsed ? "justify-center" : "justify-start px-1"}`}>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-gradient-to-br from-blue-500/25 to-indigo-600/25 text-blue-200 shadow-[0_8px_24px_rgba(37,99,235,0.22)] backdrop-blur-xl transition-all hover:border-blue-400/40 hover:bg-blue-500/30 hover:text-white"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftClose className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
          <div className="min-h-0 flex-1">{renderSidebarContent(false)}</div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] p-3">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#060c20]/65 px-4 backdrop-blur-xl sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.05] text-slate-200 hover:bg-white/[0.1] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-400">
              <Link to="/" className="hidden transition-colors hover:text-white sm:inline whitespace-nowrap">
                Workspace
              </Link>
              <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-display font-semibold text-white">{pageTitle}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Notification Bell Dropdown */}
            <div ref={bellRef} className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((v) => !v)}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/[0.09] hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-teal-400 to-blue-500 px-1 font-mono text-[10px] font-bold text-slate-950 tabular-nums shadow-md">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0e1836]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <span className="font-display text-sm font-semibold text-white">Notifications</span>
                    <Link
                      to="/notifications"
                      className="text-xs font-medium text-teal-300 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-sm text-slate-400">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => {
                            if (!n.isRead) handleMarkRead(n._id);
                            setBellOpen(false);
                            navigate(n.link || "/notifications");
                          }}
                          className={`block w-full px-4 py-3 text-left transition-colors hover:bg-white/[0.05] ${
                            n.isRead ? "bg-transparent" : "bg-blue-500/[0.08]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-white">
                              {n.title}
                            </span>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1 text-left transition-colors hover:border-white/[0.08] hover:bg-white/[0.05]"
              >
                <UserAvatar src={employee?.profileImage} name={user?.name} size="sm" />
                <div className="hidden text-left sm:block">
                  <p className="max-w-[140px] truncate text-sm font-semibold leading-tight text-white">
                    {user?.name}
                  </p>
                  <p className="text-xs leading-tight text-slate-400">
                    {getRoleLabel(user?.role)}
                  </p>
                </div>
                <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2.5 w-60 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0e1836]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
                  <div className="border-b border-white/[0.08] px-4 py-3">
                    <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                    <p className="truncate text-xs text-slate-400">{user?.email}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      to="/settings"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 transition-colors hover:bg-white/[0.07] hover:text-white"
                    >
                      <UserCircle2 className="h-4 w-4 text-blue-300" />
                      <span>Profile & Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-500/15"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
