"use client";

import { motion } from "framer-motion";

interface ChartCardProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export function ChartCard({ title, subtitle, children, action }: ChartCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-border/80 dark:border-border-dark/80 bg-panel dark:bg-panel-dark p-5 shadow-card hover:border-slate-300/80 dark:hover:border-slate-700/80 transition-colors"
    >
      <div className="mb-4 flex items-start justify-between gap-3 pb-3 border-b border-border/60 dark:border-border-dark/60">
        <div>
          <h3 className="font-serif text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h3>
          {subtitle && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</div>}
        </div>
        {action}
      </div>
      {children}
    </motion.div>
  );
}
