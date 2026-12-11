"use client";

import { Briefcase } from "lucide-react";
import { usePortfolios } from "@/lib/queries";
import { useFilterStore } from "@/lib/filterStore";
import { FilterPopover } from "./FilterPopover";

export function PortfolioMultiSelect() {
  const { data: portfolios, isPending, isError, refetch } = usePortfolios();
  const { portfolioIds, setPortfolioIds } = useFilterStore();

  const label =
    portfolioIds.length === 0
      ? "All portfolios"
      : portfolioIds.length === 1
        ? portfolios?.find((portfolio) => portfolio.id === portfolioIds[0])?.name ?? "1 portfolio"
        : portfolioIds.length + " portfolios";

  return (
    <FilterPopover label={label} icon={Briefcase}>
      {() => <fieldset className="min-w-0">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">Portfolios</legend>
        {isPending && <p role="status" className="py-2 text-xs text-slate-500 dark:text-slate-400">Loading portfolios…</p>}
        {isError && !portfolios && (
          <button type="button" onClick={() => void refetch()} className="py-2 text-xs font-semibold text-brand-cobalt hover:underline dark:text-marsh-sky">Retry loading portfolios</button>
        )}
        {portfolios?.length === 0 && <p className="py-2 text-xs text-slate-500 dark:text-slate-400">No portfolios available.</p>}
        {portfolios?.map(({ id, name }) => (
          <label key={id} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5">
            <input
              type="checkbox"
              checked={portfolioIds.includes(id)}
              onChange={(event) => {
                setPortfolioIds(event.target.checked ? [...portfolioIds, id] : portfolioIds.filter((selected) => selected !== id));
              }}
              className="h-4 w-4 shrink-0 accent-brand-cobalt dark:accent-marsh-sky"
            />
            <span>{name}</span>
          </label>
        ))}
        {portfolioIds.length > 0 && (
          <button type="button" onClick={() => setPortfolioIds([])} className="mt-2 text-xs font-semibold text-brand-cobalt hover:underline dark:text-marsh-sky">
            Clear selection
          </button>
        )}
      </fieldset>}
    </FilterPopover>
  );
}
