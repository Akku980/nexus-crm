import axios from "axios";

// Intercept axios requests
axios.defaults.baseURL = "";
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Also intercept fetch globally since orval might use it
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const [resource, config] = args;
  const token = localStorage.getItem("auth_token");
  if (token) {
    const headers = new Headers((config && config.headers) || {});
    headers.set("Authorization", `Bearer ${token}`);
    if (config) {
      config.headers = headers;
    } else {
      args[1] = { headers };
    }
  }
  return originalFetch(...args);
};
