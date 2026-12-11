"use client";

import { useState } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { KpiCard } from "@/components/ui/KpiCard";
import { KpiCardSkeleton } from "@/components/ui/Skeleton";
import { RankedBar } from "@/components/charts/RankedBar";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { useDataQualitySummary, useIngestionJobErrors } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatDate } from "@/lib/format";
import { ShieldCheck, XCircle, FileText, AlertCircle, X } from "lucide-react";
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

function JobErrorsDrawer({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const { data: errors, isLoading } = useIngestionJobErrors(jobId);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" aria-hidden />
      <div
        className="relative z-50 w-full max-w-lg h-full bg-panel dark:bg-panel-dark border-l border-border dark:border-border-dark shadow-2xl overflow-y-auto scrollbar-thin p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border dark:border-border-dark">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <h3 className="font-serif text-base font-semibold text-slate-900 dark:text-white">Validation Error Audit Drawer</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
        ) : !errors?.length ? (
          <p className="text-xs text-slate-400">No row errors recorded for this execution job.</p>
        ) : (
          <div className="space-y-3">
            {errors.map((e, i) => (
              <div key={i} className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/30 dark:bg-red-950/10 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-red-600 dark:text-red-400">Row {e.rowNumber}</span>
                  <code className="rounded bg-red-100 dark:bg-red-900/40 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300">
                    {e.errorCode}
                  </code>
                </div>
                {e.columnName && (
                  <p className="text-slate-600 dark:text-slate-400">
                    Target Column: <span className="font-semibold text-slate-900 dark:text-slate-100">{e.columnName}</span>
                  </p>
                )}
                {e.rawValue && (
                  <p className="text-slate-600 dark:text-slate-400">
                    Raw Value Received: <code className="text-red-500 font-bold bg-white dark:bg-slate-900 px-1 py-0.5 rounded border border-red-200 dark:border-red-900">{e.rawValue}</code>
                  </p>
                )}
                <p className="mt-1 text-slate-700 dark:text-slate-300 font-medium leading-relaxed">{e.errorMessage}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DataQualityPage() {
  const { data, isLoading } = useDataQualitySummary();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const totalErrors = data?.errorsByColumn.reduce((s, e) => s + e.count, 0) ?? 0;
  const avgQuality =
    data?.jobs && data.jobs.length > 0
      ? data.jobs.filter((j) => j.qualityScore !== null).reduce((s, j) => s + (j.qualityScore ?? 0), 0) /
        data.jobs.filter((j) => j.qualityScore !== null).length
      : null;

  const columns: ColumnDef<JobScoreRow>[] = [
    { key: "fileName", header: "Ingested Workbook", accessor: (j) => j.fileName },
    {
      key: "assetClass",
      header: "Asset Class",
      accessor: (j) => j.assetClass,
      render: (j) => (
        <span style={{ color: ASSET_CLASS_META[j.assetClass]?.color }} className="font-semibold">
          {ASSET_CLASS_META[j.assetClass]?.label ?? j.assetClass}
        </span>
      ),
    },
    {
      key: "qualityScore",
      header: "Data Health Score",
      accessor: (j) => j.qualityScore ?? -1,
      align: "right",
      render: (j) =>
        j.qualityScore === null ? (
          "—"
        ) : (
          <span
            className={clsx(
              "font-extrabold",
              j.qualityScore === 1
                ? "text-emerald-600 dark:text-emerald-400"
                : j.qualityScore > 0.9
                ? "text-amber-600 dark:text-amber-400"
                : "text-red-500",
            )}
          >
            {(j.qualityScore * 100).toFixed(1)}%
          </span>
        ),
    },
    { key: "totalRows", header: "Total Rows", accessor: (j) => j.totalRows, align: "right" },
    {
      key: "errorRows",
      header: "Exceptions",
      accessor: (j) => j.errorRows,
      align: "right",
      render: (j) =>
        j.errorRows > 0 ? (
          <button
            className="text-red-500 font-bold hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedJobId(j.jobId);
            }}
          >
            {j.errorRows} errors
          </button>
        ) : (
          <span className="text-emerald-600 font-medium">0</span>
        ),
    },
    { key: "createdAt", header: "Ingestion Date", accessor: (j) => j.createdAt, render: (j) => formatDate(j.createdAt) },
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Data Quality" showFilters={false} />

      <div className="workspace-content">
        {/* ── Governance KPIs ────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {isLoading ? (
            <>
              <KpiCardSkeleton />
              <KpiCardSkeleton />
              <KpiCardSkeleton />
            </>
          ) : (
            <>
              <KpiCard
                label="Portfolio Data Health Index"
                value={avgQuality !== null ? avgQuality * 100 : 0}
                format={(v) => `${v.toFixed(1)}%`}
                icon={ShieldCheck}
                accentColor="#00A3E0"
              />
              <KpiCard
                label="Total Active Exceptions"
                value={totalErrors}
                format={(v) => v.toFixed(0)}
                icon={XCircle}
                accentColor="#DC2626"
              />
              <KpiCard
                label="Audited Pipeline Jobs"
                value={data?.jobs.length ?? 0}
                format={(v) => v.toFixed(0)}
                icon={FileText}
                accentColor="#002D72"
              />
            </>
          )}
        </div>

        {/* ── Exception Distribution Charts ──────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {isLoading || !data ? (
            <>
              <ChartCardSkeleton />
              <ChartCardSkeleton />
              <ChartCardSkeleton />
            </>
          ) : (
            <>
              <ChartCard title="Exceptions by Target Column" subtitle="Field validation error counts">
                <RankedBar
                  data={data.errorsByColumn.map((e) => ({ label: e.column, value: e.count }))}
                  color="#D97706"
                  height={200}
                />
              </ChartCard>
              <ChartCard title="Exceptions by Error Code" subtitle="Failure type classification">
                <RankedBar
                  data={data.errorsByErrorCode.map((e) => ({ label: e.errorCode, value: e.count }))}
                  color="#DC2626"
                  height={200}
                />
              </ChartCard>
              <ChartCard title="Exceptions by Asset Category" subtitle="Error density per asset mandate">
                <RankedBar
                  data={data.errorsByAssetClass.map((e) => ({
                    label: ASSET_CLASS_META[e.assetClass as keyof typeof ASSET_CLASS_META]?.label ?? e.assetClass,
                    value: e.count,
                  }))}
                  color="#002D72"
                  height={200}
                />
              </ChartCard>
            </>
          )}
        </div>

        {/* ── Quality Score Table ────────────────────────────────────────── */}
        <ChartCard title="Pipeline Execution Health Audit" subtitle="Click any exception count to inspect row-level error details">
          <DynamicTable
            columns={columns}
            rows={data?.jobs ?? []}
            isLoading={isLoading}
            getRowId={(j) => j.jobId}
            onRowClick={(j) => j.errorRows > 0 && setSelectedJobId(j.jobId)}
            emptyTitle="No ingestion jobs recorded"
          />
        </ChartCard>
      </div>

      {selectedJobId && <JobErrorsDrawer jobId={selectedJobId} onClose={() => setSelectedJobId(null)} />}
    </div>
  );
}
