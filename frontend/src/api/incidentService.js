
import api from "./client";

// Fetch all incidents with optional filters
export async function getIncidents(filters = {}) {
  const response = await api.get("/incidents", {
    params: filters,
  });

  return response.data;
}

// Fetch individual incident details
export async function getIncident(id) {
  const response = await api.get(`/incidents/${id}`);

  return response.data;
}

// Update incident status
export async function updateIncidentStatus(id, status) {
  const response = await api.patch(
    `/incidents/${id}/status`,
    { status }
  );

  return response.data;
}
