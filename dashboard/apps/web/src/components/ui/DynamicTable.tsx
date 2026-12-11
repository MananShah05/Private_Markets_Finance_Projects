"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Download, CheckSquare, Square } from "lucide-react";
import clsx from "clsx";
import { EmptyState } from "./EmptyState";
import { TableSkeleton } from "./Skeleton";
import { Pagination } from "./Pagination";

export interface ColumnDef<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number | null;
  render?: (row: T) => React.ReactNode;
  align?: "left" | "right";
  sortable?: boolean;
}

interface DynamicTableProps<T> {
  columns: ColumnDef<T>[];
  rows: T[];
  isLoading?: boolean;
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  maxHeight?: number;

  /** Server-side pagination — if provided, client-side sort/page are disabled */
  totalRows?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;

  /** Row selection */
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;

  /** CSV export */
  exportFileName?: string;
}

function downloadCsv<T>(columns: ColumnDef<T>[], rows: T[], fileName: string) {
  const header = columns.map((c) => `"${c.header}"`).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const v = c.accessor(row);
          if (v === null || v === undefined) return '""';
          return `"${String(v).replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\n");
  const csv = `${header}\n${body}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DynamicTable<T>({
  columns,
  rows,
  isLoading,
  getRowId,
  onRowClick,
  emptyTitle = "No results",
  emptyDescription = "Try adjusting your filters.",
  maxHeight = 480,
  totalRows,
  page = 0,
  onPageChange,
  pageSize = 200,
  selectable = false,
  selectedIds,
  onSelectionChange,
  exportFileName,
}: DynamicTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [localSelected, setLocalSelected] = useState<Set<string>>(new Set());

  const isServerPaginated = totalRows !== undefined && onPageChange !== undefined;
  const selected = selectedIds ?? localSelected;
  const setSelected = onSelectionChange ?? setLocalSelected;

  const sorted = useMemo(() => {
    if (isServerPaginated || !sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === "number" && typeof bv === "number") return av - bv;
      return String(av).localeCompare(String(bv));
    });
    if (sortDir === "desc") copy.reverse();
    return copy;
  }, [rows, sortKey, sortDir, columns, isServerPaginated]);

  function handleSort(key: string) {
    if (isServerPaginated) return;
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function toggleRow(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }

  function toggleAll() {
    if (selected.size === sorted.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(sorted.map(getRowId)));
    }
  }

  if (isLoading) return <TableSkeleton rows={8} />;
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  const allSelected = sorted.length > 0 && sorted.every((r) => selected.has(getRowId(r)));

  return (
    <div className="flex flex-col gap-2">
      {/* Toolbar */}
      {(exportFileName || (selectable && selected.size > 0)) && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {selected.size > 0 && `${selected.size} selected`}
          </span>
          {exportFileName && (
            <button
              onClick={() => downloadCsv(columns, sorted, exportFileName)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border border-border dark:border-border-dark bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-brand-cobalt dark:text-brand-azure" />
              Export CSV
            </button>
          )}
        </div>
      )}

      <div className="overflow-auto scrollbar-thin rounded-xl border border-border/80 dark:border-border-dark/80" style={{ maxHeight }}>
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-sm z-10 border-b border-border dark:border-border-dark">
            <tr>
              {selectable && (
                <th className="px-3 py-3 w-8">
                  <button onClick={toggleAll} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                    {allSelected ? <CheckSquare className="h-4 w-4 text-brand-cobalt dark:text-brand-azure" /> : <Square className="h-4 w-4" />}
                  </button>
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={clsx(
                    "px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none",
                    col.align === "right" ? "text-right" : "text-left",
                    col.sortable !== false && !isServerPaginated && "cursor-pointer hover:text-slate-800 dark:hover:text-slate-200",
                  )}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable !== false && !isServerPaginated &&
                      (sortKey === col.key ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-35" />
                      ))}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60 dark:divide-border-dark/60">
            {sorted.map((row) => {
              const id = getRowId(row);
              const isSelected = selected.has(id);
              return (
                <tr
                  key={id}
                  onClick={() => onRowClick?.(row)}
                  className={clsx(
                    "transition-colors",
                    onRowClick && "cursor-pointer hover:bg-slate-50/90 dark:hover:bg-white/[0.03]",
                    isSelected && "bg-accent/5 dark:bg-accent/10",
                  )}
                >
                  {selectable && (
                    <td className="px-3 py-2.5" onClick={(e) => { e.stopPropagation(); toggleRow(id); }}>
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-brand-cobalt dark:text-brand-azure" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300 dark:text-slate-600 hover:text-slate-500" />
                      )}
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={clsx(
                        "px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap font-medium",
                        col.align === "right" ? "text-right tabular-nums" : "text-left",
                      )}
                    >
                      {col.render ? col.render(row) : col.accessor(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {isServerPaginated && (
        <Pagination
          total={totalRows!}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange!}
        />
      )}
    </div>
  );
}
