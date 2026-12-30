import axios from "axios";

const TOKEN_KEY = "student_crud_token";
const rawBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const baseURL = rawBaseUrl.replace(/\/+$/, "");

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
}

export function clearStoredToken() {
  setStoredToken("");
}

// Set VITE_API_URL in the hosting provider. Do not add a trailing slash.
const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" }
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || "";
    const isAuthAttempt = requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");
    if (error.response?.status === 401 && !isAuthAttempt) {
      clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler(error.response?.data?.message || "Session expired. Please sign in again.");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
