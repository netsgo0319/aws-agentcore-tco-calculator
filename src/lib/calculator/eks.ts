import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  EKS_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
} from "./pricing";

function estimateNodeCount(peakConcurrentSessions: number): number {
  const sessionsPerNode = 20;
  return Math.max(2, Math.ceil(peakConcurrentSessions / sessionsPerNode));
}

export function calculateEksCost(
  workload: WorkloadParams,
  features: FeatureFlags,
  labor: LaborParams
): ProviderCost {
  const monthlySessions =
    workload.monthlyActiveUsers *
    workload.sessionsPerUserPerDay *
    DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * workload.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * workload.toolCallRatePerTurn;
  const peakConcurrent = Math.ceil(
    (workload.monthlyActiveUsers * workload.sessionsPerUserPerDay) / 24
  );
  const nodeCount = estimateNodeCount(peakConcurrent);

  const p = EKS_PRICING;

  const controlPlane = p.controlPlane.perHour * HOURS_PER_MONTH;
  const workerNodes = nodeCount * p.workerNode.perHour * HOURS_PER_MONTH;
  const nat = p.networking.natGatewayPerHour * HOURS_PER_MONTH;
  const storage = nodeCount * 50 * p.storage.ebsPerGbMonth;
  const compute = controlPlane + workerNodes + nat + storage;

  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    memory += ADDON_PRICING.redis.cacheNodePerHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    memory +=
      ADDON_PRICING.opensearch.instancePerHour * HOURS_PER_MONTH +
      workload.monthlyActiveUsers * 0.05 * ADDON_PRICING.opensearch.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests +
      ADDON_PRICING.lambda.perMillionRequests * (monthlyToolCalls / 1_000_000) +
      monthlyToolCalls * 0.1 * ADDON_PRICING.lambda.perGbSecond;
  }

  let observability = 0;
  if (features.observability) {
    observability +=
      ADDON_PRICING.cloudwatch.avgLogGbPerMonth *
        ADDON_PRICING.cloudwatch.logIngestionPerGb +
      ADDON_PRICING.cloudwatch.dashboardPerMonth * 3 +
      ADDON_PRICING.cloudwatch.metricsPerMonth * 50;
  }

  let security = 0;
  if (features.policyEngine) {
    security += 50;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    codeInterpreter += 1 * p.workerNode.perHour * HOURS_PER_MONTH;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    evaluations += evalCount * 0.005;
  }

  let laborDevelopment = 0;
  let laborOperations = 0;
  if (labor.includeLabor) {
    const le = LABOR_ESTIMATES;
    let totalDevMonths = 0;
    let totalOpsHours = le.baseInfraOpsHoursPerMonth;

    const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
    for (const key of featureKeys) {
      if (features[key] && key in le) {
        const est = le[key as keyof typeof le] as {
          devMonths: number;
          opsHoursPerMonth: number;
        };
        totalDevMonths += est.devMonths;
        totalOpsHours += est.opsHoursPerMonth;
      }
    }

    laborDevelopment =
      (totalDevMonths * labor.engineerMonthlySalary) /
      labor.amortizationMonths;
    laborOperations =
      (totalOpsHours / WORKING_HOURS_PER_MONTH) * labor.engineerMonthlySalary;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment,
    laborOperations,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "eks", totalMonthlyCost, breakdown };
}
