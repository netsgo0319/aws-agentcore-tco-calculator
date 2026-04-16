import type {
  WorkloadParams,
  FeatureFlags,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  AGENTCORE_PRICING,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
} from "./pricing";

function deriveMonthlyVolumes(w: WorkloadParams) {
  const monthlySessions =
    w.monthlyActiveUsers * w.sessionsPerUserPerDay * DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * w.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * w.toolCallRatePerTurn;
  const totalSessionHours =
    (monthlySessions * w.sessionDurationMinutes) / 60;
  return { monthlySessions, monthlyTurns, monthlyToolCalls, totalSessionHours };
}

export function calculateAgentCoreCost(
  workload: WorkloadParams,
  features: FeatureFlags
): ProviderCost {
  const { monthlySessions, monthlyTurns, monthlyToolCalls, totalSessionHours } =
    deriveMonthlyVolumes(workload);

  const p = AGENTCORE_PRICING;

  const compute =
    totalSessionHours * p.runtime.vcpuPerHour +
    totalSessionHours * 2 * p.runtime.gbPerHour;

  let memory = 0;
  if (features.shortTermMemory) {
    memory += monthlyTurns * p.shortTermMemory.perEvent;
  }
  if (features.longTermMemory) {
    const storedKb = workload.monthlyActiveUsers * p.longTermMemory.avgKbPerUser;
    memory += storedKb * p.longTermMemory.perMonthStored;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      monthlyToolCalls * p.gateway.perApiInvocation +
      monthlyToolCalls * 0.1 * p.gateway.perSearchCall +
      p.gateway.avgToolsPerAgent * p.gateway.perToolMonth;
  }

  const observability = 0;

  let security = 0;
  if (features.policyEngine) {
    security += monthlyTurns * p.policyEngine.perAuthRequest;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    const ciHours = totalSessionHours * 0.3;
    codeInterpreter +=
      ciHours * p.codeInterpreter.avgVcpu * p.codeInterpreter.vcpuPerHour +
      ciHours * p.codeInterpreter.avgGb * p.codeInterpreter.gbPerHour;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    const inputTokens = evalCount * p.evaluations.avgInputTokensPerEval;
    const outputTokens = evalCount * p.evaluations.avgOutputTokensPerEval;
    evaluations +=
      (inputTokens / 1_000_000) * p.evaluations.inputPerMillionTokens +
      (outputTokens / 1_000_000) * p.evaluations.outputPerMillionTokens;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment: 0,
    laborOperations: 0,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "agentcore", totalMonthlyCost, breakdown };
}
