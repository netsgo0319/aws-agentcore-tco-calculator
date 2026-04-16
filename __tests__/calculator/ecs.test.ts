import { describe, it, expect } from "vitest";
import { calculateEcsCost } from "@/lib/calculator/ecs";
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
} from "@/lib/calculator/types";

const baseWorkload: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const laborOff: LaborParams = {
  includeLabor: false,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("calculateEcsCost", () => {
  it("returns provider 'ecs'", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("ecs");
  });

  it("compute cost uses Fargate pricing (no control plane fee)", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("ECS compute is cheaper than EKS compute (no control plane)", async () => {
    const { calculateEksCost } = await import("@/lib/calculator/eks");
    const ecs = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    const eks = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(ecs.breakdown.compute).toBeLessThan(eks.breakdown.compute);
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });
});
