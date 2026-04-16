"use client";

import { useTranslations } from "next-intl";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";
import type { ScalingPoint } from "@/lib/calculator";

interface ScalingCurveProps {
  data: ScalingPoint[];
}

const LINE_COLORS = {
  agentcore: "#059669",
  eks: "#0284c7",
  ecs: "#7c3aed",
  ec2: "#dc2626",
};

export function ScalingCurve({ data }: ScalingCurveProps) {
  const t = useTranslations();

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-4">{t("dashboard.scalingCurve")}</h3>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis dataKey="users" tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} fontSize={11}
            label={{ value: t("params.monthlyActiveUsers"), position: "insideBottom", offset: -5, fontSize: 11 }} />
          <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} fontSize={11} />
          <Tooltip
            formatter={(value, name) => [`$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, name as string]}
            labelFormatter={(label) => `${Number(label).toLocaleString()} users`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {(Object.entries(LINE_COLORS) as [keyof typeof LINE_COLORS, string][]).map(([key, color]) => (
            <Line key={key} type="monotone" dataKey={key} name={t(`providers.${key}`)} stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
