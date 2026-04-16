"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { FeatureFlags } from "@/lib/calculator/types";

const FEATURE_KEYS: (keyof FeatureFlags)[] = [
  "sessionManagement",
  "shortTermMemory",
  "longTermMemory",
  "gateway",
  "observability",
  "policyEngine",
  "codeInterpreter",
  "evaluations",
];

export function FeatureToggle() {
  const t = useTranslations("features");
  const { features, setFeatures } = useSimulationStore();

  return (
    <div className="space-y-4 max-w-lg">
      {FEATURE_KEYS.map((key) => (
        <div key={key} className="flex items-center justify-between py-2">
          <Label htmlFor={key} className="text-sm font-medium text-stone-700">
            {t(key)}
          </Label>
          <Switch
            id={key}
            checked={features[key]}
            onCheckedChange={(checked) => setFeatures({ [key]: checked })}
          />
        </div>
      ))}
    </div>
  );
}
