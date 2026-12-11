"use client";

interface ChartCardProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export function ChartCard({ title, subtitle, children, action }: ChartCardProps) {
  return (
    <section
      className="min-w-0 rounded-2xl border border-border bg-panel p-4 shadow-card dark:border-border-dark dark:bg-panel-dark sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-border/70 pb-3 dark:border-border-dark">
        <div>
          <h2 className="font-sans text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
            {title}
          </h2>
          {subtitle && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</div>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
