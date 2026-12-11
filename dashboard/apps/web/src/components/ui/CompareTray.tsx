"use client";

import { useRouter } from "next/navigation";
import { X, GitCompareArrows, BarChart3 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCompareStore } from "@/lib/filterStore";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { useAssetHistory } from "@/lib/queries";
import { formatCurrency, formatPercent } from "@/lib/format";

function CompareKpiRow({
  label,
  values,
  format,
  highlight,
}: {
  label: string;
  values: (number | null)[];
  format: (v: number) => string;
  highlight?: "max" | "min";
}) {
  const nums = values.map((v) => (v === null ? null : v));
  const best = nums.reduce<number | null>(
    (acc, v) => (v === null ? acc : acc === null ? v : highlight === "max" ? Math.max(acc, v) : Math.min(acc, v)),
    null,
  );

  return (
    <tr className="border-t border-border dark:border-border-dark">
      <td className="py-1.5 pr-3 text-xs text-gray-500 dark:text-gray-400 font-medium whitespace-nowrap">{label}</td>
      {values.map((v, i) => (
        <td
          key={i}
          className="py-1.5 px-2 text-xs tabular-nums text-right font-semibold"
          style={v !== null && v === best ? { color: highlight === "max" ? "#059669" : "#D97706" } : {}}
        >
          {v === null ? "—" : format(v)}
        </td>
      ))}
    </tr>
  );
}

function CompareCell({ assetId }: { assetId: string }) {
  const { data } = useAssetHistory(assetId);
  return <span className="text-xs text-gray-500">{data ? `${data.history.length} pts` : "…"}</span>;
}

export function CompareTray() {
  const router = useRouter();
  const { items, remove, clear } = useCompareStore();

  if (items.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="compare-tray"
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 w-[min(96vw,900px)]"
      >
        <div className="rounded-2xl border border-border dark:border-border-dark bg-panel/95 dark:bg-panel-dark/95 backdrop-blur-md shadow-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">
                Comparing {items.length} asset{items.length > 1 ? "s" : ""}
              </span>
            </div>
            <button
              onClick={clear}
              className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            {items.map((item) => {
              const meta = ASSET_CLASS_META[item.assetClass];
              return (
                <div
                  key={item.assetId}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{ backgroundColor: `${meta.color}1A`, color: meta.color }}
                >
                  {item.assetName}
                  <button onClick={() => remove(item.assetId)} aria-label="Remove">
                    <X className="h-3 w-3 opacity-60 hover:opacity-100" />
                  </button>
                </div>
              );
            })}
          </div>

          {items.length >= 2 && (
            <button
              onClick={() => router.push(`/drilldown?assetId=${items[0].assetId}`)}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent/90 transition-colors"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Drilldown first asset
            </button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
