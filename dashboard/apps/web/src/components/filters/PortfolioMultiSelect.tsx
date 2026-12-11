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
        className="flex h-9 items-center gap-2 rounded-xl border border-border dark:border-border-dark bg-slate-50/70 dark:bg-slate-900/50 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors min-w-[152px]"
      >
        <span className="truncate flex-1 text-left">{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1.5 w-60 rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark shadow-cardHover p-1.5 max-h-72 overflow-y-auto scrollbar-thin">
          {portfolioIds.length > 0 && (
            <button
              onClick={() => setPortfolioIds([])}
              className="w-full text-left px-2.5 py-1.5 text-xs text-brand-cobalt dark:text-brand-azure hover:bg-accent-soft dark:hover:bg-accent/10 rounded-lg font-semibold mb-1"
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
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
              >
                <span
                  className={clsx(
                    "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                    checked ? "bg-brand-cobalt border-brand-cobalt" : "border-slate-300 dark:border-slate-600",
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
