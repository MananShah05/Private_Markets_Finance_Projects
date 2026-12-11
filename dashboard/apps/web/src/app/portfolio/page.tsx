"use client";

import { useState, useMemo } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton } from "@/components/ui/Skeleton";
import { RankedBar } from "@/components/charts/RankedBar";
import { AttributionBar } from "@/components/charts/AttributionBar";
import { useCommonFilterParams, useRiskReturn, useAttribution, useConcentration } from "@/lib/queries";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Layers, ShieldAlert, PieChart, ChevronDown, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useFilterStore } from "@/lib/filterStore";
import clsx from "clsx";

const GROUP_BY_OPTIONS = [
  { value: "assetClass", label: "Asset Class Breakdown" },
  { value: "region", label: "Regional Breakdown" },
  { value: "country", label: "Country Breakdown" },
];

export default function PortfolioIntelligencePage() {
  const { portfolioIds } = useFilterStore();
  const [attrGroupBy, setAttrGroupBy] = useState("region");

  const filters = useCommonFilterParams(null);
  const { data: riskReturn, isLoading: riskLoading } = useRiskReturn(filters);
  const { data: attribution, isLoading: attrLoading } = useAttribution(filters, attrGroupBy);
  const { data: concentration, isLoading: concLoading } = useConcentration(filters, attrGroupBy, 6);

  const topHoldings = useMemo(() => {
    if (!riskReturn) return [];
    return [...riskReturn]
      .sort((a, b) => b.marketValue - a.marketValue)
      .slice(0, 8)
      .map((r) => ({ label: r.assetName, value: r.marketValue }));
  }, [riskReturn]);

  const effectiveN = useMemo(() => {
    if (!concentration || concentration.topN.length === 0) return 0;
    const hhiFraction = concentration.hhi / 10000;
    return hhiFraction > 0 ? (1 / hhiFraction).toFixed(1) : "0";
  }, [concentration]);

  if (portfolioIds.length === 0) {
    return (
      <div className="flex flex-col">
        <TopBar title="Portfolio Intelligence" />
        <EmptyState
          title="Select one or more portfolios"
          description="Use the portfolio filter in the top navigation bar to analyze portfolio concentration, regional exposure, and diversification metrics."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <TopBar title="MARSH Portfolio Intelligence & Concentration" />

      <div className="p-6 space-y-6">
        {/* ── Diversification & Concentration Header Bar ────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-panel dark:bg-panel-dark border border-border/80 dark:border-border-dark/80 shadow-card">
          <div>
            <h2 className="font-serif text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-brand-cobalt dark:text-brand-azure" />
              Multi-Dimensional Exposure Analysis
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Analyze concentration risk, regional weights, and asset granularity across active portfolios.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Group By:</span>
            <div className="relative">
              <select
                value={attrGroupBy}
                onChange={(e) => setAttrGroupBy(e.target.value)}
                className="h-9 appearance-none rounded-xl border border-brand-cobalt/30 bg-slate-50 dark:bg-slate-900 pl-3 pr-8 text-xs font-semibold text-brand-navy dark:text-brand-azure focus:outline-none focus:ring-2 focus:ring-brand-cobalt/40"
              >
                {GROUP_BY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} className="bg-white dark:bg-slate-900">
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-brand-cobalt dark:text-brand-azure" />
            </div>
          </div>
        </div>

        {/* ── Portfolio Concentration KPIs ────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {concLoading || !concentration ? (
            <>
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </>
          ) : (
            <>
              <KpiCard
                label="Herfindahl Index (HHI)"
                value={concentration.hhi}
                format={(v) => v.toFixed(0)}
                icon={PieChart}
                accentColor={concentration.hhi > 2500 ? "#DC2626" : concentration.hhi > 1500 ? "#D97706" : "#002D72"}
              />
              <KpiCard
                label="Diversification Status"
                value={concentration.hhi}
                format={() => concentration.hhiLabel}
                icon={ShieldAlert}
                accentColor="#00A3E0"
              />
              <KpiCard
                label="Effective Asset Count (N_eff)"
                value={Number(effectiveN)}
                format={(v) => v.toFixed(1)}
                icon={Layers}
                accentColor="#4F46E5"
              />
            </>
          )}
        </div>

        {/* ── Exposure Attribution & Concentration Grid ───────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ChartCard
              title={`Return Contribution by ${attrGroupBy.replace(/([A-Z])/g, " $1")}`}
              subtitle="Performance breakdown by mandate dimension"
            >
              {attrLoading || !attribution ? (
                <div className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
              ) : (
                <AttributionBar data={attribution} metric="contributionToReturn" height={240} />
              )}
            </ChartCard>
          </div>

          <div className="lg:col-span-1">
            <ChartCard
              title="Top Exposure Weights"
              subtitle={concentration ? `Top ${concentration.topN.length} groups` : undefined}
            >
              {concLoading || !concentration ? (
                <div className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
              ) : (
                <div className="space-y-3 mt-2">
                  {concentration.topN.map((item) => (
                    <div key={item.group} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-800 dark:text-slate-200 truncate" title={item.label}>
                          {item.label}
                        </span>
                        <span className="tabular-nums text-slate-600 dark:text-slate-400">
                          {item.weightPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-cobalt to-brand-azure transition-all duration-500"
                          style={{ width: `${item.weightPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-border dark:border-border-dark flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">HHI Classification:</span>
                    <span
                      className={clsx(
                        "font-bold uppercase tracking-wider text-[11px]",
                        concentration.hhi > 2500
                          ? "text-red-500"
                          : concentration.hhi > 1500
                          ? "text-amber-500"
                          : "text-emerald-600 dark:text-emerald-400",
                      )}
                    >
                      {concentration.hhiLabel}
                    </span>
                  </div>
                </div>
              )}
            </ChartCard>
          </div>
        </div>

        {/* ── Top Assets Exposure Ranking ──────────────────────────────────── */}
        <ChartCard title="Top Individual Asset Exposures" subtitle="Largest portfolio positions by market value">
          {riskLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
          ) : (
            <RankedBar data={topHoldings} color="#002D72" height={240} />
          )}
        </ChartCard>
      </div>
    </div>
  );
}
