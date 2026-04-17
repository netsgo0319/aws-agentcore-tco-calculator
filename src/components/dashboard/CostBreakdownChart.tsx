"use client";

import { useTranslations, useLocale } from "next-intl";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { fmtCostAxis, fmtCostTooltip, toDisplayCurrency } from "@/lib/currency";
import type { SimulationResult } from "@/lib/calculator";

interface CostBreakdownChartProps {
  result: SimulationResult;
}

const COLORS = {
  compute: "#57534e",
  memory: "#0284c7",
  gateway: "#7c3aed",
  observability: "#059669",
  security: "#dc2626",
  codeInterpreter: "#d97706",
  evaluations: "#db2777",
  laborDev: "#94a3b8",
  laborOps: "#cbd5e1",
};

export function CostBreakdownChart({ result }: CostBreakdownChartProps) {
  const t = useTranslations("dashboard");
  const locale = useLocale();

  const data = (["agentcore", "eks", "ecs", "ec2"] as const).map((key) => {
    const b = result[key].breakdown;
    return {
      name: key === "agentcore" ? "AgentCore" : key.toUpperCase(),
      [t("compute")]: Math.round(toDisplayCurrency(b.compute, locale)),
      [t("memory")]: Math.round(toDisplayCurrency(b.memory, locale)),
      [t("gateway")]: Math.round(toDisplayCurrency(b.gateway, locale)),
      [t("observability")]: Math.round(toDisplayCurrency(b.observability, locale)),
      [t("security")]: Math.round(toDisplayCurrency(b.security, locale)),
      [t("codeInterpreter")]: Math.round(toDisplayCurrency(b.codeInterpreter, locale)),
      [t("evaluations")]: Math.round(toDisplayCurrency(b.evaluations, locale)),
      [t("laborDev")]: Math.round(toDisplayCurrency(b.laborDevelopment, locale)),
      [t("laborOps")]: Math.round(toDisplayCurrency(b.laborOperations, locale)),
    };
  });

  const categories = [
    { key: t("compute"), color: COLORS.compute },
    { key: t("memory"), color: COLORS.memory },
    { key: t("gateway"), color: COLORS.gateway },
    { key: t("observability"), color: COLORS.observability },
    { key: t("security"), color: COLORS.security },
    { key: t("codeInterpreter"), color: COLORS.codeInterpreter },
    { key: t("evaluations"), color: COLORS.evaluations },
    { key: t("laborDev"), color: COLORS.laborDev },
    { key: t("laborOps"), color: COLORS.laborOps },
  ];

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-4">{t("costBreakdown")}</h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <XAxis type="number" tickFormatter={(v) => {
            // data is already in display currency (KRW or USD), format directly
            if (locale === "en") return v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${Math.round(v)}`;
            if (v >= 100000000) return `${(v / 100000000).toFixed(1)}억`;
            if (v >= 10000) return `${(v / 10000).toFixed(0)}만`;
            return `${Math.round(v).toLocaleString()}`;
          }} fontSize={11} />
          <YAxis type="category" dataKey="name" fontSize={12} width={80} />
          <Tooltip formatter={(value) => {
            const v = Number(value);
            if (locale === "en") return `$${v.toLocaleString()}`;
            return `₩${v.toLocaleString()}`;
          }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {categories.map(({ key, color }) => (
            <Bar key={key} dataKey={key} stackId="cost" fill={color} radius={0} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
