"use client";

import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton } from "@/components/ui/Skeleton";
import { AllocationDonut } from "@/components/charts/AllocationDonut";
import { TrendArea } from "@/components/charts/TrendArea";
import { RankedBar } from "@/components/charts/RankedBar";
import { useCommonFilterParams, useOverview, useRiskReturn, useTrend } from "@/lib/queries";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Wallet, TrendingUp, ShieldAlert, Layers } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useFilterStore } from "@/lib/filterStore";
import { useMemo } from "react";

export default function PortfolioIntelligencePage() {
  const { portfolioIds } = useFilterStore();
  const filters = useCommonFilterParams(null);
  const { data: overview, isLoading } = useOverview(filters);
  const { data: trend, isLoading: trendLoading } = useTrend(filters);
  const { data: riskReturn } = useRiskReturn(filters);

  const topContributors = useMemo(() => {
    if (!riskReturn) return [];
    return [...riskReturn]
      .sort((a, b) => b.marketValue - a.marketValue)
      .slice(0, 10)
      .map((r) => ({ label: r.assetName, value: r.marketValue }));
  }, [riskReturn]);

  if (portfolioIds.length === 0) {
    return (
      <div className="flex flex-col">
        <TopBar title="Portfolio Intelligence" />
        <EmptyState
          title="Select one or more portfolios"
          description="Use the portfolio filter in the top bar to see a focused breakdown."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <TopBar title="Portfolio Intelligence" />
      <div className="p-6 space-y-6">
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
              <KpiCard label="Market Value" value={overview.totalMarketValue} format={(v) => formatCurrency(v, { compact: true })} icon={Wallet} accentColor="#4F46E5" />
              <KpiCard label="Blended Return" value={overview.blendedReturnPct} format={(v) => formatPercent(v)} delta={overview.blendedReturnPct} icon={TrendingUp} accentColor="#0D9488" />
              <KpiCard label="Blended Risk" value={overview.blendedRiskPct} format={(v) => formatPercent(v)} icon={ShieldAlert} accentColor="#D97706" />
              <KpiCard label="Holdings" value={overview.assetCount} format={(v) => v.toFixed(0)} icon={Layers} accentColor="#7C3AED" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            {isLoading || !overview ? (
              <ChartCardSkeleton height={220} />
            ) : (
              <ChartCard title="Composition by Asset Class">
                <AllocationDonut data={overview.allocationByAssetClass} totalMarketValue={overview.totalMarketValue} />
              </ChartCard>
            )}
          </div>
          <div className="lg:col-span-2">
            {trendLoading || !trend ? (
              <ChartCardSkeleton />
            ) : (
              <ChartCard title="Value Trend">
                <TrendArea data={trend} metric="marketValue" color="#4F46E5" />
              </ChartCard>
            )}
          </div>
        </div>

        <ChartCard title="Top Holdings by Market Value">
          <RankedBar data={topContributors} color="#4F46E5" />
        </ChartCard>
      </div>
    </div>
  );
}
