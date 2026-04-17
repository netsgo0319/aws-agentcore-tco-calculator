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
  KRW_PER_USD,
} from "./pricing";

/**
 * EKS scales in node-step increments.
 * Nodes run 24/7 regardless of actual usage (unlike serverless).
 */
function estimateNodeCount(peakConcurrentSessions: number): number {
  const p = EKS_PRICING;
  return Math.max(
    p.workerNode.minNodes,
    Math.ceil(peakConcurrentSessions / p.workerNode.sessionsPerNode)
  );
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

  // Nodes run 24/7 — you pay for the full month even at low utilization
  const controlPlane = p.controlPlane.perHour * HOURS_PER_MONTH;
  const workerNodes = nodeCount * p.workerNode.perHour * HOURS_PER_MONTH;
  const nat = p.networking.natGatewayPerHour * HOURS_PER_MONTH;
  const dataTransfer = p.networking.avgDataTransferGbPerMonth * p.networking.dataTransferPerGb;
  const storage = nodeCount * p.storage.ebsGbPerNode * p.storage.ebsPerGbMonth;
  const compute = controlPlane + workerNodes + nat + dataTransfer + storage;

  // --- Modern tech stack for add-on services ---
  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    // ElastiCache Valkey (serverless) for session state
    const a = ADDON_PRICING.valkey.serverless;
    const estimatedEcpus = Math.max(a.minEcpus, Math.ceil(peakConcurrent / 100));
    memory += estimatedEcpus * a.perEcpuHour * HOURS_PER_MONTH;
    memory += Math.max(a.minStorageGb, workload.monthlyActiveUsers * 0.001) * a.perGbHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    // OpenSearch Serverless for vector search
    const os = ADDON_PRICING.opensearchServerless;
    memory += (os.minIndexingOcus + os.minSearchOcus) * os.ocuPerHour * HOURS_PER_MONTH;
    memory += workload.monthlyActiveUsers * 0.05 * os.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    const toolCalls = monthlyToolCalls;
    gateway +=
      (toolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests;
    // Lambda for tool execution
    const lambdaDurationGbSec = toolCalls * (ADDON_PRICING.lambda.avgDurationMs / 1000) * (ADDON_PRICING.lambda.avgMemoryMb / 1024);
    gateway +=
      (toolCalls / 1_000_000) * ADDON_PRICING.lambda.perMillionRequests +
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
    // OPA/Cedar self-hosted + Secrets Manager
    const sm = ADDON_PRICING.secretsManager;
    security += sm.avgSecrets * sm.perSecretPerMonth;
    security += 50; // OPA infra flat estimate
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    // Dedicated node for sandboxed execution
    codeInterpreter += 1 * p.workerNode.perHour * HOURS_PER_MONTH;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    evaluations += evalCount * 0.005; // LLM API cost per evaluation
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

    // Convert salary from 만원(KRW) to USD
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

  return { provider: "eks", totalMonthlyCost, breakdown };
}
