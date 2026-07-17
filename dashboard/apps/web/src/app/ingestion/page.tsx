"use client";

import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { UploadWidget } from "@/components/ingestion/UploadWidget";
import { StatusBadge } from "@/components/ingestion/StatusBadge";
import { DynamicTable, type ColumnDef } from "@/components/ui/DynamicTable";
import { useIngestionJobs } from "@/lib/queries";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatDate } from "@/lib/format";
import type { IngestionJob } from "@/lib/types";
import Link from "next/link";

export default function IngestionPage() {
  const { data: jobs, isLoading } = useIngestionJobs();

  const columns: ColumnDef<IngestionJob>[] = [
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
    { key: "status", header: "Status", accessor: (j) => j.status, render: (j) => <StatusBadge status={j.status} /> },
    { key: "totalRows", header: "Total", accessor: (j) => j.totalRows, align: "right" },
    { key: "validRows", header: "Valid", accessor: (j) => j.validRows, align: "right" },
    {
      key: "errorRows",
      header: "Errors",
      accessor: (j) => j.errorRows,
      align: "right",
      render: (j) => (j.errorRows > 0 ? <span className="text-red-500 font-medium">{j.errorRows}</span> : j.errorRows),
    },
    { key: "duplicateRows", header: "Replaced", accessor: (j) => j.duplicateRows, align: "right" },
    {
      key: "createdAt",
      header: "Uploaded",
      accessor: (j) => j.createdAt,
      render: (j) => formatDate(j.createdAt),
    },
  ];

  return (
    <div className="flex flex-col">
      <TopBar title="Ingestion Monitor" />
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            <UploadWidget />
          </div>
          <div className="lg:col-span-2">
            <ChartCard
              title="Ingestion Jobs"
              subtitle="Auto-refreshes every few seconds while jobs are in progress"
              action={
                <Link href="/data-quality" className="text-xs font-medium text-accent hover:underline">
                  View data quality &rarr;
                </Link>
              }
            >
              <DynamicTable
                columns={columns}
                rows={jobs ?? []}
                isLoading={isLoading}
                getRowId={(j) => j.id}
                emptyTitle="No ingestion jobs yet"
                emptyDescription="Upload a daily file to see it processed here."
              />
            </ChartCard>
          </div>
        </div>
      </div>
    </div>
  );
}
