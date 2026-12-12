import { API_ENDPOINTS } from "./endpoints";
import { validateProjectRisksIso, type IsoProjectValidationSummary, type RiskInput } from "@/lib/risk/iso-validation";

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
    summary: validateProjectRisksIso([]),
    error: "Invalid response from ISO validation service",
  }));

  if (!res.ok) {
    throw new Error(data.error || "ISO risk validation failed");
  }

  return data.summary;
}
