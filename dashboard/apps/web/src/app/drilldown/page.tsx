"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { TrendArea } from "@/components/charts/TrendArea";
import { useAssetHistory } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { Compass } from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Wallet, TrendingUp, ShieldAlert } from "lucide-react";

function DrilldownContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const assetId = searchParams.get("assetId");

  const { data, isLoading } = useAssetHistory(assetId);

  if (!assetId) {
    return (
      <div className="p-6">
        <EmptyState
          title="No asset selected"
          description="Pick an asset from the Asset Class Explorer to see its drilldown here."
          action={
            <button
              onClick={() => router.push("/explorer")}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
            >
              <Compass className="h-4 w-4" />
              Go to Asset Class Explorer
            </button>
          }
        />
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-4">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>
    );
  }

  const meta = ASSET_CLASS_META[data.asset.assetClass];
  const latest = data.history[data.history.length - 1];

  const trendData = data.history.map((h) => ({
    date: h.analysisDate,
    marketValue: h.marketValue,
    returnPct: h.returnPct,
    riskPct: h.riskPct,
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
        <span>{meta.label}</span>
        {data.dimension &&
          Object.entries(data.dimension)
            .filter(([k]) => k !== "assetId")
            .map(([k, v]) => (
              <span
                key={k}
                className="rounded-full px-2.5 py-1 font-medium"
                style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
              >
                {v}
              </span>
            ))}
      </div>

      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50">{data.asset.assetName}</h2>

      {latest && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard label="Market Value" value={latest.marketValue} format={(v) => formatCurrency(v, { compact: true })} icon={Wallet} accentColor={meta.color} />
          <KpiCard label="Return" value={latest.returnPct} format={(v) => formatPercent(v)} delta={latest.returnPct} icon={TrendingUp} accentColor="#0D9488" />
          <KpiCard label="Risk" value={latest.riskPct} format={(v) => formatPercent(v)} icon={ShieldAlert} accentColor="#D97706" />
        </div>
      )}

      <ChartCard title="Market Value History" subtitle={`${data.history.length} data points`}>
        <TrendArea data={trendData} metric="marketValue" color={meta.color} />
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Return Trend">
          <TrendArea data={trendData} metric="returnPct" color="#0D9488" />
        </ChartCard>
        <ChartCard title="Risk Trend">
          <TrendArea data={trendData} metric="riskPct" color="#D97706" />
        </ChartCard>
      </div>

      <ChartCard title="History Detail">
        <div className="overflow-auto scrollbar-thin max-h-80 rounded-xl border border-border dark:border-border-dark">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 dark:bg-white/[0.03]">
              <tr>
                {["Date", "Portfolio", "Market Value", "Return", "Risk", "Version"].map((h) => (
                  <th key={h} className="px-4 py-2 text-left text-xs font-semibold uppercase text-gray-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...data.history].reverse().map((h, i) => (
                <tr key={i} className="border-t border-border dark:border-border-dark">
                  <td className="px-4 py-2">{formatDate(h.analysisDate)}</td>
                  <td className="px-4 py-2">{h.portfolio}</td>
                  <td className="px-4 py-2">{formatCurrency(h.marketValue, { compact: true })}</td>
                  <td className="px-4 py-2">{formatPercent(h.returnPct)}</td>
                  <td className="px-4 py-2">{h.riskPct.toFixed(2)}%</td>
                  <td className="px-4 py-2">{h.version}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

export default function DrilldownPage() {
  return (
    <div className="flex flex-col">
      <TopBar title="Drilldown Analyzer" />
      <Suspense fallback={<div className="p-6"><ChartCardSkeleton /></div>}>
        <DrilldownContent />
      </Suspense>
    </div>
  );
}
