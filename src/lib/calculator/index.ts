import type { SimulationParams, SimulationResult, ScalingPoint } from "./types";
import { calculateAgentCoreCost } from "./agentcore";
import { calculateEksCost } from "./eks";
import { calculateEcsCost } from "./ecs";
import { calculateEc2Cost } from "./ec2";

export function calculateAll(params: SimulationParams): SimulationResult {
  const { workload, features, labor } = params;
  return {
    agentcore: calculateAgentCoreCost(workload, features),
    eks: calculateEksCost(workload, features, labor),
    ecs: calculateEcsCost(workload, features, labor),
    ec2: calculateEc2Cost(workload, features, labor),
  };
}

export function calculateScalingCurve(
  params: SimulationParams,
  maxUsers: number = 50000,
  points: number = 40
): ScalingPoint[] {
  const step = Math.max(1, Math.floor(maxUsers / points));
  const curve: ScalingPoint[] = [];

  // Start from a small number to show base/fixed costs
  for (let users = Math.max(1, Math.floor(step / 4)); users <= maxUsers; users += step) {
    const p = {
      ...params,
      workload: { ...params.workload, monthlyActiveUsers: users },
    };
    const result = calculateAll(p);
    curve.push({
      users,
      agentcore: result.agentcore.totalMonthlyCost,
      eks: result.eks.totalMonthlyCost,
      ecs: result.ecs.totalMonthlyCost,
      ec2: result.ec2.totalMonthlyCost,
    });
  }

  return curve;
}

export type { SimulationParams, SimulationResult, ScalingPoint } from "./types";
export type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
