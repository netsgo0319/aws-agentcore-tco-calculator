import { describe, it, expect } from "vitest";
import { getHiddenCostInsights } from "@/lib/calculator/hidden-costs";
import type { FeatureFlags, LaborParams } from "@/lib/calculator/types";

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

describe("getHiddenCostInsights", () => {
  it("returns an array of insight objects", () => {
    const insights = getHiddenCostInsights(allFeaturesOn, laborOn);
    expect(Array.isArray(insights)).toBe(true);
    expect(insights.length).toBeGreaterThan(0);
  });

  it("each insight has feature, monthlyCost, descriptionKo, descriptionEn", () => {
    const insights = getHiddenCostInsights(allFeaturesOn, laborOn);
    for (const insight of insights) {
      expect(insight).toHaveProperty("feature");
      expect(insight).toHaveProperty("monthlyCost");
      expect(insight).toHaveProperty("descriptionKo");
      expect(insight).toHaveProperty("descriptionEn");
      expect(insight.monthlyCost).toBeGreaterThan(0);
    }
  });

  it("only returns insights for enabled features", () => {
    const minimal: FeatureFlags = {
      sessionManagement: true,
      shortTermMemory: false,
      longTermMemory: false,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    };
    const insights = getHiddenCostInsights(minimal, laborOn);
    const features = insights.map((i) => i.feature);
    expect(features).toContain("sessionManagement");
    expect(features).not.toContain("longTermMemory");
  });

  it("returns empty array when labor is off", () => {
    const laborOff: LaborParams = {
      includeLabor: false,
      engineerMonthlySalary: 10000,
      amortizationMonths: 12,
    };
    const insights = getHiddenCostInsights(allFeaturesOn, laborOff);
    expect(insights.length).toBe(0);
  });
});
