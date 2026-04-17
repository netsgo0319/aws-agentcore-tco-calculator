"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { HelpCircle } from "lucide-react";
import type { FeatureFlags } from "@/lib/calculator/types";
import { LABOR_ESTIMATES } from "@/lib/calculator/pricing";

const FEATURE_KEYS: (keyof FeatureFlags)[] = [
  "sessionManagement", "shortTermMemory", "longTermMemory", "gateway",
  "observability", "policyEngine", "codeInterpreter", "evaluations",
];

const FEATURE_TIPS: Record<keyof FeatureFlags, { ko: string; en: string }> = {
  sessionManagement: { ko: "사용자별 대화 세션 격리 및 상태 유지", en: "Per-user session isolation and state management" },
  shortTermMemory: { ko: "현재 대화 내 이전 턴 맥락 기억", en: "Remember context from previous turns" },
  longTermMemory: { ko: "세션 간 사용자 선호도/과거 대화 기억", en: "Persist preferences across sessions" },
  gateway: { ko: "외부 API, DB, 도구 호출 기능", en: "Call external APIs, databases, tools" },
  observability: { ko: "추적, 로깅, 모니터링", en: "Tracing, logging, monitoring" },
  policyEngine: { ko: "도구/데이터 접근 제어", en: "Tool and data access control" },
  codeInterpreter: { ko: "샌드박스 Python 코드 실행", en: "Sandboxed Python code execution" },
  evaluations: { ko: "에이전트 응답 품질 자동 평가", en: "Auto-evaluate agent response quality" },
};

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
  const locale = useLocale();
  const { workload, setWorkload, features, setFeatures, labor, setLabor } = useSimulationStore();
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null);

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

      <div className="space-y-2">
        {FEATURE_KEYS.map((key) => (
          <div key={key} className="flex items-center justify-between py-1">
            <div className="flex items-center gap-1 relative">
              <Label htmlFor={`panel-${key}`} className="text-xs text-stone-600">{t(`features.${key}`)}</Label>
              <button
                type="button"
                className="text-stone-300 hover:text-stone-500 transition-colors"
                onMouseEnter={() => setHoveredFeature(key)}
                onMouseLeave={() => setHoveredFeature(null)}
              >
                <HelpCircle className="w-3 h-3" />
              </button>
              {hoveredFeature === key && (
                <div className="absolute left-0 top-full mt-1 z-50 w-56 p-2 text-[10px] text-stone-600 bg-white rounded-lg border border-stone-200 shadow-lg leading-relaxed">
                  {locale === "ko" ? FEATURE_TIPS[key].ko : FEATURE_TIPS[key].en}
                </div>
              )}
            </div>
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
            <MiniSlider label={t("params.engineerSalary")} value={labor.engineerMonthlySalary} min={300} max={1500} step={50} onChange={(v) => setLabor({ engineerMonthlySalary: v })} format={(v) => `${v.toLocaleString()}만원`} />
            <MiniSlider label={t("params.amortizationMonths")} value={labor.amortizationMonths} min={6} max={36} step={1} onChange={(v) => setLabor({ amortizationMonths: v })} format={(v) => `${v}${locale === "ko" ? "개월" : "mo"}`} />
            {/* Dev effort breakdown for enabled features */}
            {(() => {
              const le = LABOR_ESTIMATES;
              const enabledDevMonths = FEATURE_KEYS
                .filter((k) => features[k] && k in le)
                .map((k) => ({
                  name: locale === "ko" ? FEATURE_TIPS[k].ko.split("(")[0].trim() : k.replace(/([A-Z])/g, " $1").trim(),
                  label: t(`features.${k}`),
                  months: (le[k as keyof typeof le] as { devMonths: number }).devMonths,
                }));
              const totalDevMonths = enabledDevMonths.reduce((s, f) => s + f.months, 0);
              const totalCost = totalDevMonths * labor.engineerMonthlySalary;
              const monthlyCost = Math.round(totalCost / labor.amortizationMonths);

              if (enabledDevMonths.length === 0) return null;

              return (
                <div className="mt-2 p-2.5 bg-stone-50 rounded-lg text-[10px] text-stone-500 leading-relaxed">
                  <p className="font-semibold text-stone-600 mb-1.5">
                    {locale === "ko" ? "기능별 예상 개발 기간 (업계 평균)" : "Est. Dev Effort per Feature (industry avg)"}
                  </p>
                  {enabledDevMonths.map((f) => (
                    <div key={f.label} className="flex justify-between">
                      <span>{f.label}</span>
                      <span className="font-mono">{f.months}{locale === "ko" ? "개월" : "mo"}</span>
                    </div>
                  ))}
                  <div className="border-t border-stone-200 mt-1.5 pt-1.5 flex justify-between font-semibold text-stone-600">
                    <span>{locale === "ko" ? "합계" : "Total"}</span>
                    <span className="font-mono">{totalDevMonths}{locale === "ko" ? "개월" : "mo"}</span>
                  </div>
                  <div className="mt-1.5 text-stone-600">
                    <p>{totalDevMonths}{locale === "ko" ? "개월" : "mo"} × {labor.engineerMonthlySalary.toLocaleString()}{locale === "ko" ? "만원" : "만원"} = <span className="font-semibold">{totalCost.toLocaleString()}{locale === "ko" ? "만원" : "만원"}</span></p>
                    <p className="font-semibold text-stone-700">
                      → {labor.amortizationMonths}{locale === "ko" ? "개월 운영 시 월" : "mo operation = "} <span className="text-stone-900">{monthlyCost.toLocaleString()}{locale === "ko" ? "만원/월" : "만원/mo"}</span>
                    </p>
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>
    </aside>
  );
}
