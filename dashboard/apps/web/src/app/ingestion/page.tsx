"use client";

import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { UploadWidget } from "@/components/ingestion/UploadWidget";
import { StatusBadge } from "@/components/ingestion/StatusBadge";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { useIngestionJobs, useDeleteIngestionJob } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatDate } from "@/lib/format";
import type { IngestionJob } from "@/lib/types";
import Link from "next/link";
import { Trash2, Radio, ArrowRight } from "lucide-react";

const TERMINAL = new Set(["COMPLETED", "FAILED", "COMPLETED_WITH_ERRORS"]);
const IN_PROGRESS_STATUSES = new Set(["RECEIVED", "PARSING", "VALIDATING", "STAGED", "COMMITTING"]);

function ProgressBar({ job }: { job: IngestionJob }) {
  if (!IN_PROGRESS_STATUSES.has(job.status) || job.totalRows === 0) return null;
  const stages = ["RECEIVED", "PARSING", "VALIDATING", "STAGED", "COMMITTING"];
  const idx = stages.indexOf(job.status);
  const pct = Math.round(((idx + 1) / stages.length) * 100);
  return (
    <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden w-28">
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand-cobalt to-brand-azure transition-all duration-700 animate-pulse"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function IngestionPage() {
  const { data: jobs, isLoading } = useIngestionJobs();
  const { mutate: deleteJob } = useDeleteIngestionJob();

  const hasActiveJobs = jobs?.some((j) => IN_PROGRESS_STATUSES.has(j.status)) ?? false;

  const columns: ColumnDef<IngestionJob>[] = [
    { key: "fileName", header: "Workbook File", accessor: (j) => j.fileName },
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
      key: "status",
      header: "Pipeline Status",
      accessor: (j) => j.status,
      render: (j) => (
        <div>
          <StatusBadge status={j.status} />
          <ProgressBar job={j} />
        </div>
      ),
    },
    { key: "totalRows", header: "Total Rows", accessor: (j) => j.totalRows, align: "right" },
    { key: "validRows", header: "Ingested", accessor: (j) => j.validRows, align: "right" },
    {
      key: "errorRows",
      header: "Errors",
      accessor: (j) => j.errorRows,
      align: "right",
      render: (j) =>
        j.errorRows > 0 ? (
          <span className="text-red-500 font-bold">{j.errorRows}</span>
        ) : (
          <span className="text-slate-400">0</span>
        ),
    },
    { key: "duplicateRows", header: "Replaced", accessor: (j) => j.duplicateRows, align: "right" },
    {
      key: "createdAt",
      header: "Timestamp",
      accessor: (j) => j.createdAt,
      render: (j) => formatDate(j.createdAt),
    },
    {
      key: "actions",
      header: "",
      accessor: () => null,
      sortable: false,
      render: (j) =>
        TERMINAL.has(j.status) ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Remove ingestion execution log "${j.fileName}"?`)) deleteJob(j.id);
            }}
            title="Delete pipeline job"
            className="text-slate-400 hover:text-red-500 transition-colors p-1"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Ingestion Monitor" showFilters={false} />

      <div className="workspace-content">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <UploadWidget />
          </div>

          <div className="lg:col-span-2">
            <ChartCard
              title="Execution Log & Real-Time Pipeline Stream"
              subtitle={
                hasActiveJobs ? (
                  <span className="flex items-center gap-1 text-amber-500 font-semibold">
                    <Radio className="h-3 w-3 animate-pulse" /> Live processing stream active (SSE)
                  </span>
                ) : (
                  "Real-time pipeline monitoring via Server-Sent Events"
                )
              }
              action={
                <Link
                  href="/data-quality"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-cobalt dark:text-brand-azure hover:underline"
                >
                  Data Quality Governance <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <DynamicTable
                columns={columns}
                rows={jobs ?? []}
                isLoading={isLoading}
                getRowId={(j) => j.id}
                emptyTitle="No workbook executions logged"
                emptyDescription="Upload an Excel workbook on the left to trigger the automated parsing & validation engine."
              />
            </ChartCard>
          </div>
        </div>
      </div>
    </div>
  );
}
