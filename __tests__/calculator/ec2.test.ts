import { describe, it, expect } from "vitest";
import { calculateEc2Cost } from "@/lib/calculator/ec2";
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

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

const laborOff: LaborParams = {
  includeLabor: false,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("calculateEc2Cost", () => {
  it("returns provider 'ec2'", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("ec2");
  });

  it("includes load balancer cost in compute", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("EC2 has highest labor ops cost (most management overhead)", async () => {
    const ec2 = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOn);
    const { calculateEksCost } = await import("@/lib/calculator/eks");
    const eks = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    expect(ec2.breakdown.laborOperations).toBeGreaterThanOrEqual(
      eks.breakdown.laborOperations
    );
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });
});
