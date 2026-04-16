"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import type { SimulationResult } from "@/lib/calculator";

interface CostSummaryCardsProps {
  result: SimulationResult;
}

function AnimatedNumber({ value }: { value: number }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="font-mono"
    >
      ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
    </motion.span>
  );
}

export function CostSummaryCards({ result }: CostSummaryCardsProps) {
  const t = useTranslations();
  const providers = [
    { key: "agentcore" as const, color: "bg-emerald-50 border-emerald-200" },
    { key: "eks" as const, color: "bg-white border-stone-200" },
    { key: "ecs" as const, color: "bg-white border-stone-200" },
    { key: "ec2" as const, color: "bg-white border-stone-200" },
  ];

  const agentCoreCost = result.agentcore.totalMonthlyCost;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {providers.map(({ key, color }) => {
        const cost = result[key].totalMonthlyCost;
        const diff = cost - agentCoreCost;
        const diffPercent =
          agentCoreCost > 0 ? ((diff / agentCoreCost) * 100).toFixed(0) : "0";
        const isBaseline = key === "agentcore";

        return (
          <div key={key} className={`p-4 rounded-xl border-2 ${color} transition-all`}>
            <p className="text-sm font-medium text-stone-500">
              {t(`providers.${key}`)}
            </p>
            <p className="text-2xl font-bold mt-1">
              <AnimatedNumber value={cost} />
              <span className="text-sm font-normal text-stone-400">
                {t("common.perMonth")}
              </span>
            </p>
            {!isBaseline && (
              <p className={`text-xs mt-1 ${diff > 0 ? "text-red-500" : "text-emerald-600"}`}>
                {diff > 0 ? "+" : ""}{diffPercent}% {t("dashboard.vsAgentCore")}
              </p>
            )}
            {isBaseline && (
              <p className="text-xs mt-1 text-emerald-600 font-medium">Managed Service</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
