"use client";

import { useTranslations, useLocale } from "next-intl";
import { SCENARIO_PRESETS } from "@/lib/presets";
import { useSimulationStore } from "@/store/simulation";
import {
  Headphones, BookOpen, Code, GitBranch, Siren,
  BarChart3, Megaphone, ShieldCheck, Settings, Box,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  headphones: Headphones,
  "book-open": BookOpen,
  code: Code,
  "git-branch": GitBranch,
  siren: Siren,
  "bar-chart-3": BarChart3,
  megaphone: Megaphone,
  "shield-check": ShieldCheck,
};

export function ScenarioSelector() {
  const t = useTranslations();
  const locale = useLocale();
  const { scenarioId, setScenarioId, loadPreset } = useSimulationStore();

  function selectScenario(id: string) {
    const preset = SCENARIO_PRESETS.find((p) => p.id === id);
    if (preset) {
      setScenarioId(id);
      loadPreset(preset.workload, preset.features);
    }
  }

  function selectCustom() {
    setScenarioId("custom");
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {SCENARIO_PRESETS.map((preset) => {
        const IconComponent = ICON_MAP[preset.icon] || Box;

        return (
          <button
            key={preset.id}
            onClick={() => selectScenario(preset.id)}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              scenarioId === preset.id
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-200 bg-white hover:border-stone-400"
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <IconComponent className="w-5 h-5" />
              <span className="font-semibold">
                {locale === "ko" ? preset.nameKo : preset.nameEn}
              </span>
            </div>
            <p
              className={`text-sm ${
                scenarioId === preset.id ? "text-stone-300" : "text-stone-500"
              }`}
            >
              {locale === "ko" ? preset.descriptionKo : preset.descriptionEn}
            </p>
          </button>
        );
      })}
      <button
        onClick={selectCustom}
        className={`p-4 rounded-xl border-2 border-dashed text-left transition-all ${
          scenarioId === "custom"
            ? "border-stone-900 bg-stone-50"
            : "border-stone-300 hover:border-stone-400"
        }`}
      >
        <div className="flex items-center gap-3 mb-2">
          <Settings className="w-5 h-5" />
          <span className="font-semibold">{t("wizard.custom")}</span>
        </div>
        <p className="text-sm text-stone-500">{t("wizard.customDesc")}</p>
      </button>
    </div>
  );
}
