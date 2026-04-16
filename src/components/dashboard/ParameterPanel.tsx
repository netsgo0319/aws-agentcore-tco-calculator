"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { FeatureFlags } from "@/lib/calculator/types";

const FEATURE_KEYS: (keyof FeatureFlags)[] = [
  "sessionManagement", "shortTermMemory", "longTermMemory", "gateway",
  "observability", "policyEngine", "codeInterpreter", "evaluations",
];

interface MiniSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

function MiniSlider({ label, value, min, max, step, onChange, format = (v) => v.toLocaleString() }: MiniSliderProps) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-stone-500">{label}</span>
        <span className="font-mono font-semibold text-stone-800">{format(value)}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(val) => onChange(Array.isArray(val) ? val[0] : val)} />
    </div>
  );
}

export function ParameterPanel() {
  const t = useTranslations();
  const { workload, setWorkload, features, setFeatures, labor, setLabor } = useSimulationStore();

  return (
    <aside className="space-y-5 p-4 bg-white rounded-xl border border-stone-200 overflow-y-auto max-h-[calc(100vh-8rem)]">
      <h3 className="text-sm font-semibold text-stone-900">{t("wizard.step2Title")}</h3>

      <div className="space-y-4">
        <MiniSlider label={t("params.monthlyActiveUsers")} value={workload.monthlyActiveUsers} min={10} max={100000} step={10} onChange={(v) => setWorkload({ monthlyActiveUsers: v })} />
        <MiniSlider label={t("params.sessionsPerDay")} value={workload.sessionsPerUserPerDay} min={1} max={20} step={1} onChange={(v) => setWorkload({ sessionsPerUserPerDay: v })} />
        <MiniSlider label={t("params.turnsPerSession")} value={workload.turnsPerSession} min={1} max={50} step={1} onChange={(v) => setWorkload({ turnsPerSession: v })} />
        <MiniSlider label={t("params.sessionDuration")} value={workload.sessionDurationMinutes} min={1} max={120} step={1} onChange={(v) => setWorkload({ sessionDurationMinutes: v })} />
        <MiniSlider label={t("params.toolCallRate")} value={workload.toolCallRatePerTurn} min={0} max={1} step={0.05} onChange={(v) => setWorkload({ toolCallRatePerTurn: v })} format={(v) => `${(v * 100).toFixed(0)}%`} />
      </div>

      <Separator />

      <h3 className="text-sm font-semibold text-stone-900">{t("wizard.step3Title")}</h3>

      <div className="space-y-3">
        {FEATURE_KEYS.map((key) => (
          <div key={key} className="flex items-center justify-between">
            <Label htmlFor={`panel-${key}`} className="text-xs text-stone-600">{t(`features.${key}`)}</Label>
            <Switch id={`panel-${key}`} checked={features[key]} onCheckedChange={(checked: boolean) => setFeatures({ [key]: checked })} />
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="labor-toggle" className="text-xs font-semibold text-stone-900">{t("params.includeLabor")}</Label>
          <Switch id="labor-toggle" checked={labor.includeLabor} onCheckedChange={(checked: boolean) => setLabor({ includeLabor: checked })} />
        </div>
        {labor.includeLabor && (
          <>
            <MiniSlider label={t("params.engineerSalary")} value={labor.engineerMonthlySalary} min={3000} max={30000} step={500} onChange={(v) => setLabor({ engineerMonthlySalary: v })} format={(v) => `$${v.toLocaleString()}`} />
            <MiniSlider label={t("params.amortizationMonths")} value={labor.amortizationMonths} min={6} max={36} step={1} onChange={(v) => setLabor({ amortizationMonths: v })} format={(v) => `${v}mo`} />
          </>
        )}
      </div>
    </aside>
  );
}
