"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { AssetClassTabs } from "@/components/filters/AssetClassTabs";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { RankedBar } from "@/components/charts/RankedBar";
import { useAssets, useCommonFilterParams, useDimensionOptions } from "@/lib/queries";
import { useFilterStore } from "@/lib/filterStore";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { AssetClassKey, AssetRow } from "@/lib/types";

export default function ExplorerPage() {
  const router = useRouter();
  const { assetClass, setAssetClass, dimensionFilters, setDimensionFilter, clearDimensionFilters } =
    useFilterStore();
  const activeClass: AssetClassKey = assetClass ?? "REAL_ESTATE";

  const filters = useCommonFilterParams(activeClass);
  const { data: rows, isLoading } = useAssets(filters, dimensionFilters);
  const { data: dimOptions } = useDimensionOptions(activeClass);
  const config = ASSET_CLASS_META[activeClass];

  const breakdownField = Object.keys(dimOptions ?? {})[0]; // first specific dimension, e.g. propertyType/strategy/sector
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
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Asset Class Explorer" breadcrumb={[config.label]} />

      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AssetClassTabs value={activeClass} onChange={(k) => setAssetClass(k)} />

          {dimOptions && (
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(dimOptions).map(([field, options]) => (
                <select
                  key={field}
                  value={dimensionFilters[field] ?? ""}
                  onChange={(e) => setDimensionFilter(field, e.target.value)}
                  className="rounded-lg border border-border dark:border-border-dark bg-transparent px-2.5 py-1.5 text-xs text-gray-600 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                  <option value="">
                    {field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}
                  </option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ))}
              {Object.keys(dimensionFilters).length > 0 && (
                <button onClick={clearDimensionFilters} className="text-xs text-accent font-medium hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            {isLoading || !rows ? (
              <ChartCardSkeleton height={260} />
            ) : (
              <ChartCard title="Breakdown" subtitle={breakdownField ?? undefined}>
                <RankedBar data={breakdownData} color={config.color} height={260} />
              </ChartCard>
            )}
          </div>
          <div className="lg:col-span-2">
            <ChartCard title="Assets" subtitle={rows ? `${rows.length} assets (latest date)` : undefined}>
              <DynamicTable
                columns={columns}
                rows={rows ?? []}
                isLoading={isLoading}
                getRowId={(r) => r.assetId}
                onRowClick={(r) => router.push(`/drilldown?assetId=${r.assetId}`)}
                emptyTitle="No assets match these filters"
                emptyDescription="Try clearing a dimension filter or switching asset class."
              />
            </ChartCard>
          </div>
        </div>
      </div>
    </div>
  );
}
