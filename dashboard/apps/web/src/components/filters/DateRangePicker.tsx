"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { useFilterStore } from "@/lib/filterStore";
import { useDateRange } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { FilterPopover } from "./FilterPopover";

export function DateRangePicker() {
  const { dateFrom, dateTo } = useFilterStore();
  const { data: bounds } = useDateRange();
  const label = dateFrom && dateTo
    ? formatDate(dateFrom) + " – " + formatDate(dateTo)
    : dateFrom ? "From " + formatDate(dateFrom) : dateTo ? "Through " + formatDate(dateTo) : "All dates";

  return (
    <FilterPopover label={label} icon={CalendarDays}>
      {(close) => <DateRangeForm close={close} minDate={bounds?.minDate ?? undefined} maxDate={bounds?.maxDate ?? undefined} />}
    </FilterPopover>
  );
}

function DateRangeForm({ close, minDate, maxDate }: { close: () => void; minDate?: string; maxDate?: string }) {
  const { dateFrom, dateTo, setDateRange } = useFilterStore();
  const [rangeError, setRangeError] = useState(false);

  return (
    <form
      className="space-y-3"
      onChange={() => setRangeError(false)}
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const from = String(values.get("from") || "") || null;
        const to = String(values.get("to") || "") || null;
        if (from && to && from > to) {
          setRangeError(true);
          return;
        }
        setDateRange(from, to);
        close();
      }}
    >
      <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span>Start date</span>
        <input type="date" name="from" defaultValue={dateFrom ?? ""} min={minDate} max={maxDate} className="filter-control w-full px-2.5 dark:[color-scheme:dark]" />
      </label>
      <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span>End date</span>
        <input type="date" name="to" defaultValue={dateTo ?? ""} min={minDate} max={maxDate} className="filter-control w-full px-2.5 dark:[color-scheme:dark]" />
      </label>
      {rangeError && <p role="alert" className="text-xs text-red-700 dark:text-red-300">The end date must be on or after the start date.</p>}
      <div className="flex items-center justify-between gap-3">
        <button type="submit" className="rounded-lg bg-brand-cobalt px-3 py-2 text-xs font-semibold text-white hover:bg-brand-navy">Apply dates</button>
        {(dateFrom || dateTo) && (
          <button
            type="button"
            onClick={() => {
              setDateRange(null, null);
              close();
            }}
            className="text-xs font-semibold text-brand-cobalt hover:underline dark:text-marsh-sky"
          >
            Clear dates
          </button>
        )}
      </div>
    </form>
  );
}
