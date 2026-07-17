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
    <div className="inline-flex items-center gap-1 rounded-xl bg-gray-100 dark:bg-white/[0.05] p-1">
      {ASSET_CLASS_ORDER.map((key) => {
        const meta = ASSET_CLASS_META[key];
        const Icon = meta.icon;
        const active = value === key;
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={clsx(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
              active
                ? "bg-white dark:bg-panel-dark shadow-sm text-gray-900 dark:text-gray-50"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200",
            )}
          >
            <Icon className="h-3.5 w-3.5" style={{ color: active ? meta.color : undefined }} />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
