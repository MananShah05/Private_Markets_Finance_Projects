"use client";

import { useFilterStore } from "@/lib/filterStore";

export function DateRangePicker() {
  const { dateFrom, dateTo, setDateRange } = useFilterStore();

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="date"
        value={dateFrom ?? ""}
        onChange={(e) => setDateRange(e.target.value || null, dateTo)}
        className="rounded-lg border border-border dark:border-border-dark bg-transparent px-2.5 py-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-accent/30"
      />
      <span className="text-gray-400 text-sm">to</span>
      <input
        type="date"
        value={dateTo ?? ""}
        onChange={(e) => setDateRange(dateFrom, e.target.value || null)}
        className="rounded-lg border border-border dark:border-border-dark bg-transparent px-2.5 py-2 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-accent/30"
      />
      {(dateFrom || dateTo) && (
        <button
          onClick={() => setDateRange(null, null)}
          className="text-xs text-accent font-medium px-1.5 hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}
