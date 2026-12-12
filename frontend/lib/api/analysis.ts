import { API_ENDPOINTS } from "./endpoints";

export interface AnalyzeProjectPayload {
  projectId: string;
}

/**
 * Triggers the AI Requirement Intelligence analysis for a project.
 * Returns the raw Fetch response promise for progress/milestone tracking.
 */
export function analyzeProjectApi(projectId: string): Promise<Response> {
  return fetch(API_ENDPOINTS.ANALYZE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ projectId }),
  });
}

/**
 * Runs the AI Requirement Intelligence analysis and resolves parsed JSON data.
 */
export async function triggerProjectAnalysis(projectId: string): Promise<any> {
  const response = await analyzeProjectApi(projectId);

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    throw new Error(errorJson.error || "Analysis failed");
  }

  return response.json();
}

