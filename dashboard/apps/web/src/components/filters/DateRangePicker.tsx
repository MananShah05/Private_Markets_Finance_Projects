"use client";

import { useFilterStore } from "@/lib/filterStore";
import { useDateRange } from "@/lib/queries";

export function DateRangePicker() {
  const { dateFrom, dateTo, setDateRange } = useFilterStore();
  const { data: bounds } = useDateRange();

  const minDate = bounds?.minDate ?? undefined;
  const maxDate = bounds?.maxDate ?? undefined;

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="date"
        value={dateFrom ?? ""}
        min={minDate}
        max={dateTo ?? maxDate}
        onChange={(e) => setDateRange(e.target.value || null, dateTo)}
        title="From date"
        className="h-9 rounded-xl border border-border dark:border-border-dark bg-slate-50/70 dark:bg-slate-900/50 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-cobalt/25 transition-all"
      />
      <span className="text-slate-400 text-[11px] font-medium">to</span>
      <input
        type="date"
        value={dateTo ?? ""}
        min={dateFrom ?? minDate}
        max={maxDate}
        onChange={(e) => setDateRange(dateFrom, e.target.value || null)}
        title="To date"
        className="h-9 rounded-xl border border-border dark:border-border-dark bg-slate-50/70 dark:bg-slate-900/50 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-cobalt/25 transition-all"
      />
      {(dateFrom || dateTo) && (
        <button
          onClick={() => setDateRange(null, null)}
          className="text-xs text-brand-cobalt dark:text-brand-azure font-semibold px-1.5 hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}
