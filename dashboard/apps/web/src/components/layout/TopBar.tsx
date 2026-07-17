"use client";

import { PortfolioMultiSelect } from "@/components/filters/PortfolioMultiSelect";
import { DateRangePicker } from "@/components/filters/DateRangePicker";
import { ThemeToggle } from "./ThemeToggle";
import { useOverview } from "@/lib/queries";
import { useCommonFilterParams } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { CircleDot } from "lucide-react";

export function TopBar({ title, breadcrumb }: { title: string; breadcrumb?: string[] }) {
  const filters = useCommonFilterParams();
  const { data: overview } = useOverview(filters);

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border dark:border-border-dark bg-panel/80 dark:bg-panel-dark/80 backdrop-blur-md px-6">
      <div>
        {breadcrumb && breadcrumb.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-0.5">
            {breadcrumb.map((b, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span>/</span>}
                {b}
              </span>
            ))}
          </div>
        )}
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-50">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {overview?.asOfDate && (
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CircleDot className="h-3 w-3" />
            As of {formatDate(overview.asOfDate)}
          </div>
        )}
        <DateRangePicker />
        <PortfolioMultiSelect />
        <ThemeToggle />
      </div>
    </header>
  );
}
