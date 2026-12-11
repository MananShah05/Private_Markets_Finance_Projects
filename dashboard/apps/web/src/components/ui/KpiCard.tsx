"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

interface KpiCardProps {
  label: string;
  value: number;
  format?: (n: number) => string;
  delta?: number; // percentage-point or absolute delta; positive = up
  deltaLabel?: string;
  icon?: LucideIcon;
  accentColor?: string;
}

export function KpiCard({ label, value, format, delta, deltaLabel, icon: Icon, accentColor }: KpiCardProps) {
  const isPositive = (delta ?? 0) >= 0;
  const accent = accentColor ?? "#002D72";

  return (
    <div
      className="min-w-0 rounded-xl border border-border bg-panel p-3 shadow-card dark:border-border-dark dark:bg-panel-dark sm:p-4"
    >
      <div className="flex min-h-8 items-center gap-2">
        {Icon && (
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--metric-accent)] dark:text-slate-100 sm:h-8 sm:w-8"
            style={{
              backgroundColor: `${accent}14`,
              "--metric-accent": accent,
            } as React.CSSProperties}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
        <p className="text-xs font-semibold leading-tight text-slate-600 dark:text-slate-300">{label}</p>
      </div>
      <p className="mt-2.5 break-words font-serif text-2xl font-semibold leading-tight tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-[2rem]">
        <AnimatedNumber value={value} format={format} />
      </p>
      {delta !== undefined && (
        <div
          className={clsx(
            "mt-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
            isPositive
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400",
          )}
        >
          {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(delta).toFixed(2)}
          {deltaLabel ?? "%"}
        </div>
      )}
    </div>
  );
}
