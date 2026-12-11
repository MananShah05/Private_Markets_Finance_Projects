"use client";

import { PortfolioMultiSelect } from "@/components/filters/PortfolioMultiSelect";
import { DateRangePicker } from "@/components/filters/DateRangePicker";
import { ThemeToggle } from "./ThemeToggle";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatDate } from "@/lib/format";
import { CircleDot, RotateCcw } from "lucide-react";
import { useFilterStore } from "@/lib/filterStore";

const DISPLAY_AS_OF_DATE = "2026-12-12";

export function TopBar({
  title,
  breadcrumb,
}: {
  title: string;
  breadcrumb?: string[];
  assetClass?: string | null;
}) {
  const { search, setSearch, resetAll, hasActiveFilters } = useFilterStore();

  const anyActive = hasActiveFilters();

  return (
    <header className="sticky top-0 z-10 flex min-h-[4.25rem] flex-wrap items-center justify-between gap-3 border-b border-border/80 dark:border-border-dark/80 bg-panel/90 dark:bg-panel-dark/90 backdrop-blur-md px-6 py-2.5 shadow-sm">
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mb-0.5">
            {breadcrumb.map((b, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span className="text-slate-300 dark:text-slate-600">/</span>}
                {b}
              </span>
            ))}
          </div>
        )}
        <h1 className="font-serif text-xl font-semibold tracking-tight text-slate-900 dark:text-white truncate">
          {title}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Display reporting date badge */}
        <div className="hidden xl:flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/20">
          <CircleDot className="h-3 w-3 text-emerald-500 animate-pulse" />
          As of {formatDate(DISPLAY_AS_OF_DATE)}
        </div>

        {/* Global search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search assets…"
          className="w-44 lg:w-52"
        />

        {/* Reset all filters */}
        {anyActive && (
          <button
            onClick={resetAll}
            title="Reset all filters"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold border border-brand-cobalt/30 text-brand-cobalt dark:text-brand-azure hover:bg-brand-cobalt/5 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        )}

        <DateRangePicker />
        <PortfolioMultiSelect />
        <ThemeToggle />
      </div>
    </header>
  );
}
