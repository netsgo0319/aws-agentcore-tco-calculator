import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  EC2_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
} from "./pricing";

function estimateInstanceCount(peakConcurrentSessions: number): number {
  const sessionsPerInstance = 15;
  return Math.max(2, Math.ceil(peakConcurrentSessions / sessionsPerInstance));
}

export function calculateEc2Cost(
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
  const instanceCount = estimateInstanceCount(peakConcurrent);

  const p = EC2_PRICING;

  const instances = instanceCount * p.instance.perHour * HOURS_PER_MONTH;
  const lb =
    p.loadBalancer.perHour * HOURS_PER_MONTH +
    p.loadBalancer.perLcuHour * HOURS_PER_MONTH;
  const storage = instanceCount * 50 * p.storage.ebsPerGbMonth;
  const compute = instances + lb + storage;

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
    codeInterpreter += 1 * p.instance.perHour * HOURS_PER_MONTH;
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
    let totalOpsHours = le.baseInfraOpsHoursPerMonth * 1.5;

    const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
    for (const key of featureKeys) {
      if (features[key] && key in le) {
        const est = le[key as keyof typeof le] as {
          devMonths: number;
          opsHoursPerMonth: number;
        };
        totalDevMonths += est.devMonths;
        totalOpsHours += est.opsHoursPerMonth * 1.3;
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

  return { provider: "ec2", totalMonthlyCost, breakdown };
}
