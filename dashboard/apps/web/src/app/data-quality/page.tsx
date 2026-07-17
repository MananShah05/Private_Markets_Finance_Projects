"use client";

import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { RankedBar } from "@/components/charts/RankedBar";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { useDataQualitySummary } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatDate } from "@/lib/format";
import clsx from "clsx";

interface JobScoreRow {
  jobId: string;
  fileName: string;
  assetClass: keyof typeof ASSET_CLASS_META;
  status: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  qualityScore: number | null;
  createdAt: string;
}

export default function DataQualityPage() {
  const { data, isLoading } = useDataQualitySummary();

  const columns: ColumnDef<JobScoreRow>[] = [
    { key: "fileName", header: "File", accessor: (j) => j.fileName },
    {
      key: "assetClass",
      header: "Asset Class",
      accessor: (j) => j.assetClass,
      render: (j) => (
        <span style={{ color: ASSET_CLASS_META[j.assetClass].color }} className="font-medium">
          {ASSET_CLASS_META[j.assetClass].label}
        </span>
      ),
    },
    {
      key: "qualityScore",
      header: "Quality Score",
      accessor: (j) => j.qualityScore ?? -1,
      align: "right",
      render: (j) =>
        j.qualityScore === null ? (
          "—"
        ) : (
          <span
            className={clsx(
              "font-semibold",
              j.qualityScore === 1 ? "text-emerald-600" : j.qualityScore > 0.9 ? "text-amber-600" : "text-red-500",
            )}
          >
            {(j.qualityScore * 100).toFixed(1)}%
          </span>
        ),
    },
    { key: "totalRows", header: "Total", accessor: (j) => j.totalRows, align: "right" },
    { key: "errorRows", header: "Errors", accessor: (j) => j.errorRows, align: "right" },
    { key: "createdAt", header: "Uploaded", accessor: (j) => j.createdAt, render: (j) => formatDate(j.createdAt) },
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Data Quality View" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {isLoading || !data ? (
            <>
              <ChartCardSkeleton />
              <ChartCardSkeleton />
            </>
          ) : (
            <>
              <ChartCard title="Errors by Column" subtitle="Across all recent ingestion jobs">
                <RankedBar
                  data={data.errorsByColumn.map((e) => ({ label: e.column, value: e.count }))}
                  color="#D97706"
                  height={220}
                />
              </ChartCard>
              <ChartCard title="Errors by Error Code">
                <RankedBar
                  data={data.errorsByErrorCode.map((e) => ({ label: e.errorCode, value: e.count }))}
                  color="#DC2626"
                  height={220}
                />
              </ChartCard>
            </>
          )}
        </div>

        <ChartCard title="Ingestion Job Quality Scores">
          <DynamicTable
            columns={columns}
            rows={data?.jobs ?? []}
            isLoading={isLoading}
            getRowId={(j) => j.jobId}
            emptyTitle="No ingestion jobs yet"
          />
        </ChartCard>
      </div>
    </div>
  );
}
