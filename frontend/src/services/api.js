import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_URL || "/api";
const baseURL = rawBaseUrl.endsWith("/api") || rawBaseUrl === "/api"
  ? rawBaseUrl
  : `${rawBaseUrl.replace(/\/$/, "")}/api`;

// Hold JWT strictly in JS memory rather than localStorage/sessionStorage
let memoryToken = null;
let unauthorizedHandler = null;

export const setAuthToken = (token) => {
  memoryToken = token || null;
};

export const getAuthToken = () => memoryToken;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.request.use(
  (config) => {
    if (memoryToken) {
      config.headers.Authorization = `Bearer ${memoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && unauthorizedHandler) {
      const requestUrl = error.config?.url || "";
      const isAuthEntry = requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register") || requestUrl.includes("/auth/setup-admin");
      if (!isAuthEntry) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
