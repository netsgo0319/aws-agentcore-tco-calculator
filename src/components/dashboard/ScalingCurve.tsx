"use client";

import { useTranslations } from "next-intl";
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

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-1">{t("dashboard.scalingCurve")}</h3>
      {currentUsers !== undefined && (
        <p className="text-xs text-stone-400 mb-3">
          {t("params.monthlyActiveUsers")}: <span className="font-mono font-semibold text-stone-600">{currentUsers.toLocaleString()}</span>
        </p>
      )}
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis
            dataKey="users"
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
            fontSize={11}
          />
          <YAxis
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            fontSize={11}
          />
          <Tooltip
            formatter={(value, name) => [
              `$${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
              name as string,
            ]}
            labelFormatter={(label) => `${Number(label).toLocaleString()} users`}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />

          {/* Current user position indicator */}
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
