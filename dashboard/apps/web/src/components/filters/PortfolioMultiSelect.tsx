"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import clsx from "clsx";
import { usePortfolios } from "@/lib/queries";
import { useFilterStore } from "@/lib/filterStore";

export function PortfolioMultiSelect() {
  const { data: portfolios } = usePortfolios();
  const { portfolioIds, setPortfolioIds } = useFilterStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function toggle(id: string) {
    setPortfolioIds(portfolioIds.includes(id) ? portfolioIds.filter((p) => p !== id) : [...portfolioIds, id]);
  }

  const label =
    portfolioIds.length === 0
      ? "All Portfolios"
      : portfolioIds.length === 1
        ? portfolios?.find((p) => p.id === portfolioIds[0])?.name ?? "1 Portfolio"
        : `${portfolioIds.length} Portfolios`;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-border dark:border-border-dark px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors min-w-[160px]"
      >
        <span className="truncate flex-1 text-left">{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-gray-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-20 mt-1.5 w-56 rounded-xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark shadow-cardHover p-1.5 max-h-72 overflow-y-auto scrollbar-thin">
          {portfolioIds.length > 0 && (
            <button
              onClick={() => setPortfolioIds([])}
              className="w-full text-left px-2.5 py-1.5 text-xs text-accent hover:bg-accent-soft dark:hover:bg-accent/10 rounded-md font-medium mb-1"
            >
              Clear selection
            </button>
          )}
          {portfolios?.map((p) => {
            const checked = portfolioIds.includes(p.id);
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/[0.04]"
              >
                <span
                  className={clsx(
                    "flex h-4 w-4 items-center justify-center rounded border",
                    checked ? "bg-accent border-accent" : "border-gray-300 dark:border-gray-600",
                  )}
                >
                  {checked && <Check className="h-3 w-3 text-white" />}
                </span>
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
