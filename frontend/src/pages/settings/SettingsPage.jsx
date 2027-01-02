import React, { useEffect, useState } from "react";
import { Shield, UserCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { authService } from "../../services/hrmsService.js";
import { formatDate, getErrorMessage, getRoleLabel } from "../../utils/formatters.js";
import {
  GlassPanel,
  PageHeader,
  SectionTitle,
  UserAvatar
} from "../../components/UIPrimitives.jsx";

export const SettingsPage = () => {
  const { user, employee, refreshProfile, setUser, setEmployee, setAuthToken } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({ name: "", phone: "", address: "" });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    refreshProfile().catch(() => {});
  }, [refreshProfile]);

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      phone: employee?.phone || "",
      address: employee?.address || ""
    });
  }, [user, employee]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await authService.updateProfile(profileForm);
      setUser(data.user);
      setEmployee(data.employee || null);
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    setSavingPwd(true);
    try {
      const { data } = await authService.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword
      });
      if (data.token) setAuthToken(data.token);
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your personal information and account security."
      />

      {/* Profile Identity Strip */}
      <GlassPanel className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <UserAvatar src={employee?.profileImage} name={user?.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl font-bold text-white">{user?.name}</h2>
          <p className="mt-0.5 text-sm text-slate-400">
            {user?.email} · {getRoleLabel(user?.role)}
            {employee ? ` · ${employee.employeeId}` : ""}
          </p>
        </div>
        {employee && (
          <div className="flex flex-wrap gap-6 text-xs text-slate-400">
            <div>
              <p>Department</p>
              <p className="mt-0.5 font-medium text-white">{employee.department?.name || "Unassigned"}</p>
            </div>
            <div>
              <p>Date of Joining</p>
              <p className="mt-0.5 font-medium text-white tabular-nums">{formatDate(employee.dateOfJoining)}</p>
            </div>
          </div>
        )}
      </GlassPanel>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <GlassPanel className="p-5 sm:p-6">
          <SectionTitle
            title="Personal Details"
            subtitle="Update your name and contact details"
            actions={<UserCheck className="h-4.5 w-4.5 text-teal-300" />}
          />

          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <div>
              <label className="ns-label">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="ns-input"
              />
            </div>

            {employee && (
              <>
                <div>
                  <label className="ns-label">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="ns-input"
                  />
                </div>
                <div>
                  <label className="ns-label">Address</label>
                  <textarea
                    rows={2}
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="ns-input"
                  />
                </div>
              </>
            )}

            <button type="submit" disabled={savingProfile} className="ns-btn-primary">
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </GlassPanel>

        {/* Password Change Form */}
        <GlassPanel className="p-5 sm:p-6">
          <SectionTitle
            title="Change Password"
            subtitle="Changing your password invalidates all earlier active sessions."
            actions={<Shield className="h-4.5 w-4.5 text-blue-300" />}
          />

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label className="ns-label">Current Password</label>
              <input
                type="password"
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                className="ns-input"
              />
            </div>
            <div>
              <label className="ns-label">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                className="ns-input"
              />
            </div>

            <button type="submit" disabled={savingPwd} className="ns-btn-teal">
              {savingPwd ? "Updating..." : "Update Password"}
            </button>
          </form>
        </GlassPanel>
      </div>
    </div>
  );
};
