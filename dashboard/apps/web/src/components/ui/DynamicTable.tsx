"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import clsx from "clsx";
import { EmptyState } from "./EmptyState";
import { TableSkeleton } from "./Skeleton";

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
}: DynamicTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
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
  }, [rows, sortKey, sortDir, columns]);

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  if (isLoading) return <TableSkeleton rows={8} />;
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="overflow-auto scrollbar-thin rounded-xl border border-border dark:border-border-dark" style={{ maxHeight }}>
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-gray-50 dark:bg-white/[0.03] z-10">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => col.sortable !== false && handleSort(col.key)}
                className={clsx(
                  "px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-gray-400 select-none",
                  col.align === "right" ? "text-right" : "text-left",
                  col.sortable !== false && "cursor-pointer hover:text-gray-600 dark:hover:text-gray-200",
                )}
              >
                <span className="inline-flex items-center gap-1">
                  {col.header}
                  {col.sortable !== false &&
                    (sortKey === col.key ? (
                      sortDir === "asc" ? (
                        <ArrowUp className="h-3 w-3" />
                      ) : (
                        <ArrowDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-30" />
                    ))}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={getRowId(row)}
              onClick={() => onRowClick?.(row)}
              className={clsx(
                "border-t border-border dark:border-border-dark transition-colors",
                onRowClick && "cursor-pointer hover:bg-gray-50 dark:hover:bg-white/[0.03]",
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={clsx(
                    "px-4 py-2.5 text-gray-700 dark:text-gray-200 whitespace-nowrap",
                    col.align === "right" ? "text-right tabular-nums" : "text-left",
                  )}
                >
                  {col.render ? col.render(row) : col.accessor(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
