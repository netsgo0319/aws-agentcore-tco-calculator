"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (v: number) => string;
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toLocaleString(),
}: SliderFieldProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium text-stone-700">{label}</Label>
        <span className="text-sm font-mono font-semibold text-stone-900">
          {format(value)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(newValue) => {
          const v = Array.isArray(newValue) ? newValue[0] : newValue;
          if (v !== undefined) onChange(v);
        }}
        className="w-full"
      />
    </div>
  );
}

export function WorkloadConfig() {
  const t = useTranslations("params");
  const { workload, setWorkload } = useSimulationStore();

  return (
    <div className="space-y-6 max-w-lg">
      <SliderField
        label={t("monthlyActiveUsers")}
        value={workload.monthlyActiveUsers}
        min={10}
        max={100000}
        step={10}
        onChange={(v) => setWorkload({ monthlyActiveUsers: v })}
      />
      <SliderField
        label={t("sessionsPerDay")}
        value={workload.sessionsPerUserPerDay}
        min={1}
        max={20}
        step={1}
        onChange={(v) => setWorkload({ sessionsPerUserPerDay: v })}
      />
      <SliderField
        label={t("turnsPerSession")}
        value={workload.turnsPerSession}
        min={1}
        max={50}
        step={1}
        onChange={(v) => setWorkload({ turnsPerSession: v })}
      />
      <SliderField
        label={t("sessionDuration")}
        value={workload.sessionDurationMinutes}
        min={1}
        max={120}
        step={1}
        onChange={(v) => setWorkload({ sessionDurationMinutes: v })}
      />
      <SliderField
        label={t("toolCallRate")}
        value={workload.toolCallRatePerTurn}
        min={0}
        max={1}
        step={0.05}
        onChange={(v) => setWorkload({ toolCallRatePerTurn: v })}
        format={(v) => `${(v * 100).toFixed(0)}%`}
      />
    </div>
  );
}
