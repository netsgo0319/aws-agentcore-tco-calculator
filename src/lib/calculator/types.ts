export type AgentCoreFeature =
  | "sessionManagement"
  | "shortTermMemory"
  | "longTermMemory"
  | "gateway"
  | "observability"
  | "policyEngine"
  | "codeInterpreter"
  | "evaluations";

export interface WorkloadParams {
  monthlyActiveUsers: number;
  sessionsPerUserPerDay: number;
  turnsPerSession: number;
  sessionDurationMinutes: number;
  toolCallRatePerTurn: number;
}

export interface FeatureFlags {
  sessionManagement: boolean;
  shortTermMemory: boolean;
  longTermMemory: boolean;
  gateway: boolean;
  observability: boolean;
  policyEngine: boolean;
  codeInterpreter: boolean;
  evaluations: boolean;
}

export interface LaborParams {
  includeLabor: boolean;
  engineerMonthlySalary: number;
  amortizationMonths: number;
}

export interface SimulationParams {
  workload: WorkloadParams;
  features: FeatureFlags;
  labor: LaborParams;
}

export interface CostBreakdown {
  compute: number;
  memory: number;
  gateway: number;
  observability: number;
  security: number;
  codeInterpreter: number;
  evaluations: number;
  laborDevelopment: number;
  laborOperations: number;
}

export interface ProviderCost {
  provider: "agentcore" | "eks" | "ecs" | "ec2";
  totalMonthlyCost: number;
  breakdown: CostBreakdown;
}

export interface SimulationResult {
  agentcore: ProviderCost;
  eks: ProviderCost;
  ecs: ProviderCost;
  ec2: ProviderCost;
}

export interface ScalingPoint {
  users: number;
  agentcore: number;
  eks: number;
  ecs: number;
  ec2: number;
}
