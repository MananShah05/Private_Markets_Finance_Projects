"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Layers, ShieldAlert, TrendingUp, Wallet } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { ChartCard } from "@/components/ui/ChartCard";
import { AllocationDonut } from "@/components/charts/AllocationDonut";
import { AttributionBar } from "@/components/charts/AttributionBar";
import { useCommonFilterParams, useOverview, useAttribution } from "@/lib/queries";
import { formatCurrency, formatDate, formatNumber, formatPercent } from "@/lib/format";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import type { AssetClassKey } from "@/lib/types";

const tableHeadings = ["Asset class", "Market value", "Portfolio weight", "Return contribution", "Risk contribution", "Holdings"];

export default function ExecutiveOverviewPage() {
  const filters = useCommonFilterParams(null);
  const overviewQuery = useOverview(filters);
  const attributionQuery = useAttribution(filters, "assetClass");
  const { data: overview } = overviewQuery;
  const { data: attribution } = attributionQuery;
  const refreshing = overviewQuery.isPlaceholderData || attributionQuery.isPlaceholderData;
  const topReturnDriver = attribution?.reduce<(typeof attribution)[number] | null>(
    (best, row) => !best || row.contributionToReturn > best.contributionToReturn ? row : best,
    null,
  );
  const topRiskDriver = attribution?.reduce<(typeof attribution)[number] | null>(
    (best, row) => !best || row.contributionToRisk > best.contributionToRisk ? row : best,
    null,
  );

  return (
    <>
      <TopBar title="Overview" onOverview />

      <main id="overview" className="workspace-content">
        <header className="overview-heading relative isolate flex flex-wrap items-end justify-between gap-5 overflow-hidden rounded-2xl bg-[#0c224e] px-5 py-6 text-white shadow-card sm:px-8 sm:py-7">
          <div>
            <h1 className="text-3xl font-semibold leading-tight text-white sm:text-[2.65rem]">Private Markets Overview</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">Portfolio value, allocation, and contributions to return and risk.</p>
            {overview?.asOfDate && (
              <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-sky-100">
                <CalendarDays className="h-4 w-4 text-sky-300" aria-hidden="true" />
                {overviewQuery.isPlaceholderData ? "Showing data as of" : "As of"} <time dateTime={overview.asOfDate}>{formatDate(overview.asOfDate)}</time>
              </p>
            )}
          </div>
          <Link href="/explorer" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-white px-3.5 text-xs font-bold text-[#102852] transition-colors hover:bg-sky-100 focus-visible:outline-sky-300">
            Explore holdings <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <div className="relative">
          <p role="status" className={refreshing ? "absolute -top-[1.05rem] right-0 text-[11px] font-medium text-slate-600 dark:text-slate-300" : "sr-only"}>
            {refreshing ? "Updating portfolio data…" : ""}
          </p>
          {overviewQuery.isError ? (
            <ErrorState message={overviewQuery.error.message} onRetry={() => void overviewQuery.refetch()} />
          ) : (
            <div className="space-y-5" aria-busy={overviewQuery.isPending || attributionQuery.isPending || refreshing}>
              <section aria-label="Key portfolio metrics" className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
                {overviewQuery.isPending || !overview ? (
                  Array.from({ length: 4 }, (_, index) => <KpiCardSkeleton key={index} />)
                ) : (
                  <>
                    <KpiCard label="Total AUM" value={overview.totalMarketValue} format={(value) => formatCurrency(value, { compact: true })} icon={Wallet} accentColor="#0072AB" />
                    <KpiCard label="Return contribution" value={overview.blendedReturnPct} format={formatPercent} icon={TrendingUp} accentColor="#047857" />
                    <KpiCard label="Risk contribution" value={overview.blendedRiskPct} format={formatPercent} icon={ShieldAlert} accentColor="#B45309" />
                    <KpiCard label="Active holdings" value={overview.assetCount} format={(value) => formatNumber(value, { decimals: 0 })} icon={Layers} accentColor="#5B4CC4" />
                  </>
                )}
              </section>

              <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
                <ChartCard title="Capital allocation" subtitle="Portfolio weight by asset class">
                  {!overview ? (
                    <Skeleton className="h-[15.5rem] w-full" />
                  ) : overview.allocationByAssetClass.length ? (
                    <AllocationDonut data={overview.allocationByAssetClass} totalMarketValue={overview.totalMarketValue} />
                  ) : (
                    <EmptyState title="No allocation data" description="No holdings match the selected filters." />
                  )}
                </ChartCard>

                <ChartCard
                  title="Return contribution"
                  subtitle="Weighted contribution from each asset class"
                  action={
                    <Link href="/portfolio" className="inline-flex shrink-0 items-center gap-1 rounded-md text-xs font-semibold text-brand-cobalt hover:underline dark:text-marsh-sky">
                      Portfolio breakdown <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  }
                >
                  {attributionQuery.isPending ? (
                    <Skeleton className="h-[15.5rem] w-full" />
                  ) : attributionQuery.isError ? (
                    <ErrorState message={attributionQuery.error.message} onRetry={() => void attributionQuery.refetch()} />
                  ) : attribution?.length ? (
                    <AttributionBar data={attribution} metric="contributionToReturn" height={248} />
                  ) : (
                    <EmptyState title="No return contribution data" description="No holdings match the selected filters." />
                  )}
                </ChartCard>
              </div>

              {attribution?.length ? (
                <ChartCard
                  title="Asset class performance and risk"
                  subtitle={topReturnDriver && topRiskDriver && (
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Top return driver <strong>{topReturnDriver.label}</strong> ({formatPercent(topReturnDriver.contributionToReturn, 4)})</span>
                      <span>Top risk contributor <strong>{topRiskDriver.label}</strong> ({topRiskDriver.contributionToRisk.toFixed(4)}%)</span>
                    </div>
                  )}
                >
                  <div tabIndex={0} role="region" aria-label="Asset class performance and risk table" className="overflow-x-auto rounded-lg border border-border scrollbar-thin dark:border-border-dark">
                    <table className="w-full min-w-[46rem] text-xs">
                      <thead className="bg-slate-50 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                        <tr>
                          {tableHeadings.map((heading, index) => (
                            <th key={heading} scope="col" className={index === 0 ? "px-4 py-3 text-left font-semibold" : "px-4 py-3 text-right font-semibold"}>
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border dark:divide-border-dark">
                        {attribution.map((row) => {
                          const meta = ASSET_CLASS_META[row.group as AssetClassKey];
                          return (
                            <tr key={row.group} className="text-right tabular-nums text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5">
                              <th scope="row" className="px-4 py-3 text-left font-semibold">
                                <span className="inline-flex items-center gap-2">
                                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: meta?.color ?? "#002D72" }} />
                                  {row.label}
                                </span>
                              </th>
                              <td className="px-4 py-3">{formatCurrency(row.marketValue, { compact: true })}</td>
                              <td className="px-4 py-3">{row.weightPct.toFixed(2)}%</td>
                              <td className="px-4 py-3 font-semibold">{formatPercent(row.contributionToReturn, 4)}</td>
                              <td className="px-4 py-3">{row.contributionToRisk.toFixed(4)}%</td>
                              <td className="px-4 py-3">{formatNumber(row.assetCount, { decimals: 0 })}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </ChartCard>
              ) : null}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
