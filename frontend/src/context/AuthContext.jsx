import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authService } from "../services/hrmsService.js";
import { setAuthToken, setUnauthorizedHandler } from "../services/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [dbConnected, setDbConnected] = useState(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setEmployee(null);
  }, []);

  const checkStatus = useCallback(async () => {
    try {
      const { data } = await authService.getSetupStatus();
      setDbConnected(Boolean(data.dbConnected));
      setNeedsSetup(Boolean(data.needsSetup));
    } catch {
      setDbConnected(false);
      setNeedsSetup(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    checkStatus();
  }, [clearSession, checkStatus]);

  const applyAuthSession = useCallback((token, userData, employeeData = null) => {
    if (token) setAuthToken(token);
    setUser(userData);
    setEmployee(employeeData);
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await authService.getMe();
    setUser(data.user);
    setEmployee(data.employee || null);
    return data;
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authService.login({ email, password });
    applyAuthSession(data.token, data.user, data.employee || null);
    return data;
  }, [applyAuthSession]);

  const register = useCallback(async (payload) => {
    const { data } = await authService.register(payload);
    applyAuthSession(data.token, data.user, null);
    return data;
  }, [applyAuthSession]);

  const setupInitialAdmin = useCallback(async (payload) => {
    const { data } = await authService.setupAdmin(payload);
    setNeedsSetup(false);
    applyAuthSession(data.token, data.user, null);
    return data;
  }, [applyAuthSession]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on logout
    }
    clearSession();
  }, [clearSession]);

  const value = {
    user,
    employee,
    isAuthenticated: Boolean(user),
    dbConnected,
    needsSetup,
    loading,
    checkStatus,
    login,
    register,
    setupInitialAdmin,
    logout,
    refreshProfile,
    setUser,
    setEmployee,
    setAuthToken
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
