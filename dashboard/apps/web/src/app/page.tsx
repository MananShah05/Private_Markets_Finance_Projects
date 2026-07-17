"use client";

import { TopBar } from "@/components/layout/TopBar";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton, ChartCardSkeleton } from "@/components/ui/Skeleton";
import { ChartCard } from "@/components/ui/ChartCard";
import { AllocationDonut } from "@/components/charts/AllocationDonut";
import { TrendArea } from "@/components/charts/TrendArea";
import { useCommonFilterParams, useOverview, useTrend } from "@/lib/queries";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Wallet, TrendingUp, ShieldAlert, Layers } from "lucide-react";
import { ErrorState } from "@/components/ui/EmptyState";

export default function OverviewPage() {
  const filters = useCommonFilterParams(null); // cross-asset-class snapshot
  const { data: overview, isLoading, isError, error, refetch } = useOverview(filters);
  const { data: trend, isLoading: trendLoading } = useTrend(filters);

  return (
    <div className="flex flex-col">
      <TopBar title="Overview" />

      <div className="p-6 space-y-6">
        {isError ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : (
          <>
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
                    accentColor="#4F46E5"
                  />
                  <KpiCard
                    label="Blended Return"
                    value={overview.blendedReturnPct}
                    format={(v) => formatPercent(v)}
                    delta={overview.blendedReturnPct}
                    icon={TrendingUp}
                    accentColor="#0D9488"
                  />
                  <KpiCard
                    label="Blended Risk"
                    value={overview.blendedRiskPct}
                    format={(v) => formatPercent(v)}
                    icon={ShieldAlert}
                    accentColor="#D97706"
                  />
                  <KpiCard
                    label="Active Assets"
                    value={overview.assetCount}
                    format={(v) => v.toFixed(0)}
                    icon={Layers}
                    accentColor="#7C3AED"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1">
                {isLoading || !overview ? (
                  <ChartCardSkeleton height={220} />
                ) : (
                  <ChartCard title="Allocation by Asset Class" subtitle="Latest available date">
                    <AllocationDonut data={overview.allocationByAssetClass} totalMarketValue={overview.totalMarketValue} />
                  </ChartCard>
                )}
              </div>
              <div className="lg:col-span-2">
                {trendLoading || !trend ? (
                  <ChartCardSkeleton />
                ) : (
                  <ChartCard title="Portfolio Value Trend" subtitle="Total market value over time">
                    <TrendArea data={trend} metric="marketValue" color="#4F46E5" />
                  </ChartCard>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
