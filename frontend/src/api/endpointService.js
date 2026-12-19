
import api from "./client";

// Fetch all active endpoints
export async function getEndpoints() {
  const response = await api.get("/endpoints");
  return response.data;
}

// Fetch one endpoint
export async function getEndpoint(id) {
  const response = await api.get(`/endpoints/${id}`);
  return response.data;
}

// Register a new endpoint
export async function createEndpoint(endpointData) {
  const response = await api.post("/endpoints", endpointData);
  return response.data;
}

// Update endpoint configuration
export async function updateEndpoint(id, endpointData) {
  const response = await api.patch(
    `/endpoints/${id}`,
    endpointData
  );

  return response.data;
}

// Deactivate endpoint
export async function deactivateEndpoint(id) {
  const response = await api.delete(`/endpoints/${id}`);
  return response.data;
}

// Manually test an endpoint
export async function testEndpoint(id) {
  const response = await api.post(
    `/monitoring/endpoints/${id}/test`
  );

  return response.data;
}

// Fetch monitoring history for an endpoint
export async function getEndpointHistory(id, limit = 20) {
  const response = await api.get(
    `/monitoring/endpoints/${id}/history`,
    {
      params: { limit },
    }
  );

  return response.data;
}