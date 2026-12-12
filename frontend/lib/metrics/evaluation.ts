/**
 * Optimal Evaluation Metrics Engine for Orion
 *
 * Implements standard statistical & ML evaluation metrics:
 * - Classification: Precision, Recall, F1-Score, Accuracy (binary & macro/weighted multiclass)
 * - Regression: MSE (Mean Squared Error), RMSE (Root Mean Squared Error), MAE, R²
 *
 * Applied to Orion's domain entities:
 * 1. Risk Severity Classification & ISO 31000 Exposure Calibration
 * 2. Requirement Extraction & Acceptance Criteria Quality
 * 3. Task Effort & Sprint Velocity Estimation Accuracy
 */

export interface BinaryClassificationMetrics {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1Score: number;
  accuracy: number;
  support: number;
}

export interface ClassMetricItem {
  label: string;
  precision: number;
  recall: number;
  f1Score: number;
  support: number;
}

export interface MulticlassClassificationMetrics {
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  weightedF1: number;
  totalSamples: number;
  perClass: ClassMetricItem[];
}

export interface RegressionMetrics {
  mse: number;
  rmse: number;
  mae: number;
  r2: number;
  sampleCount: number;
}

export interface RiskEvaluationMetrics {
  multiclass: MulticlassClassificationMetrics;
  highRiskDetection: BinaryClassificationMetrics;
  exposureCalibration: RegressionMetrics;
}

export interface RequirementEvaluationMetrics {
  qualityClassification: BinaryClassificationMetrics;
  acceptanceCriteriaRate: number;
  effortCoverageRate: number;
  totalRequirements: number;
}

export interface EstimationEvaluationMetrics {
  taskEffortError: RegressionMetrics;
  sprintVelocityError: RegressionMetrics;
  source: "actual_hours" | "sprint_velocity" | "none";
}

export interface ProjectEvaluationReport {
  overallScore: number; // 0 - 100
  riskMetrics: RiskEvaluationMetrics;
  requirementMetrics: RequirementEvaluationMetrics;
  estimationMetrics: EstimationEvaluationMetrics;
  evaluatedAt: string;
}

function round4(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10000) / 10000;
}

/**
 * Computes binary Precision, Recall, F1-Score, and Accuracy.
 */
export function computeBinaryClassificationMetrics(
  yTrue: boolean[],
  yPred: boolean[]
): BinaryClassificationMetrics {
  const n = Math.min(yTrue.length, yPred.length);
  if (n === 0) {
    return {
      tp: 0,
      fp: 0,
      fn: 0,
      tn: 0,
      precision: 0,
      recall: 0,
      f1Score: 0,
      accuracy: 0,
      support: 0,
    };
  }

  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;

  for (let i = 0; i < n; i++) {
    const t = Boolean(yTrue[i]);
    const p = Boolean(yPred[i]);
    if (t && p) tp++;
    else if (!t && p) fp++;
    else if (t && !p) fn++;
    else tn++;
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = (tp + tn) / n;

  return {
    tp,
    fp,
    fn,
    tn,
    precision: round4(precision),
    recall: round4(recall),
    f1Score: round4(f1Score),
    accuracy: round4(accuracy),
    support: tp + fn,
  };
}

/**
 * Computes per-class, macro, and weighted Precision, Recall, F1-Score, and Accuracy.
 */
export function computeMulticlassMetrics(
  yTrue: string[],
  yPred: string[],
  labels: string[]
): MulticlassClassificationMetrics {
  const n = Math.min(yTrue.length, yPred.length);
  if (n === 0 || labels.length === 0) {
    return {
      accuracy: 0,
      macroPrecision: 0,
      macroRecall: 0,
      macroF1: 0,
      weightedF1: 0,
      totalSamples: 0,
      perClass: labels.map((label) => ({
        label,
        precision: 0,
        recall: 0,
        f1Score: 0,
        support: 0,
      })),
    };
  }

  let correct = 0;
  for (let i = 0; i < n; i++) {
    if (yTrue[i] === yPred[i]) correct++;
  }
  const accuracy = correct / n;

  const perClass: ClassMetricItem[] = labels.map((label) => {
    const binTrue = yTrue.slice(0, n).map((v) => v === label);
    const binPred = yPred.slice(0, n).map((v) => v === label);
    const m = computeBinaryClassificationMetrics(binTrue, binPred);
    return {
      label,
      precision: m.precision,
      recall: m.recall,
      f1Score: m.f1Score,
      support: m.support,
    };
  });

  const activeClasses = perClass.filter((c) => c.support > 0);
  const divisor = activeClasses.length > 0 ? activeClasses.length : 1;

  const macroPrecision =
    activeClasses.reduce((sum, c) => sum + c.precision, 0) / divisor;
  const macroRecall =
    activeClasses.reduce((sum, c) => sum + c.recall, 0) / divisor;
  const macroF1 =
    activeClasses.reduce((sum, c) => sum + c.f1Score, 0) / divisor;

  const weightedF1 =
    perClass.reduce((sum, c) => sum + c.f1Score * c.support, 0) / n;

  return {
    accuracy: round4(accuracy),
    macroPrecision: round4(macroPrecision),
    macroRecall: round4(macroRecall),
    macroF1: round4(macroF1),
    weightedF1: round4(weightedF1),
    totalSamples: n,
    perClass,
  };
}

/**
 * Computes MSE (Mean Squared Error), RMSE (Root Mean Squared Error), MAE, and R².
 */
export function computeRegressionMetrics(
  actuals: number[],
  predicted: number[]
): RegressionMetrics {
  const n = Math.min(actuals.length, predicted.length);
  if (n === 0) {
    return { mse: 0, rmse: 0, mae: 0, r2: 0, sampleCount: 0 };
  }

  let sumSqErr = 0;
  let sumAbsErr = 0;
  let sumActual = 0;

  for (let i = 0; i < n; i++) {
    const a = Number(actuals[i]) || 0;
    const p = Number(predicted[i]) || 0;
    const err = a - p;
    sumSqErr += err * err;
    sumAbsErr += Math.abs(err);
    sumActual += a;
  }

  const mse = sumSqErr / n;
  const rmse = Math.sqrt(mse);
  const mae = sumAbsErr / n;

  const meanActual = sumActual / n;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const diff = (Number(actuals[i]) || 0) - meanActual;
    ssTot += diff * diff;
  }
  const r2 = ssTot > 0 ? 1 - sumSqErr / ssTot : mse === 0 ? 1 : 0;

  return {
    mse: round4(mse),
    rmse: round4(rmse),
    mae: round4(mae),
    r2: round4(r2),
    sampleCount: n,
  };
}

const LEVEL_EXPOSURE_ANCHOR: Record<string, number> = {
  low: 0.1,
  medium: 0.25,
  high: 0.5,
  critical: 0.8,
};

function computeExpectedRiskLevel(probability: number, impact: number): string {
  const exposure = probability * impact;
  if (exposure >= 0.65 || (probability >= 0.8 && impact >= 0.75)) return "critical";
  if (exposure >= 0.36 || impact >= 0.8) return "high";
  if (exposure >= 0.14) return "medium";
  return "low";
}

/**
 * Evaluates risk classification (Precision, Recall, F1) and exposure calibration (MSE, RMSE).
 */
export function evaluateRisksMetrics(risks: any[]): RiskEvaluationMetrics {
  const items = risks || [];
  const yTrueLevels: string[] = [];
  const yPredLevels: string[] = [];
  const yTrueHigh: boolean[] = [];
  const yPredHigh: boolean[] = [];
  const actualExposures: number[] = [];
  const predictedAnchors: number[] = [];

  for (const r of items) {
    const p = Number.isFinite(Number(r.probability))
      ? Math.max(0, Math.min(1, Number(r.probability)))
      : 0.5;
    const im = Number.isFinite(Number(r.impact))
      ? Math.max(0, Math.min(1, Number(r.impact)))
      : 0.5;
    const expected = computeExpectedRiskLevel(p, im);
    const declared = String(r.level || "medium").toLowerCase().trim();
    const validDeclared = ["low", "medium", "high", "critical"].includes(declared)
      ? declared
      : "medium";

    yTrueLevels.push(expected);
    yPredLevels.push(validDeclared);
    yTrueHigh.push(expected === "high" || expected === "critical");
    yPredHigh.push(validDeclared === "high" || validDeclared === "critical");

    actualExposures.push(p * im);
    predictedAnchors.push(LEVEL_EXPOSURE_ANCHOR[validDeclared] ?? 0.25);
  }

  return {
    multiclass: computeMulticlassMetrics(yTrueLevels, yPredLevels, [
      "low",
      "medium",
      "high",
      "critical",
    ]),
    highRiskDetection: computeBinaryClassificationMetrics(yTrueHigh, yPredHigh),
    exposureCalibration: computeRegressionMetrics(actualExposures, predictedAnchors),
  };
}

/**
 * Evaluates requirement extraction quality using Precision, Recall, and F1-Score.
 * - Ground truth positive: requirement is confirmed/implemented (or has valid title + description)
 * - Predicted positive: requirement meets quality bar (has acceptance criteria + effort estimate)
 */
export function evaluateRequirementsMetrics(
  requirements: any[]
): RequirementEvaluationMetrics {
  const items = requirements || [];
  if (items.length === 0) {
    return {
      qualityClassification: computeBinaryClassificationMetrics([], []),
      acceptanceCriteriaRate: 0,
      effortCoverageRate: 0,
      totalRequirements: 0,
    };
  }

  const yTrue: boolean[] = [];
  const yPred: boolean[] = [];
  let withCriteria = 0;
  let withEffort = 0;

  for (const req of items) {
    const status = String(req.status || "confirmed").toLowerCase();
    const hasTitle = String(req.title || "").trim().length >= 4;
    const hasDesc = String(req.description || "").trim().length >= 12;
    const hasCriteria =
      Array.isArray(req.acceptance_criteria) && req.acceptance_criteria.length > 0;
    const hasEffort = Number(req.estimated_effort_hours) > 0;

    if (hasCriteria) withCriteria++;
    if (hasEffort) withEffort++;

    const isActionableTruth =
      status !== "rejected" && status !== "draft" && hasTitle && hasDesc;
    const passesQualityPred = hasCriteria && hasEffort;

    yTrue.push(isActionableTruth);
    yPred.push(passesQualityPred);
  }

  return {
    qualityClassification: computeBinaryClassificationMetrics(yTrue, yPred),
    acceptanceCriteriaRate: round4(withCriteria / items.length),
    effortCoverageRate: round4(withEffort / items.length),
    totalRequirements: items.length,
  };
}

/**
 * Evaluates effort and velocity estimation accuracy using MSE and RMSE.
 */
export function evaluateEstimationMetrics(
  sprints: any[],
  tasks: any[]
): EstimationEvaluationMetrics {
  const taskItems = tasks || [];
  const sprintItems = sprints || [];

  // 1. Task actual_hours vs estimated_hours
  const taskActuals: number[] = [];
  const taskEstimated: number[] = [];

  for (const t of taskItems) {
    const est = Number(t.estimated_hours);
    const act = Number(t.actual_hours);
    if (Number.isFinite(est) && est > 0 && Number.isFinite(act) && act > 0) {
      taskActuals.push(act);
      taskEstimated.push(est);
    }
  }

  const taskEffortError = computeRegressionMetrics(taskActuals, taskEstimated);

  // 2. Sprint velocity_points vs assigned task story_points
  const sprintActualPoints: number[] = [];
  const sprintPlannedVelocity: number[] = [];

  for (const sp of sprintItems) {
    const planned = Number(sp.velocity_points);
    if (!Number.isFinite(planned) || planned <= 0) continue;

    const sprintTasks = taskItems.filter((t) => t.sprint_id === sp.id);
    if (sprintTasks.length === 0) continue;

    const assignedPoints = sprintTasks.reduce(
      (sum, t) => sum + (Number(t.story_points) > 0 ? Number(t.story_points) : 3),
      0
    );

    sprintActualPoints.push(assignedPoints);
    sprintPlannedVelocity.push(planned);
  }

  const sprintVelocityError = computeRegressionMetrics(
    sprintActualPoints,
    sprintPlannedVelocity
  );

  const source: EstimationEvaluationMetrics["source"] =
    taskEffortError.sampleCount > 0
      ? "actual_hours"
      : sprintVelocityError.sampleCount > 0
        ? "sprint_velocity"
        : "none";

  return {
    taskEffortError,
    sprintVelocityError,
    source,
  };
}

/**
 * Computes the complete optimal evaluation report for a project.
 */
export function evaluateProjectMetrics(params: {
  risks?: any[];
  requirements?: any[];
  sprints?: any[];
  tasks?: any[];
}): ProjectEvaluationReport {
  const riskMetrics = evaluateRisksMetrics(params.risks || []);
  const requirementMetrics = evaluateRequirementsMetrics(params.requirements || []);
  const estimationMetrics = evaluateEstimationMetrics(
    params.sprints || [],
    params.tasks || []
  );

  // Composite Optimal Score (0 - 100)
  const riskF1Component =
    riskMetrics.multiclass.totalSamples > 0
      ? riskMetrics.multiclass.macroF1 * 100
      : 100;
  const riskCalibrationComponent =
    riskMetrics.exposureCalibration.sampleCount > 0
      ? Math.max(0, 100 - riskMetrics.exposureCalibration.rmse * 100)
      : 100;
  const reqF1Component =
    requirementMetrics.totalRequirements > 0
      ? requirementMetrics.qualityClassification.f1Score * 100
      : 100;

  const overallScore = Math.round(
    riskF1Component * 0.35 + riskCalibrationComponent * 0.35 + reqF1Component * 0.3
  );

  return {
    overallScore: Math.max(0, Math.min(100, overallScore)),
    riskMetrics,
    requirementMetrics,
    estimationMetrics,
    evaluatedAt: new Date().toISOString(),
  };
}
