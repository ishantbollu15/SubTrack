import api from "./client";

export async function registerUser({ name, email, password }) {
  const { data } = await api.post("/auth/register", { name, email, password });
  return data;
}

export async function loginUser({ email, password }) {
  // The backend login expects form fields named "username" and "password"
  const body = new URLSearchParams({ username: email, password });
  const { data } = await api.post("/auth/login", body);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get("/auth/me");
  return data;
}