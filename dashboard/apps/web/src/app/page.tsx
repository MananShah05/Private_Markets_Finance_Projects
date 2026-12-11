"use client";

import { TopBar } from "@/components/layout/TopBar";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton, ChartCardSkeleton } from "@/components/ui/Skeleton";
import { ChartCard } from "@/components/ui/ChartCard";
import { AllocationDonut } from "@/components/charts/AllocationDonut";
import { AttributionBar } from "@/components/charts/AttributionBar";
import {
  useCommonFilterParams,
  useOverview,
  useAttribution,
} from "@/lib/queries";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Wallet, TrendingUp, ShieldAlert, Layers, Sparkles, ArrowUpRight } from "lucide-react";
import { ErrorState } from "@/components/ui/EmptyState";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import type { AssetClassKey } from "@/lib/types";
import Link from "next/link";

export default function ExecutiveOverviewPage() {
  const filters = useCommonFilterParams(null);
  const { data: overview, isLoading, isError, error, refetch } = useOverview(filters);
  const { data: attribution, isLoading: attrLoading } = useAttribution(filters, "assetClass");

  const topPerformer = attribution?.reduce<typeof attribution[0] | null>(
    (best, r) => (best === null || r.contributionToReturn > best.contributionToReturn ? r : best),
    null,
  );
  const topRiskContrib = attribution?.reduce<typeof attribution[0] | null>(
    (best, r) => (best === null || r.contributionToRisk > best.contributionToRisk ? r : best),
    null,
  );

  return (
    <div className="flex flex-col">
      <TopBar title="MARSH Executive Overview" />

      <div className="p-6 space-y-6">
        {isError ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : (
          <>
            {/* ── KPI Row ───────────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {isLoading || !overview ? (
                <>
                  <KpiCardSkeleton />
                  <KpiCardSkeleton />
                  <KpiCardSkeleton />
                  <KpiCardSkeleton />
                </>
              ) : (
                <>
                  <KpiCard
                    label="Total AUM"
                    value={overview.totalMarketValue}
                    format={(v) => formatCurrency(v, { compact: true })}
                    icon={Wallet}
                    accentColor="#002D72"
                  />
                  <KpiCard
                    label="Return Contribution"
                    value={overview.blendedReturnPct}
                    format={(v) => formatPercent(v)}
                    icon={TrendingUp}
                    accentColor="#00A3E0"
                  />
                  <KpiCard
                    label="Risk Contribution"
                    value={overview.blendedRiskPct}
                    format={(v) => formatPercent(v)}
                    icon={ShieldAlert}
                    accentColor="#D97706"
                  />
                  <KpiCard
                    label="Active Holdings"
                    value={overview.assetCount}
                    format={(v) => v.toFixed(0)}
                    icon={Layers}
                    accentColor="#4F46E5"
                  />
                </>
              )}
            </div>

            {/* ── Executive Insights Strip ────────────────────────────────────── */}
            {!attrLoading && topPerformer && topRiskContrib && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-brand-cobalt/20 dark:border-marsh-sky/20 bg-gradient-to-r from-[#000F47]/[0.06] via-[#002D72]/[0.04] to-transparent dark:from-[#002D72]/30 dark:via-[#000F47]/20">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-brand-navy dark:text-brand-azure uppercase tracking-wider">
                    <Sparkles className="h-4 w-4 text-brand-azure animate-pulse" />
                    <span>Executive Highlights</span>
                  </div>
                  <div className="h-4 w-px bg-border dark:bg-border-dark hidden sm:block" />
                  <div className="flex flex-wrap gap-2 text-xs">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-panel-dark px-3 py-1 border border-border/80 dark:border-border-dark shadow-sm">
                      <span className="text-slate-500 dark:text-slate-400">Top Return Driver:</span>
                      <span
                        className="font-semibold"
                        style={{ color: ASSET_CLASS_META[topPerformer.group as AssetClassKey]?.color }}
                      >
                        {topPerformer.label}
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                        {formatPercent(topPerformer.contributionToReturn, 4)}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-panel-dark px-3 py-1 border border-border/80 dark:border-border-dark shadow-sm">
                      <span className="text-slate-500 dark:text-slate-400">Key Risk Factor:</span>
                      <span
                        className="font-semibold"
                        style={{ color: ASSET_CLASS_META[topRiskContrib.group as AssetClassKey]?.color }}
                      >
                        {topRiskContrib.label}
                      </span>
                      <span className="text-amber-600 dark:text-amber-400 font-semibold tabular-nums">
                        {topRiskContrib.contributionToRisk.toFixed(4)}%
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href="/explorer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-cobalt dark:text-brand-azure hover:underline"
                >
                  Explore Holdings <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* ── Main Overview Charts ────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                {isLoading || !overview ? (
                  <ChartCardSkeleton height={260} />
                ) : (
                  <ChartCard title="Capital Allocation" subtitle="Breakdown by asset class">
                    <AllocationDonut
                      data={overview.allocationByAssetClass}
                      totalMarketValue={overview.totalMarketValue}
                    />
                  </ChartCard>
                )}
              </div>
              <div className="lg:col-span-2">
                <ChartCard
                  title="Return Contribution Spectrum"
                  subtitle="Weighted yield contribution per asset class"
                  action={
                    <Link
                      href="/portfolio"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-cobalt dark:text-brand-azure hover:underline"
                    >
                      Portfolio Breakdown <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  }
                >
                  {attrLoading || !attribution ? (
                    <div className="h-56 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
                  ) : (
                    <AttributionBar data={attribution} metric="contributionToReturn" height={220} />
                  )}
                </ChartCard>
              </div>
            </div>

            {/* ── Executive Asset Class Summary Matrix ────────────────────────── */}
            <ChartCard title="Asset Class Performance & Risk Matrix" subtitle="Consolidated snapshot across mandate categories">
              <div className="overflow-x-auto scrollbar-thin rounded-xl border border-border/70 dark:border-border-dark/70">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50/90 dark:bg-slate-900/80">
                    <tr className="border-b border-border dark:border-border-dark text-slate-500 dark:text-slate-400 uppercase font-semibold text-[11px] tracking-wider">
                      <th className="text-left py-3 px-4">Asset Category</th>
                      <th className="text-right py-3 px-4">Market Value</th>
                      <th className="text-right py-3 px-4">Portfolio Weight</th>
                      <th className="text-right py-3 px-4">Return Contribution</th>
                      <th className="text-right py-3 px-4">Risk Contribution</th>
                      <th className="text-right py-3 px-4">Assets Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 dark:divide-border-dark/60 font-medium">
                    {attribution?.map((row) => {
                      const meta = ASSET_CLASS_META[row.group as AssetClassKey];
                      return (
                        <tr key={row.group} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors">
                          <td className="py-3 px-4 flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: meta?.color ?? "#002D72" }}
                            />
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{row.label}</span>
                          </td>
                          <td className="text-right py-3 px-4 tabular-nums text-slate-700 dark:text-slate-200">
                            {formatCurrency(row.marketValue, { compact: true })}
                          </td>
                          <td className="text-right py-3 px-4 tabular-nums text-slate-700 dark:text-slate-200">
                            {row.weightPct.toFixed(2)}%
                          </td>
                          <td className="text-right py-3 px-4 tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatPercent(row.contributionToReturn, 4)}
                          </td>
                          <td className="text-right py-3 px-4 tabular-nums text-amber-600 dark:text-amber-400">
                            {row.contributionToRisk.toFixed(4)}%
                          </td>
                          <td className="text-right py-3 px-4 tabular-nums text-slate-500 dark:text-slate-400">
                            {row.assetCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          </>
        )}
      </div>
    </div>
  );
}
