import { API_ENDPOINTS } from "./endpoints";
import type { IsoProjectValidationSummary, RiskInput } from "@/lib/risk/iso-validation";

export interface ValidateProjectRisksIsoPayload {
  projectId?: string;
  risks?: RiskInput[];
}

export interface ValidateProjectRisksIsoResponse {
  success: boolean;
  summary: IsoProjectValidationSummary;
  error?: string;
}

/**
 * Validates project risks against ISO 31000, ISO/IEC 27001, ISO/IEC 25010,
 * and ISO/IEC 16085 standards via the backend validation endpoint.
 */
export async function validateProjectRisksIsoApi(
  payload: ValidateProjectRisksIsoPayload
): Promise<IsoProjectValidationSummary> {
  const res = await fetch(API_ENDPOINTS.RISKS_VALIDATE_ISO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data: ValidateProjectRisksIsoResponse = await res.json().catch(() => ({
    success: false,
    summary: {
      totalRisks: 0,
      compliantCount: 0,
      needsReviewCount: 0,
      nonCompliantCount: 0,
      complianceRate: 100,
      averageScore: 100,
      overallStatus: "compliant",
      standardsApplied: [],
      results: [],
    },
    error: "Invalid response from ISO validation service",
  }));

  if (!res.ok) {
    throw new Error(data.error || "ISO risk validation failed");
  }

  return data.summary;
}
