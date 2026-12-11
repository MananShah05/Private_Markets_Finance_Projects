"use client";

import clsx from "clsx";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import type { AssetClassKey } from "@/lib/types";

interface AssetClassTabsProps {
  value: AssetClassKey;
  onChange: (key: AssetClassKey) => void;
}

export function AssetClassTabs({ value, onChange }: AssetClassTabsProps) {
  return (
    <div role="group" aria-label="Asset class" className="grid w-full grid-cols-2 items-center gap-1 rounded-xl border border-border bg-slate-100 p-1 dark:border-border-dark dark:bg-slate-900/60 sm:inline-flex sm:w-auto sm:flex-wrap">
      {ASSET_CLASS_ORDER.map((key) => {
        const meta = ASSET_CLASS_META[key];
        const Icon = meta.icon;
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={clsx(
              "flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors sm:px-3",
              active
                ? "bg-white dark:bg-panel-dark text-slate-900 dark:text-white shadow-sm border border-border/80 dark:border-border-dark/80"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200",
            )}
          >
            <Icon className="h-3.5 w-3.5 transition-colors" style={{ color: active ? meta.color : "#94A3B8" }} />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
