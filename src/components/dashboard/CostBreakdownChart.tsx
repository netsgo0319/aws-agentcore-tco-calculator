"use client";

import { useTranslations } from "next-intl";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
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

  const data = (["agentcore", "eks", "ecs", "ec2"] as const).map((key) => {
    const b = result[key].breakdown;
    return {
      name: key === "agentcore" ? "AgentCore" : key.toUpperCase(),
      [t("compute")]: Math.round(b.compute),
      [t("memory")]: Math.round(b.memory),
      [t("gateway")]: Math.round(b.gateway),
      [t("observability")]: Math.round(b.observability),
      [t("security")]: Math.round(b.security),
      [t("codeInterpreter")]: Math.round(b.codeInterpreter),
      [t("evaluations")]: Math.round(b.evaluations),
      [t("laborDev")]: Math.round(b.laborDevelopment),
      [t("laborOps")]: Math.round(b.laborOperations),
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
          <XAxis type="number" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} fontSize={11} />
          <YAxis type="category" dataKey="name" fontSize={12} width={80} />
          <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {categories.map(({ key, color }) => (
            <Bar key={key} dataKey={key} stackId="cost" fill={color} radius={0} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
