import { describe, it, expect } from "vitest";
import { calculateAgentCoreCost } from "@/lib/calculator/agentcore";
import type { WorkloadParams, FeatureFlags } from "@/lib/calculator/types";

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

const minimalFeatures: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: false,
  longTermMemory: false,
  gateway: false,
  observability: false,
  policyEngine: false,
  codeInterpreter: false,
  evaluations: false,
};

describe("calculateAgentCoreCost", () => {
  it("returns a ProviderCost with provider 'agentcore'", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    expect(result.provider).toBe("agentcore");
  });

  it("always includes compute cost for runtime", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("includes short-term memory cost when feature is on", () => {
    const result = calculateAgentCoreCost(baseWorkload, {
      ...minimalFeatures,
      shortTermMemory: true,
    });
    expect(result.breakdown.memory).toBeGreaterThan(0);
  });

  it("has zero memory cost when both memory features are off", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.memory).toBe(0);
  });

  it("has zero gateway cost when gateway is off", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.gateway).toBe(0);
  });

  it("totalMonthlyCost equals sum of all breakdown items", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    const sumOfBreakdown =
      result.breakdown.compute +
      result.breakdown.memory +
      result.breakdown.gateway +
      result.breakdown.observability +
      result.breakdown.security +
      result.breakdown.codeInterpreter +
      result.breakdown.evaluations +
      result.breakdown.laborDevelopment +
      result.breakdown.laborOperations;
    expect(result.totalMonthlyCost).toBeCloseTo(sumOfBreakdown, 2);
  });

  it("never includes labor costs (AgentCore is managed)", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    expect(result.breakdown.laborDevelopment).toBe(0);
    expect(result.breakdown.laborOperations).toBe(0);
  });

  it("scales with user count", () => {
    const small = calculateAgentCoreCost(
      { ...baseWorkload, monthlyActiveUsers: 100 },
      allFeaturesOn
    );
    const large = calculateAgentCoreCost(
      { ...baseWorkload, monthlyActiveUsers: 10000 },
      allFeaturesOn
    );
    expect(large.totalMonthlyCost).toBeGreaterThan(small.totalMonthlyCost);
  });
});
