"use client";

import { useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { TrendArea } from "@/components/charts/TrendArea";
import { useCommonFilterParams, useTrend } from "@/lib/queries";
import clsx from "clsx";

const METRICS = [
  { key: "marketValue" as const, label: "Market Value", color: "#4F46E5" },
  { key: "returnPct" as const, label: "Return", color: "#0D9488" },
  { key: "riskPct" as const, label: "Risk", color: "#D97706" },
];

export default function TrendPage() {
  const filters = useCommonFilterParams();
  const { data: trend, isLoading } = useTrend(filters);
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("marketValue");

  const activeMetric = METRICS.find((m) => m.key === metric)!;

  return (
    <div className="flex flex-col">
      <TopBar title="Trend & Performance" />
      <div className="p-6 space-y-6">
        <div className="inline-flex items-center gap-1 rounded-xl bg-gray-100 dark:bg-white/[0.05] p-1">
          {METRICS.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
              className={clsx(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                metric === m.key
                  ? "bg-white dark:bg-panel-dark shadow-sm text-gray-900 dark:text-gray-50"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        {isLoading || !trend ? (
          <ChartCardSkeleton height={400} />
        ) : (
          <ChartCard title={`${activeMetric.label} Over Time`} subtitle="Aggregated across current filters">
            <TrendArea data={trend} metric={metric} color={activeMetric.color} />
          </ChartCard>
        )}
      </div>
    </div>
  );
}
