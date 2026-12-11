"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { AssetClassTabs } from "@/components/filters/AssetClassTabs";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { RankedBar } from "@/components/charts/RankedBar";
import { CompareTray } from "@/components/ui/CompareTray";
import { useAssets, useCommonFilterParams, useDimensionOptions } from "@/lib/queries";
import { useFilterStore, useCompareStore } from "@/lib/filterStore";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { AssetClassKey, AssetRow } from "@/lib/types";
import { PlusCircle } from "lucide-react";

export default function ExplorerPage() {
  const router = useRouter();
  const { assetClass, setAssetClass, dimensionFilters, setDimensionFilter, clearDimensionFilters, page, setPage, pageSize } =
    useFilterStore();
  const { add: addToCompare, items: compareItems } = useCompareStore();
  const activeClass: AssetClassKey = assetClass ?? "REAL_ESTATE";

  const filters = useCommonFilterParams(activeClass);
  const filtersWithPage = { ...filters, limit: pageSize, offset: page * pageSize };

  const { data: paginated, isLoading, isError, error, refetch } = useAssets(filtersWithPage, dimensionFilters);
  const { data: dimOptions } = useDimensionOptions(activeClass);
  const config = ASSET_CLASS_META[activeClass];

  const rows = useMemo(() => paginated?.rows ?? [], [paginated?.rows]);
  const total = paginated?.total ?? 0;

  const breakdownField = Object.keys(dimOptions ?? {})[0];
  const breakdownData = useMemo(() => {
    if (!rows || !breakdownField) return [];
    const totals = new Map<string, number>();
    for (const r of rows) {
      const key = String(r[breakdownField] ?? "Unknown");
      totals.set(key, (totals.get(key) ?? 0) + r.marketValue);
    }
    return [...totals.entries()].map(([label, value]) => ({ label, value }));
  }, [rows, breakdownField]);

  const columns: ColumnDef<AssetRow>[] = [
    { key: "assetName", header: "Asset", accessor: (r) => r.assetName },
    { key: "portfolio", header: "Portfolio", accessor: (r) => r.portfolio },
    {
      key: "marketValue",
      header: "Market Value",
      accessor: (r) => r.marketValue,
      align: "right",
      render: (r) => formatCurrency(r.marketValue, { compact: true }),
    },
    {
      key: "portfolioWeightPct",
      header: "Weight",
      accessor: (r) => r.portfolioWeightPct,
      align: "right",
      render: (r) => `${r.portfolioWeightPct.toFixed(2)}%`,
    },
    {
      key: "returnPct",
      header: "Return",
      accessor: (r) => r.returnPct,
      align: "right",
      render: (r) => (
        <span className={r.returnPct >= 0 ? "text-emerald-600" : "text-red-500"}>{formatPercent(r.returnPct)}</span>
      ),
    },
    {
      key: "riskPct",
      header: "Risk",
      accessor: (r) => r.riskPct,
      align: "right",
      render: (r) => `${r.riskPct.toFixed(2)}%`,
    },
    {
      key: "compare",
      header: "",
      accessor: () => null,
      sortable: false,
      render: (r) => {
        const alreadyAdded = compareItems.some((i) => i.assetId === r.assetId);
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCompare({ assetId: r.assetId, assetName: r.assetName, assetClass: activeClass });
            }}
            disabled={alreadyAdded}
            title={alreadyAdded ? "Already in compare tray" : "Add to compare"}
            className="text-gray-300 dark:text-gray-600 hover:text-accent disabled:opacity-30 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
          </button>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Asset Class Explorer" breadcrumb={[config.label]} />

      <div className="workspace-content">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AssetClassTabs value={activeClass} onChange={setAssetClass} />

          {dimOptions && (
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(dimOptions).map(([field, options]) => (
                <select
                  key={field}
                  value={dimensionFilters[field] ?? ""}
                  onChange={(e) => { setDimensionFilter(field, e.target.value); setPage(0); }}
                  className="h-9 rounded-xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark px-3 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-cobalt/30"
                >
                  <option value="" className="bg-white dark:bg-slate-900">
                    {field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                    {options.length ? ` (${options.length})` : ""}
                  </option>
                  {options.map((opt) => (
                    <option key={opt} value={opt} className="bg-white dark:bg-slate-900">
                      {opt}
                    </option>
                  ))}
                </select>
              ))}
              {Object.keys(dimensionFilters).length > 0 && (
                <button onClick={clearDimensionFilters} className="text-xs text-brand-cobalt dark:text-brand-azure font-semibold hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        {isError ? (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        ) : <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="min-w-0">
            {isLoading ? (
              <ChartCardSkeleton height={260} />
            ) : (
              <ChartCard title="Breakdown" subtitle={breakdownField ?? undefined}>
                {breakdownData.length ? (
                  <RankedBar data={breakdownData} color={config.color} height={260} />
                ) : <EmptyState title="No breakdown available for these holdings" />}
              </ChartCard>
            )}
          </div>
          <div className="min-w-0 xl:col-span-2">
            <ChartCard
              title="Assets"
              subtitle={total ? `${total.toLocaleString()} assets` : undefined}
            >
              <DynamicTable
                columns={columns}
                rows={rows}
                isLoading={isLoading}
                getRowId={(r) => r.assetId}
                onRowClick={(r) => router.push(`/drilldown?assetId=${r.assetId}`)}
                emptyTitle="No assets match these filters"
                emptyDescription="Try clearing a dimension filter or switching asset class."
                exportFileName={`${activeClass.toLowerCase()}-assets`}
                totalRows={total}
                page={page}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </ChartCard>
          </div>
        </div>}
      </div>

      <CompareTray />
    </div>
  );
}
