import { describe, it, expect } from "vitest";
import { calculateEksCost } from "@/lib/calculator/eks";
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

describe("calculateEksCost", () => {
  it("returns provider 'eks'", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("eks");
  });

  it("always includes EKS control plane cost in compute", () => {
    const minFeatures: FeatureFlags = {
      sessionManagement: false,
      shortTermMemory: false,
      longTermMemory: false,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    };
    const result = calculateEksCost(baseWorkload, minFeatures, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("includes labor costs when includeLabor is true", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    expect(result.breakdown.laborDevelopment).toBeGreaterThan(0);
    expect(result.breakdown.laborOperations).toBeGreaterThan(0);
  });

  it("has zero labor costs when includeLabor is false", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.laborDevelopment).toBe(0);
    expect(result.breakdown.laborOperations).toBe(0);
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });

  it("costs more with labor than without", () => {
    const withLabor = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    const withoutLabor = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(withLabor.totalMonthlyCost).toBeGreaterThan(withoutLabor.totalMonthlyCost);
  });
});
