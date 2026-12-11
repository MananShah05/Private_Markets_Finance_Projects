"use client";

import { motion } from "framer-motion";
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
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="relative overflow-hidden rounded-2xl border border-border/80 dark:border-border-dark/80 bg-panel dark:bg-panel-dark p-5 shadow-card hover:shadow-cardHover hover:border-slate-300/80 dark:hover:border-slate-700/80 transition-all"
    >
      <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: accent }} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
          {label}
        </p>
        {Icon && (
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: `${accent}14`,
              borderColor: `${accent}29`,
            }}
          >
            <Icon className="h-4 w-4" style={{ color: accent }} />
          </div>
        )}
      </div>
      <p className="mt-2.5 font-serif text-[1.75rem] leading-tight font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums">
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
    </motion.div>
  );
}
