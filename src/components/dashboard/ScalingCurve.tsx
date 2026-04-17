"use client";

import { useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { fmtCostAxis, fmtCostTooltip, toDisplayCurrency } from "@/lib/currency";
import type { ScalingPoint } from "@/lib/calculator";

interface ScalingCurveProps {
  data: ScalingPoint[];
  currentUsers?: number;
}

const LINE_COLORS = {
  agentcore: "#059669",
  eks: "#0284c7",
  ecs: "#7c3aed",
  ec2: "#dc2626",
};

export function ScalingCurve({ data, currentUsers }: ScalingCurveProps) {
  const t = useTranslations();
  const locale = useLocale();

  const displayData = useMemo(
    () =>
      data.map((d) => ({
        users: d.users,
        agentcore: toDisplayCurrency(d.agentcore, locale),
        eks: toDisplayCurrency(d.eks, locale),
        ecs: toDisplayCurrency(d.ecs, locale),
        ec2: toDisplayCurrency(d.ec2, locale),
      })),
    [data, locale]
  );

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-1">{t("dashboard.scalingCurve")}</h3>
      {currentUsers !== undefined && (
        <p className="text-xs text-stone-400 mb-3">
          {t("params.monthlyActiveUsers")}: <span className="font-mono font-semibold text-stone-600">{currentUsers.toLocaleString()}</span>
        </p>
      )}
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={displayData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis
            dataKey="users"
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
            fontSize={11}
          />
          <YAxis
            tickFormatter={(v) => {
              if (locale === "en") return v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${Math.round(v)}`;
              if (v >= 100000000) return `${(v / 100000000).toFixed(1)}억`;
              if (v >= 10000) return `${(v / 10000).toFixed(0)}만`;
              return `${Math.round(v).toLocaleString()}`;
            }}
            fontSize={11}
          />
          <Tooltip
            formatter={(value, name) => {
              const v = Number(value);
              const formatted = locale === "en" ? `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : `₩${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
              return [formatted, name as string];
            }}
            labelFormatter={(label) => `${Number(label).toLocaleString()} users`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />

          {currentUsers !== undefined && (
            <ReferenceLine
              x={currentUsers}
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="6 3"
              label={{
                value: `${currentUsers >= 1000 ? `${(currentUsers / 1000).toFixed(1)}k` : currentUsers}`,
                position: "top",
                fill: "#d97706",
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}

          {(
            Object.entries(LINE_COLORS) as [keyof typeof LINE_COLORS, string][]
          ).map(([key, color]) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={t(`providers.${key}`)}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
