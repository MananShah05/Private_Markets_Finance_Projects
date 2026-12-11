"use client";

import { useState } from "react";
import { PortfolioMultiSelect } from "@/components/filters/PortfolioMultiSelect";
import { DateRangePicker } from "@/components/filters/DateRangePicker";
import { SearchInput } from "@/components/ui/SearchInput";
import { RotateCcw } from "lucide-react";
import { useFilterStore } from "@/lib/filterStore";

export function TopBar({
  title,
  breadcrumb,
  showFilters = true,
  onOverview = false,
}: {
  title: string;
  breadcrumb?: string[];
  showFilters?: boolean;
  onOverview?: boolean;
}) {
  const { search, setSearch, resetAll, hasActiveFilters } = useFilterStore();
  const [searchVersion, setSearchVersion] = useState(0);
  const Heading = onOverview ? "p" : "h1";

  return (
    <header className="z-10 border-b border-border bg-panel dark:border-border-dark dark:bg-panel-dark lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-6 xl:px-8">
        <div className="min-w-0">
          {breadcrumb?.length ? (
            <p className="mb-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{breadcrumb.join(" / ")}</p>
          ) : null}
          <Heading className="font-sans text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
            {title}
          </Heading>
        </div>
        {showFilters && (
          <div role="group" aria-label="Portfolio filters" className="relative grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <SearchInput value={search} onChange={setSearch} key={searchVersion} placeholder="Search assets" className="col-span-2 sm:w-44 xl:w-52" />
            <PortfolioMultiSelect />
            <DateRangePicker />
            {hasActiveFilters() && (
              <button
                type="button"
                onClick={() => {
                  resetAll();
                  setSearchVersion((version) => version + 1);
                }}
                className="col-span-2 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand-cobalt hover:bg-accent-soft dark:text-marsh-sky dark:hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
