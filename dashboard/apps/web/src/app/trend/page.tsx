"use client";

import { useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { StackedTrendArea } from "@/components/charts/StackedTrendArea";
import { TrendArea } from "@/components/charts/TrendArea";
import { useCommonFilterParams, useTrend } from "@/lib/queries";
import { formatCurrency, formatDate, formatPercent } from "@/lib/format";
import { LineChart, Layers, Calendar, ArrowUpRight } from "lucide-react";
import clsx from "clsx";

const METRICS = [
  { key: "marketValue" as const, label: "Asset Valuation ($)", color: "#002D72" },
  { key: "returnPct" as const, label: "Return Contribution (%)", color: "#00A3E0" },
  { key: "riskPct" as const, label: "Risk Contribution (%)", color: "#D97706" },
];

export default function TrendPage() {
  const filters = useCommonFilterParams();
  const { data: trendGrouped, isLoading: groupedLoading } = useTrend(filters, true);
  const { data: trendTotal, isLoading: totalLoading } = useTrend(filters, false);
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("marketValue");
  const [chartMode, setChartMode] = useState<"stacked" | "aggregate">("stacked");

  const activeMetric = METRICS.find((m) => m.key === metric)!;
  const chartLoading = chartMode === "stacked" ? groupedLoading : totalLoading;

  return (
    <div className="flex flex-col">
      <TopBar title="MARSH Trend & Growth Dynamics" />

      <div className="p-6 space-y-6">
        {/* ── Control Bar: Metric Switcher & Chart View Toggle ────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-panel dark:bg-panel-dark border border-border/80 dark:border-border-dark/80 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-cobalt/10 text-brand-cobalt dark:text-brand-azure">
              <LineChart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-semibold text-slate-900 dark:text-white">Historical Performance Dynamics</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track market value and reported return and risk contributions by reporting date.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Metric selector */}
            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 p-1 border border-border dark:border-border-dark">
              {METRICS.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMetric(m.key)}
                  className={clsx(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                    metric === m.key
                      ? "bg-white dark:bg-panel-dark text-brand-navy dark:text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* View mode toggle */}
            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 p-1 border border-border dark:border-border-dark">
              <button
                onClick={() => setChartMode("stacked")}
                className={clsx(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  chartMode === "stacked"
                    ? "bg-brand-cobalt text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200",
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                Asset Class Mix
              </button>
              <button
                onClick={() => setChartMode("aggregate")}
                className={clsx(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                  chartMode === "aggregate"
                    ? "bg-brand-cobalt text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200",
                )}
              >
                <LineChart className="h-3.5 w-3.5" />
                Total Portfolio
              </button>
            </div>
          </div>
        </div>

        {/* ── Main Time-Series Growth Chart ──────────────────────────────── */}
        {chartLoading ? (
          <ChartCardSkeleton height={380} />
        ) : (
          <ChartCard
            title={`${activeMetric.label} Dynamics Over Time`}
            subtitle={
              chartMode === "stacked"
                ? "Breakdown by asset class at each reporting date"
                : "Portfolio total at each reporting date"
            }
          >
            {chartMode === "stacked" ? (
              <StackedTrendArea data={trendGrouped ?? []} metric={metric} height={340} />
            ) : (
              <TrendArea data={trendTotal ?? []} metric={metric} color={activeMetric.color} />
            )}
          </ChartCard>
        )}

        {/* ── Historical Valuation & Return Log Table ───────────────────── */}
        <ChartCard
          title="Historical Snapshot Log"
          subtitle="Date-by-date valuation and return progression"
          action={
            <div className="flex items-center gap-1 text-xs text-slate-400 font-medium">
              <Calendar className="h-3.5 w-3.5" />
              {trendTotal?.length ?? 0} reporting cycles
            </div>
          }
        >
          <div className="overflow-x-auto scrollbar-thin max-h-80 rounded-xl border border-border/70 dark:border-border-dark/70">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-border dark:border-border-dark text-slate-500 dark:text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="text-left py-2.5 px-4">Analysis Date</th>
                  <th className="text-right py-2.5 px-4">Market Value ($)</th>
                  <th className="text-right py-2.5 px-4">Return Contribution (%)</th>
                  <th className="text-right py-2.5 px-4">Risk Contribution (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 dark:divide-border-dark/60 font-medium">
                {trendTotal &&
                  [...trendTotal].reverse().map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 px-4 tabular-nums text-slate-800 dark:text-slate-200">
                        {formatDate(row.date)}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(row.marketValue, { compact: true })}
                      </td>
                      <td
                        className={clsx(
                          "text-right py-2.5 px-4 tabular-nums font-semibold",
                          row.returnPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
                        )}
                      >
                        {formatPercent(row.returnPct)}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums text-amber-600 dark:text-amber-400">
                        {row.riskPct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
