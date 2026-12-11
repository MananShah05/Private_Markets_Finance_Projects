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
    <div className="inline-flex items-center gap-1 rounded-2xl bg-slate-100 dark:bg-slate-900/60 p-1.5 border border-border dark:border-border-dark">
      {ASSET_CLASS_ORDER.map((key) => {
        const meta = ASSET_CLASS_META[key];
        const Icon = meta.icon;
        const active = value === key;
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={clsx(
              "flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all duration-150",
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
