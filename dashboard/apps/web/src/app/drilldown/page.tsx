"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { TrendArea } from "@/components/charts/TrendArea";
import { useAssetHistory, useAssetRevisions } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency, formatPercent, formatDate } from "@/lib/format";
import { Compass, Wallet, TrendingUp, ShieldAlert, CheckCircle2 } from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import clsx from "clsx";

type TabKey = "overview" | "history" | "revisions";

function DrilldownContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const assetId = searchParams.get("assetId");
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const { data, isLoading } = useAssetHistory(assetId);
  const { data: revisions } = useAssetRevisions(assetId);

  if (!assetId) {
    return (
      <div className="p-6">
        <EmptyState
          title="No asset selected"
          description="Pick an asset from the Asset Class Explorer or Risk-Return Matrix to view its full tear-sheet and revision history."
          action={
            <button
              onClick={() => router.push("/explorer")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#000F47] hover:bg-[#002D72] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#60B4FF]" />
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

  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Tear-Sheet Overview" },
    { key: "history", label: `History Logs (${data.history.length})` },
    { key: "revisions", label: `Audit Versions (${revisions?.length ?? "…"})` },
  ];

  return (
    <div className="workspace-content">
      {/* ── Asset Header Tear-Sheet ────────────────────────────────────────── */}
      <div className="p-5 rounded-2xl bg-panel dark:bg-panel-dark border border-border/80 dark:border-border-dark/80 shadow-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-3 py-1 font-bold text-xs"
              style={{ backgroundColor: `${meta?.color}18`, color: meta?.color }}
            >
              {meta?.label}
            </span>
            <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">Source ID: {data.asset.sourceId}</span>
          </div>

          <button
            onClick={() => router.push("/explorer")}
            className="text-xs font-bold text-[#002D72] dark:text-[#60B4FF] hover:underline flex items-center gap-1 cursor-pointer"
          >
            &larr; Back to Explorer
          </button>
        </div>

        <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {data.asset.assetName}
        </h2>

        {data.dimension && (
          <div className="flex flex-wrap gap-2 pt-1">
            {Object.entries(data.dimension)
              .filter(([k]) => k !== "assetId")
              .map(([k, v]) => (
                <div
                  key={k}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs border border-border dark:border-border-dark bg-slate-50 dark:bg-slate-900/60"
                >
                  <span className="text-slate-400 capitalize">{k.replace(/([A-Z])/g, " $1")}:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{v}</span>
                </div>
              ))}
          </div>
        )}

        {data.history.length === 1 && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            One reporting snapshot is available for this asset. The charts show its current position; upload a later workbook for a full time-series trend.
          </p>
        )}
      </div>

      {/* ── Core Asset KPIs ────────────────────────────────────────────────── */}
      {latest && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard
            label="Current Valuation"
            value={latest.marketValue}
            format={(v) => formatCurrency(v, { compact: true })}
            icon={Wallet}
            accentColor={meta?.color ?? "#002D72"}
          />
          <KpiCard
            label="Periodic Return"
            value={latest.returnPct}
            format={(v) => formatPercent(v)}
            delta={latest.returnPct}
            icon={TrendingUp}
            accentColor="#00A3E0"
          />
          <KpiCard
            label="Risk / Volatility"
            value={latest.riskPct}
            format={(v) => formatPercent(v)}
            icon={ShieldAlert}
            accentColor="#D97706"
          />
        </div>
      )}

      {/* ── Tabs Header ───────────────────────────────────────────────────── */}
      <div className="border-b border-border dark:border-border-dark">
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={clsx(
                "px-4 py-2.5 text-xs font-bold tracking-wide uppercase border-b-2 transition-all cursor-pointer",
                activeTab === tab.key
                  ? "border-[#000F47] text-[#000F47] dark:border-[#60B4FF] dark:text-[#60B4FF]"
                  : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab Content: Tear-Sheet Overview ──────────────────────────────── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <ChartCard title="Valuation Trajectory" subtitle="Historical market value progression">
            <TrendArea data={trendData} metric="marketValue" color={meta?.color ?? "#002D72"} />
          </ChartCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Return History">
              <TrendArea data={trendData} metric="returnPct" color="#00A3E0" />
            </ChartCard>
            <ChartCard title="Risk Volatility Profile">
              <TrendArea data={trendData} metric="riskPct" color="#D97706" />
            </ChartCard>
          </div>
        </div>
      )}

      {/* ── Tab Content: History Table ────────────────────────────────────── */}
      {activeTab === "history" && (
        <ChartCard title="Historical Valuation Snapshots">
          <div className="overflow-x-auto scrollbar-thin max-h-96 rounded-xl border border-border/70 dark:border-border-dark/70">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-border dark:border-border-dark text-slate-500 dark:text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="text-left py-2.5 px-4">Analysis Date</th>
                  <th className="text-left py-2.5 px-4">Portfolio</th>
                  <th className="text-right py-2.5 px-4">Market Value ($)</th>
                  <th className="text-right py-2.5 px-4">Return (%)</th>
                  <th className="text-right py-2.5 px-4">Risk (%)</th>
                  <th className="text-right py-2.5 px-4">Portfolio Weight</th>
                  <th className="text-right py-2.5 px-4">Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 dark:divide-border-dark/60 font-medium">
                {[...data.history].reverse().map((h, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-2.5 px-4 tabular-nums text-slate-800 dark:text-slate-200">
                      {formatDate(h.analysisDate)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">{h.portfolio}</td>
                    <td className="text-right py-2.5 px-4 tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(h.marketValue, { compact: true })}
                    </td>
                    <td
                      className={clsx(
                        "text-right py-2.5 px-4 tabular-nums font-semibold",
                        h.returnPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
                      )}
                    >
                      {formatPercent(h.returnPct)}
                    </td>
                    <td className="text-right py-2.5 px-4 tabular-nums text-amber-600 dark:text-amber-400">
                      {h.riskPct.toFixed(2)}%
                    </td>
                    <td className="text-right py-2.5 px-4 tabular-nums text-slate-500">
                      {h.portfolioWeightPct.toFixed(2)}%
                    </td>
                    <td className="text-right py-2.5 px-4 tabular-nums text-slate-400">v{h.version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}

      {/* ── Tab Content: Audit Revisions ──────────────────────────────────── */}
      {activeTab === "revisions" && (
        <ChartCard title="Pipeline Version Revision Audit Log">
          {!revisions ? (
            <div className="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
          ) : revisions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">No revision history recorded.</p>
          ) : (
            <div className="overflow-x-auto scrollbar-thin max-h-96 rounded-xl border border-border/70 dark:border-border-dark/70">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-border dark:border-border-dark text-slate-500 dark:text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="text-left py-2.5 px-4">Analysis Date</th>
                    <th className="text-left py-2.5 px-4">Version</th>
                    <th className="text-left py-2.5 px-4">Status</th>
                    <th className="text-right py-2.5 px-4">Market Value ($)</th>
                    <th className="text-right py-2.5 px-4">Return (%)</th>
                    <th className="text-right py-2.5 px-4">Risk (%)</th>
                    <th className="text-right py-2.5 px-4">Ingested At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 dark:divide-border-dark/60 font-medium">
                  {revisions.map((r, i) => (
                    <tr key={i} className={clsx("hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors", r.isLatest && "bg-[#002D72]/5 dark:bg-[#60B4FF]/10")}>
                      <td className="py-2.5 px-4 tabular-nums text-slate-800 dark:text-slate-200">{formatDate(r.analysisDate)}</td>
                      <td className="py-2.5 px-4 tabular-nums font-bold text-[#002D72] dark:text-[#60B4FF]">v{r.version}</td>
                      <td className="py-2.5 px-4">
                        {r.isLatest ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" /> Active State
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">Superseded</span>
                        )}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(r.marketValue, { compact: true })}
                      </td>
                      <td className={clsx("text-right py-2.5 px-4 tabular-nums font-semibold", r.returnPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500")}>
                        {formatPercent(r.returnPct)}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums text-amber-600 dark:text-amber-400">{r.riskPct.toFixed(2)}%</td>
                      <td className="text-right py-2.5 px-4 text-xs text-slate-400">{formatDate(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      )}
    </div>
  );
}

export default function DrilldownPage() {
  return (
    <div className="flex flex-col">
      <TopBar title="Asset Drilldown" showFilters={false} />
      <Suspense fallback={<div className="p-6"><ChartCardSkeleton /></div>}>
        <DrilldownContent />
      </Suspense>
    </div>
  );
}
