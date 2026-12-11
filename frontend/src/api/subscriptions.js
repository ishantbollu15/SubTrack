import api from "./client";

export async function listSubscriptions() {
  const { data } = await api.get("/subscriptions");
  return data;
}

export async function createSubscription(payload) {
  const { data } = await api.post("/subscriptions", payload);
  return data;
}

export async function updateSubscription(id, changes) {
  const { data } = await api.patch(`/subscriptions/${id}`, changes);
  return data;
}

export async function deleteSubscription(id) {
  await api.delete(`/subscriptions/${id}`);
}