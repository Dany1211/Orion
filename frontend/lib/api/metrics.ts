import { API_ENDPOINTS } from "./endpoints";
import type { ProjectEvaluationReport } from "@/lib/metrics/evaluation";

export interface EvaluateProjectMetricsPayload {
  projectId?: string;
  risks?: any[];
  requirements?: any[];
  sprints?: any[];
  tasks?: any[];
}

export interface EvaluateProjectMetricsResponse {
  success: boolean;
  report: ProjectEvaluationReport;
  error?: string;
}

/**
 * Evaluates optimal project metrics (Precision, Recall, F1-Score, MSE, RMSE)
 * via the backend evaluation endpoint.
 */
export async function evaluateProjectMetricsApi(
  payload: EvaluateProjectMetricsPayload
): Promise<ProjectEvaluationReport> {
  const res = await fetch(API_ENDPOINTS.METRICS_EVALUATE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data: EvaluateProjectMetricsResponse = await res.json().catch(() => ({
    success: false,
    report: {} as ProjectEvaluationReport,
    error: "Invalid response from metrics evaluation service",
  }));

  if (!res.ok) {
    throw new Error(data.error || "Project metrics evaluation failed");
  }

  return data.report;
}
