import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  ECS_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
  KRW_PER_USD,
} from "./pricing";

/**
 * ECS Fargate scales in task-step increments.
 * Tasks run 24/7 (min tasks always on for availability).
 * Additional tasks scale up during peak but we estimate based on peak.
 */
function estimateFargateTasks(peakConcurrentSessions: number): number {
  const p = ECS_PRICING;
  return Math.max(
    p.fargate.minTasks,
    Math.ceil(peakConcurrentSessions / p.fargate.sessionsPerTask)
  );
}

export function calculateEcsCost(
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
  const taskCount = estimateFargateTasks(peakConcurrent);

  const p = ECS_PRICING;

  // Fargate tasks run 24/7 — pay per vCPU-hr and GB-hr
  const fargateVcpu =
    taskCount * p.fargate.vcpuPerTask * p.fargate.vcpuPerHour * HOURS_PER_MONTH;
  const fargateMemory =
    taskCount * p.fargate.gbPerTask * p.fargate.gbPerHour * HOURS_PER_MONTH;
  const dataTransfer = p.networking.avgDataTransferGbPerMonth * p.networking.dataTransferPerGb;
  const compute = fargateVcpu + fargateMemory + dataTransfer;

  // --- Modern tech stack ---
  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    // ElastiCache Valkey Serverless
    const a = ADDON_PRICING.valkey.serverless;
    const estimatedEcpus = Math.max(a.minEcpus, Math.ceil(peakConcurrent / 100));
    memory += estimatedEcpus * a.perEcpuHour * HOURS_PER_MONTH;
    memory += Math.max(a.minStorageGb, workload.monthlyActiveUsers * 0.001) * a.perGbHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    // OpenSearch Serverless
    const os = ADDON_PRICING.opensearchServerless;
    memory += (os.minIndexingOcus + os.minSearchOcus) * os.ocuPerHour * HOURS_PER_MONTH;
    memory += workload.monthlyActiveUsers * 0.05 * os.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests;
    const lambdaDurationGbSec = monthlyToolCalls * (ADDON_PRICING.lambda.avgDurationMs / 1000) * (ADDON_PRICING.lambda.avgMemoryMb / 1024);
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.lambda.perMillionRequests +
      lambdaDurationGbSec * ADDON_PRICING.lambda.perGbSecond;
  }

  let observability = 0;
  if (features.observability) {
    const cw = ADDON_PRICING.cloudwatch;
    observability +=
      cw.avgLogGbPerMonth * cw.logIngestionPerGb +
      cw.dashboardPerMonth * 3 +
      cw.avgCustomMetrics * cw.metricsPerMonth +
      (monthlySessions / 1_000_000) * cw.xrayTracesPerMillion;
  }

  let security = 0;
  if (features.policyEngine) {
    const sm = ADDON_PRICING.secretsManager;
    security += sm.avgSecrets * sm.perSecretPerMonth;
    security += 50;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    // Dedicated Fargate task for sandboxed execution
    codeInterpreter +=
      2 * p.fargate.vcpuPerHour * HOURS_PER_MONTH +
      4 * p.fargate.gbPerHour * HOURS_PER_MONTH;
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
    // ECS/Fargate has less ops overhead than EKS (no node management)
    let totalOpsHours = le.baseInfraOpsHoursPerMonth * 0.7;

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

    const salaryUsd = (labor.engineerMonthlySalary * 10000) / KRW_PER_USD;
    laborDevelopment =
      (totalDevMonths * salaryUsd) / labor.amortizationMonths;
    laborOperations =
      (totalOpsHours / WORKING_HOURS_PER_MONTH) * salaryUsd;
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

  return { provider: "ecs", totalMonthlyCost, breakdown };
}
