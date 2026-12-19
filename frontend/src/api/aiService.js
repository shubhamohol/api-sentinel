
import api from "./client";

// Generate a new AI analysis
export async function analyzeIncident(incidentId) {
  const response = await api.post(
    `/ai/incidents/${incidentId}/analyze`
  );

  return response.data;
}

// Retrieve saved AI analyses
export async function getIncidentAnalyses(incidentId) {
  const response = await api.get(
    `/ai/incidents/${incidentId}/analyses`
  );

  return response.data;
}
