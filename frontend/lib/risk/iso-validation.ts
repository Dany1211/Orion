/**
 * ISO Standards Risk Validation Engine
 *
 * Validates project risks against internationally recognized standards:
 * - ISO 31000:2018 (Risk Management — Principles, Framework, Process)
 * - ISO/IEC 27001:2022 & ISO/IEC 27005 (Information Security Risk Management)
 * - ISO/IEC 25010:2023 (Systems & Software Quality Requirements and Evaluation)
 * - ISO/IEC 16085 / ISO/IEC 12207 (Software & Systems Engineering Risk Process)
 */

import { evaluateRisksMetrics, type RiskEvaluationMetrics } from "@/lib/metrics/evaluation";

export type IsoComplianceStatus = "compliant" | "needs_review" | "non_compliant";

export type RiskLevelValue = "low" | "medium" | "high" | "critical";

export type RiskCategoryValue =
  | "technical"
  | "resource"
  | "scope"
  | "timeline"
  | "external"
  | "security";

export interface RiskInput {
  id?: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  level?: string | null;
  probability?: number | null;
  impact?: number | null;
  mitigation_strategy?: string | null;
}

export interface IsoCheckItem {
  id: string;
  label: string;
  standard: string;
  clause: string;
  passed: boolean;
  message: string;
}

export interface IsoRiskValidationResult {
  riskId?: string;
  status: IsoComplianceStatus;
  isCompliant: boolean;
  score: number; // 0 - 100
  riskMatrixScore: number; // probability * impact (0.00 - 1.00)
  expectedLevel: RiskLevelValue;
  declaredLevel: RiskLevelValue;
  levelAligned: boolean;
  matchedStandards: string[];
  controls: string[];
  checks: IsoCheckItem[];
  recommendations: string[];
}

export interface IsoProjectValidationSummary {
  totalRisks: number;
  compliantCount: number;
  needsReviewCount: number;
  nonCompliantCount: number;
  complianceRate: number; // 0 - 100
  averageScore: number; // 0 - 100
  overallStatus: IsoComplianceStatus;
  standardsApplied: string[];
  results: IsoRiskValidationResult[];
  evaluationMetrics: RiskEvaluationMetrics;
}

const VALID_LEVELS: RiskLevelValue[] = ["low", "medium", "high", "critical"];
const VALID_CATEGORIES: RiskCategoryValue[] = [
  "technical",
  "resource",
  "scope",
  "timeline",
  "external",
  "security",
];

const SECURITY_KEYWORDS = [
  "auth",
  "authentication",
  "authorization",
  "encrypt",
  "pii",
  "gdpr",
  "hipaa",
  "soc2",
  "token",
  "jwt",
  "password",
  "leak",
  "breach",
  "vulnerability",
  "xss",
  "csrf",
  "sql",
  "injection",
  "privacy",
  "compliance",
  "access control",
  "security",
  "secret",
  "api key",
  "rls",
];

const QUALITY_KEYWORDS = [
  "performance",
  "latency",
  "scalability",
  "availability",
  "reliability",
  "downtime",
  "architecture",
  "database",
  "integration",
  "api",
  "migration",
  "maintainability",
  "compatibility",
  "test",
  "memory",
  "throughput",
];

const LIFECYCLE_KEYWORDS = [
  "deadline",
  "schedule",
  "timeline",
  "delay",
  "scope",
  "creep",
  "resource",
  "staff",
  "skill",
  "vendor",
  "third-party",
  "dependency",
  "budget",
  "delivery",
];

const TREATMENT_VERBS = [
  "implement",
  "enforce",
  "use",
  "add",
  "configure",
  "establish",
  "monitor",
  "audit",
  "review",
  "test",
  "automate",
  "isolate",
  "encrypt",
  "validate",
  "limit",
  "backup",
  "schedule",
  "allocate",
  "define",
  "conduct",
  "adopt",
  "mitigate",
  "avoid",
  "transfer",
  "reduce",
  "refactor",
  "cache",
  "rate",
];

export function clampUnitScore(value: unknown, fallback = 0.5): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  if (num < 0) return 0;
  if (num > 1) return 1;
  return Math.round(num * 1000) / 1000;
}

export function normalizeRiskLevel(level: unknown): RiskLevelValue {
  const normalized = String(level || "medium").toLowerCase().trim();
  if (VALID_LEVELS.includes(normalized as RiskLevelValue)) {
    return normalized as RiskLevelValue;
  }
  return "medium";
}

export function normalizeRiskCategory(category: unknown): RiskCategoryValue {
  const normalized = String(category || "technical").toLowerCase().trim();
  if (VALID_CATEGORIES.includes(normalized as RiskCategoryValue)) {
    return normalized as RiskCategoryValue;
  }
  if (normalized === "compliance") return "security";
  if (normalized === "schedule") return "timeline";
  return "technical";
}

/**
 * ISO 31000:2018 Risk Matrix Classification
 * Exposure = Likelihood (probability) x Consequence (impact)
 */
export function computeExpectedLevel(probability: number, impact: number): RiskLevelValue {
  const exposure = probability * impact;
  if (exposure >= 0.65 || (probability >= 0.8 && impact >= 0.75)) return "critical";
  if (exposure >= 0.36 || impact >= 0.8) return "high";
  if (exposure >= 0.14) return "medium";
  return "low";
}

function isLevelAligned(declared: RiskLevelValue, expected: RiskLevelValue): boolean {
  const order: Record<RiskLevelValue, number> = {
    low: 0,
    medium: 1,
    high: 2,
    critical: 3,
  };
  // Exact match or within 1 adjacent tier for borderline scores
  return Math.abs(order[declared] - order[expected]) <= 1 && (declared === expected || order[declared] >= order[expected]);
}

function detectIsoControls(risk: RiskInput, category: RiskCategoryValue): {
  standards: string[];
  controls: string[];
} {
  const text = `${risk.title || ""} ${risk.description || ""} ${risk.mitigation_strategy || ""}`.toLowerCase();
  const standards = new Set<string>(["ISO 31000:2018"]);
  const controls = new Set<string>([
    "ISO 31000 §6.4.2 (Risk Identification)",
    "ISO 31000 §6.4.3 (Risk Analysis)",
    "ISO 31000 §6.5 (Risk Treatment)",
  ]);

  const hasSecuritySignal =
    category === "security" || SECURITY_KEYWORDS.some((kw) => text.includes(kw));
  if (hasSecuritySignal) {
    standards.add("ISO/IEC 27001:2022");
    standards.add("ISO/IEC 27005");
    if (text.includes("auth") || text.includes("access") || text.includes("rls") || text.includes("token")) {
      controls.add("ISO/IEC 27001 A.5.15 (Access Control)");
    }
    if (text.includes("encrypt") || text.includes("secret") || text.includes("password") || text.includes("tls")) {
      controls.add("ISO/IEC 27001 A.8.24 (Use of Cryptography)");
    }
    if (text.includes("pii") || text.includes("gdpr") || text.includes("privacy") || text.includes("compliance")) {
      controls.add("ISO/IEC 27001 A.5.34 (Privacy & PII Protection)");
    }
    if (text.includes("vulnerability") || text.includes("injection") || text.includes("xss") || text.includes("breach")) {
      controls.add("ISO/IEC 27001 A.8.8 (Technical Vulnerability Management)");
    }
    if (controls.size === 3) {
      controls.add("ISO/IEC 27005 §8 (Information Security Risk Assessment)");
    }
  }

  const hasQualitySignal =
    category === "technical" || QUALITY_KEYWORDS.some((kw) => text.includes(kw));
  if (hasQualitySignal) {
    standards.add("ISO/IEC 25010:2023");
    if (text.includes("performance") || text.includes("latency") || text.includes("scalab")) {
      controls.add("ISO/IEC 25010 §4.2.2 (Performance Efficiency)");
    } else if (text.includes("availability") || text.includes("reliab") || text.includes("downtime")) {
      controls.add("ISO/IEC 25010 §4.2.4 (Reliability)");
    } else {
      controls.add("ISO/IEC 25010 §4.2.7 (Maintainability)");
    }
  }

  const hasLifecycleSignal =
    ["timeline", "scope", "resource", "external"].includes(category) ||
    LIFECYCLE_KEYWORDS.some((kw) => text.includes(kw));
  if (hasLifecycleSignal) {
    standards.add("ISO/IEC 16085");
    controls.add("ISO/IEC 16085 §6.3 (Project & Lifecycle Risk Management)");
  }

  return {
    standards: Array.from(standards),
    controls: Array.from(controls),
  };
}

/**
 * Validates a single risk item against ISO 31000, ISO/IEC 27001/27005,
 * ISO/IEC 25010, and ISO/IEC 16085 criteria.
 */
export function validateRiskAgainstIso(risk: RiskInput): IsoRiskValidationResult {
  const title = String(risk.title || "").trim();
  const description = String(risk.description || "").trim();
  const mitigation = String(risk.mitigation_strategy || "").trim();
  const category = normalizeRiskCategory(risk.category);
  const declaredLevel = normalizeRiskLevel(risk.level);

  const hasValidProbability =
    risk.probability !== null &&
    risk.probability !== undefined &&
    Number.isFinite(Number(risk.probability)) &&
    Number(risk.probability) >= 0 &&
    Number(risk.probability) <= 1;

  const hasValidImpact =
    risk.impact !== null &&
    risk.impact !== undefined &&
    Number.isFinite(Number(risk.impact)) &&
    Number(risk.impact) >= 0 &&
    Number(risk.impact) <= 1;

  const probability = clampUnitScore(risk.probability, 0.5);
  const impact = clampUnitScore(risk.impact, 0.5);
  const riskMatrixScore = Math.round(probability * impact * 1000) / 1000;
  const expectedLevel = computeExpectedLevel(probability, impact);
  const levelAligned = isLevelAligned(declaredLevel, expectedLevel);

  const { standards, controls } = detectIsoControls(risk, category);

  const checks: IsoCheckItem[] = [];
  const recommendations: string[] = [];

  // Check 1: ISO 31000 Risk Identification
  const identificationPassed = title.length >= 6 && description.length >= 20;
  checks.push({
    id: "iso_31000_identification",
    label: "Risk Identification & Context",
    standard: "ISO 31000:2018",
    clause: "§6.4.2",
    passed: identificationPassed,
    message: identificationPassed
      ? "Risk event, source, and consequence are clearly documented."
      : "Title and description must clearly define the risk event and business/technical impact.",
  });
  if (!identificationPassed) {
    recommendations.push("Expand the risk description (min 20 chars) to specify cause, event, and impact per ISO 31000 §6.4.2.");
  }

  // Check 2: ISO 31000 Quantitative Likelihood & Consequence
  const metricsPassed = hasValidProbability && hasValidImpact;
  checks.push({
    id: "iso_31000_metrics",
    label: "Likelihood & Consequence Scoring",
    standard: "ISO 31000:2018",
    clause: "§6.4.3",
    passed: metricsPassed,
    message: metricsPassed
      ? `Probability (${Math.round(probability * 100)}%) and Impact (${Math.round(impact * 100)}%) are within valid [0, 1] bounds.`
      : "Probability and impact must be explicitly scored between 0.0 and 1.0.",
  });
  if (!metricsPassed) {
    recommendations.push("Assign explicit probability and impact values (0.0–1.0) per ISO 31000 §6.4.3.");
  }

  // Check 3: ISO 31000 Risk Matrix Level Alignment
  checks.push({
    id: "iso_31000_matrix",
    label: "Risk Evaluation Matrix Alignment",
    standard: "ISO 31000:2018",
    clause: "§6.4.4",
    passed: levelAligned,
    message: levelAligned
      ? `Declared level '${declaredLevel}' aligns with exposure score ${riskMatrixScore.toFixed(2)} (expected '${expectedLevel}').`
      : `Declared level '${declaredLevel}' under-rates exposure score ${riskMatrixScore.toFixed(2)} (expected '${expectedLevel}').`,
  });
  if (!levelAligned) {
    recommendations.push(`Adjust severity level to '${expectedLevel}' to match the ISO 31000 probability × impact matrix.`);
  }

  // Check 4: ISO 31000 Risk Treatment / Actionable Mitigation
  const mitigationWords = mitigation.toLowerCase().split(/\s+/).filter(Boolean);
  const hasActionVerb = TREATMENT_VERBS.some((verb) => mitigation.toLowerCase().includes(verb));
  const treatmentPassed = mitigation.length >= 25 && mitigationWords.length >= 5 && hasActionVerb;
  checks.push({
    id: "iso_31000_treatment",
    label: "Actionable Risk Treatment Plan",
    standard: "ISO 31000:2018",
    clause: "§6.5",
    passed: treatmentPassed,
    message: treatmentPassed
      ? "Mitigation strategy defines concrete risk treatment actions."
      : "Mitigation strategy should specify concrete actions (e.g., implement, monitor, enforce, isolate).",
  });
  if (!treatmentPassed) {
    recommendations.push("Specify concrete preventive or corrective treatment steps per ISO 31000 §6.5.");
  }

  // Check 5: Domain-Specific ISO Standard Coverage (27001 / 25010 / 16085)
  const domainPassed = VALID_CATEGORIES.includes(category) && controls.length >= 4;
  const domainStandard = standards.find((s) => s !== "ISO 31000:2018") || "ISO/IEC 25010:2023";
  checks.push({
    id: "iso_domain_mapping",
    label: "Domain Standard & Control Mapping",
    standard: domainStandard,
    clause: category === "security" ? "Annex A" : "§6",
    passed: domainPassed,
    message: domainPassed
      ? `Mapped to ${domainStandard} (${controls[controls.length - 1]}).`
      : "Risk category should map cleanly to an ISO domain control.",
  });
  if (!domainPassed) {
    recommendations.push(`Map this risk to an explicit ${domainStandard} control or quality characteristic.`);
  }

  // Calculate weighted ISO compliance score (0-100)
  const weights = [20, 20, 20, 25, 15];
  const score = checks.reduce((acc, check, idx) => acc + (check.passed ? weights[idx] : 0), 0);

  let status: IsoComplianceStatus = "compliant";
  if (score < 60) {
    status = "non_compliant";
  } else if (score < 85 || !levelAligned || !treatmentPassed) {
    status = "needs_review";
  }

  return {
    riskId: risk.id,
    status,
    isCompliant: status === "compliant",
    score,
    riskMatrixScore,
    expectedLevel,
    declaredLevel,
    levelAligned,
    matchedStandards: standards,
    controls,
    checks,
    recommendations,
  };
}

/**
 * Validates all risks for a project and returns an aggregate ISO compliance report.
 */
export function validateProjectRisksIso(risks: RiskInput[]): IsoProjectValidationSummary {
  const results = (risks || []).map(validateRiskAgainstIso);
  const totalRisks = results.length;

  if (totalRisks === 0) {
    return {
      totalRisks: 0,
      compliantCount: 0,
      needsReviewCount: 0,
      nonCompliantCount: 0,
      complianceRate: 100,
      averageScore: 100,
      overallStatus: "compliant",
      standardsApplied: ["ISO 31000:2018", "ISO/IEC 27001:2022", "ISO/IEC 25010:2023", "ISO/IEC 16085"],
      results: [],
      evaluationMetrics: evaluateRisksMetrics([]),
    };
  }

  const compliantCount = results.filter((r) => r.status === "compliant").length;
  const needsReviewCount = results.filter((r) => r.status === "needs_review").length;
  const nonCompliantCount = results.filter((r) => r.status === "non_compliant").length;
  const complianceRate = Math.round((compliantCount / totalRisks) * 100);
  const averageScore = Math.round(results.reduce((sum, r) => sum + r.score, 0) / totalRisks);

  const standardsSet = new Set<string>();
  results.forEach((r) => r.matchedStandards.forEach((s) => standardsSet.add(s)));

  let overallStatus: IsoComplianceStatus = "compliant";
  if (nonCompliantCount > 0 || averageScore < 65) {
    overallStatus = "non_compliant";
  } else if (needsReviewCount > 0 || averageScore < 85) {
    overallStatus = "needs_review";
  }

  return {
    totalRisks,
    compliantCount,
    needsReviewCount,
    nonCompliantCount,
    complianceRate,
    averageScore,
    overallStatus,
    standardsApplied: Array.from(standardsSet),
    results,
    evaluationMetrics: evaluateRisksMetrics(risks || []),
  };
}
