"use client";

import { useTranslations, useLocale } from "next-intl";
import { AlertTriangle } from "lucide-react";
import type { HiddenCostInsight } from "@/lib/calculator/hidden-costs";

interface HiddenCostHighlightProps {
  insights: HiddenCostInsight[];
}

export function HiddenCostHighlight({ insights }: HiddenCostHighlightProps) {
  const t = useTranslations();
  const locale = useLocale();

  if (insights.length === 0) return null;

  const totalHidden = insights.reduce((sum, i) => sum + i.monthlyCost, 0);

  return (
    <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-amber-600" />
        <h3 className="text-sm font-semibold text-amber-900">{t("dashboard.hiddenCosts")}</h3>
        <span className="ml-auto text-sm font-mono font-semibold text-amber-700">
          +${totalHidden.toLocaleString(undefined, { maximumFractionDigits: 0 })}{t("common.perMonth")}
        </span>
      </div>
      <div className="space-y-3">
        {insights.map((insight) => (
          <div key={insight.feature} className="flex items-start gap-3 text-sm">
            <span className="font-mono text-amber-700 whitespace-nowrap">
              +${insight.monthlyCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <div>
              <span className="font-medium text-amber-900">{t(`features.${insight.feature}`)}</span>
              <p className="text-amber-700 text-xs mt-0.5">
                {locale === "ko" ? insight.descriptionKo : insight.descriptionEn}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
