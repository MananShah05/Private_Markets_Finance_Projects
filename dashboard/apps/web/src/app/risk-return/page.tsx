"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { Pagination } from "@/components/ui/Pagination";
import { RiskReturnScatter } from "@/components/charts/RiskReturnScatter";
import { useCommonFilterParams, useRiskReturn } from "@/lib/queries";
import type { AssetClassKey, RiskReturnPoint } from "@/lib/types";
import { formatCurrency, formatPercent } from "@/lib/format";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { ScatterChart, ExternalLink } from "lucide-react";
import clsx from "clsx";

type SortField = "return" | "risk" | "ratio" | "value";
const PAGE_SIZE = 50;
const EMPTY_HOLDINGS: RiskReturnPoint[] = [];

function returnToRisk(asset: RiskReturnPoint) {
  return asset.riskPct > 0 ? asset.returnPct / asset.riskPct : null;
}

export default function RiskReturnPage() {
  const router = useRouter();
  const [filterClass, setFilterClass] = useState<AssetClassKey | "ALL">("ALL");
  const [sortField, setSortField] = useState<SortField>("ratio");
  const [page, setPage] = useState(0);

  const assetClass = filterClass === "ALL" ? null : filterClass;
  const filters = useCommonFilterParams(assetClass);
  const { data = EMPTY_HOLDINGS, isLoading } = useRiskReturn(filters);

  const rankedAssets = useMemo(() => {
    const copy = [...data];
    copy.sort((a, b) => {
      if (sortField === "ratio") {
        return (returnToRisk(b) ?? -Infinity) - (returnToRisk(a) ?? -Infinity) || 0;
      }
      if (sortField === "return") return b.returnPct - a.returnPct;
      if (sortField === "risk") return a.riskPct - b.riskPct; // lower risk first
      return b.marketValue - a.marketValue;
    });
    return copy;
  }, [data, sortField]);

  const visiblePage = Math.min(page, Math.max(0, Math.ceil(rankedAssets.length / PAGE_SIZE) - 1));
  const visibleAssets = rankedAssets.slice(visiblePage * PAGE_SIZE, (visiblePage + 1) * PAGE_SIZE);

  const handleBubbleClick = useCallback((assetId: string) => {
    router.push(`/drilldown?assetId=${assetId}`);
  }, [router]);

  return (
    <div className="flex flex-col">
      <TopBar title="MARSH Risk & Return Analytics" assetClass={assetClass} />

      <div className="p-6 space-y-6">
        {/* ── Control Header ───────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-panel dark:bg-panel-dark border border-border/80 dark:border-border-dark/80 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ScatterChart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-semibold text-slate-900 dark:text-white">Institutional Risk Profiling</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compare reported return and risk across holdings in the latest matching snapshot.
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "REAL_ESTATE", "PRIVATE_EQUITY", "PRIVATE_DEBT", "INFRASTRUCTURE"] as const).map((cls) => (
              <button
                key={cls}
                onClick={() => {
                  setFilterClass(cls);
                  setPage(0);
                }}
                className={clsx(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-all border",
                  filterClass === cls
                    ? "bg-brand-cobalt text-white border-brand-cobalt shadow-sm"
                    : "border-border dark:border-border-dark text-slate-600 dark:text-slate-300 hover:border-brand-cobalt hover:text-brand-cobalt",
                )}
              >
                {cls === "ALL"
                  ? "All Classes"
                  : cls.replace(/_/g, " ").replace(/\w\S*/g, (t) => t.charAt(0) + t.slice(1).toLowerCase())}
              </button>
            ))}
          </div>
        </div>

        {/* ── Scatter Chart Card ────────────────────────────────────────── */}
        {isLoading ? (
          <ChartCardSkeleton height={380} />
        ) : (
          <ChartCard
            title="Risk vs. Return Scatter Dispersion"
            subtitle="Bubble size represents Market Value · Click any bubble to analyze asset drilldown"
            action={
              <span className="text-xs font-semibold text-slate-400">
                {rankedAssets.length} holdings mapped
              </span>
            }
          >
            <RiskReturnScatter data={data} onBubbleClick={handleBubbleClick} />
          </ChartCard>
        )}

        {/* ── Risk-Adjusted Ranking Matrix ─────────────────────────────── */}
        <ChartCard
          title="Risk-Adjusted Efficiency Leaderboard"
          subtitle="Return-to-risk ratio divides reported return by reported risk"
          action={
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Sort By:</span>
              <select
                value={sortField}
                onChange={(e) => {
                  setSortField(e.target.value as SortField);
                  setPage(0);
                }}
                className="h-8 rounded-xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark px-2.5 text-xs font-semibold text-brand-cobalt dark:text-brand-azure focus:outline-none"
              >
                <option value="ratio" className="bg-white dark:bg-slate-900">Return-to-risk ratio (Desc)</option>
                <option value="return" className="bg-white dark:bg-slate-900">Return % (Desc)</option>
                <option value="risk" className="bg-white dark:bg-slate-900">Risk % (Asc)</option>
                <option value="value" className="bg-white dark:bg-slate-900">Market Value (Desc)</option>
              </select>
            </div>
          }
        >
          <div className="overflow-x-auto scrollbar-thin max-h-96 rounded-xl border border-border/70 dark:border-border-dark/70">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-border dark:border-border-dark text-slate-500 dark:text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                <tr>
                  <th className="text-left py-2.5 px-4">Asset Name</th>
                  <th className="text-left py-2.5 px-4">Asset Class</th>
                  <th className="text-left py-2.5 px-4">Portfolio</th>
                  <th className="text-right py-2.5 px-4">Return (%)</th>
                  <th className="text-right py-2.5 px-4">Risk / Vol (%)</th>
                  <th className="text-right py-2.5 px-4">Return-to-risk ratio</th>
                  <th className="text-right py-2.5 px-4">Market Value ($)</th>
                  <th className="text-center py-2.5 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 dark:divide-border-dark/60 font-medium">
                {visibleAssets.map((asset) => {
                  const ratio = returnToRisk(asset);
                  const meta = ASSET_CLASS_META[asset.assetClass as AssetClassKey];

                  return (
                    <tr key={`${asset.portfolio}:${asset.assetId}`} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                        {asset.assetName}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: `${meta?.color}15`, color: meta?.color }}
                        >
                          {meta?.label ?? asset.assetClass}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{asset.portfolio}</td>
                      <td
                        className={clsx(
                          "text-right py-2.5 px-4 tabular-nums font-semibold",
                          asset.returnPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500",
                        )}
                      >
                        {formatPercent(asset.returnPct)}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums text-amber-600 dark:text-amber-400">
                        {asset.riskPct.toFixed(2)}%
                      </td>
                      <td
                        className={clsx(
                          "text-right py-2.5 px-4 tabular-nums font-bold",
                          ratio === null ? "text-slate-500" : ratio >= 0 ? "text-brand-cobalt dark:text-brand-azure" : "text-red-500",
                        )}
                      >
                        {ratio === null ? "N/A" : `${ratio.toFixed(2)}x`}
                      </td>
                      <td className="text-right py-2.5 px-4 tabular-nums text-slate-700 dark:text-slate-300">
                        {formatCurrency(asset.marketValue, { compact: true })}
                      </td>
                      <td className="text-center py-2.5 px-4">
                        <button
                          onClick={() => handleBubbleClick(asset.assetId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-cobalt dark:text-brand-azure hover:underline"
                        >
                          Analyze <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination total={rankedAssets.length} page={visiblePage} pageSize={PAGE_SIZE} onPageChange={setPage} className="mt-3" />
        </ChartCard>
      </div>
    </div>
  );
}
