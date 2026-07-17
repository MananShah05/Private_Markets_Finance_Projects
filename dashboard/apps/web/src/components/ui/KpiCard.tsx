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

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark p-5 shadow-card hover:shadow-cardHover transition-shadow"
    >
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
        {Icon && (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: accentColor ? `${accentColor}1A` : "#EEF2FF" }}
          >
            <Icon className="h-4 w-4" style={{ color: accentColor ?? "#4F46E5" }} />
          </div>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        <AnimatedNumber value={value} format={format} />
      </p>
      {delta !== undefined && (
        <div
          className={clsx(
            "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
            isPositive
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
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
