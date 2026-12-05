import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000/api";

// One shared Axios instance: every API call in the app goes through this.
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120000,
});

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says 401 (token expired), get a new token and retry once
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const refresh = localStorage.getItem("refresh_token");
    const isAuthCall = original?.url?.includes("/auth/");

    if (
      error.response?.status === 401 &&
      !original._retry &&
      refresh &&
      !isAuthCall
    ) {
      original._retry = true;
      try {
        const res = await axios.post(`${BASE_URL}/auth/refresh/`, { refresh });
        localStorage.setItem("access_token", res.data.access);
        original.headers.Authorization = `Bearer ${res.data.access}`;
        return api(original); // repeat the failed request
      } catch {
        // Refresh token is also expired: send the user back to login
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);