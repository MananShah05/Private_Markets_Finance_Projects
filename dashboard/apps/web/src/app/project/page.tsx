"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Database, FileSpreadsheet, LineChart, ShieldCheck } from "lucide-react";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import { useOverview } from "@/lib/queries";
import { formatCurrency } from "@/lib/format";

const stages = [
  { title: "Upload an Excel workbook", icon: FileSpreadsheet, detail: "Choose an asset class or use automatic detection to match the workbook to a schema.", href: "/ingestion", action: "Ingestion Monitor" },
  { title: "Validate the rows", icon: ShieldCheck, detail: "Check workbook columns and row values. Inspect errors by job, column and error code.", href: "/data-quality", action: "Data Quality View" },
  { title: "Store dated holdings", icon: Database, detail: "Accepted rows become dated holdings linked to portfolios and assets. Class-specific attributes support filtering and drilldown.", href: "/explorer", action: "Asset Class Explorer" },
  { title: "Analyze the portfolio", icon: LineChart, detail: "FastAPI aggregates the stored holdings. The React views show allocation, contribution, concentration and changes over time.", href: "/portfolio", action: "Portfolio Intelligence" },
];

const exampleValues = [42, 28, 18, 12];
const demoAllocation = ASSET_CLASS_ORDER.map((assetClass, index) => ({
  assetClass,
  label: ASSET_CLASS_META[assetClass].label,
  marketValue: exampleValues[index] * 1_000_000,
  weightPct: exampleValues[index],
}));

export default function ProjectWalkthrough() {
  const [mode, setMode] = useState<"example" | "live">("example");
  const { data, isPending, isError, refetch } = useOverview({}, mode === "live");
  const allocation = mode === "example" ? demoAllocation : data?.allocationByAssetClass ?? [];
  const totalValue = mode === "example" ? 100_000_000 : data?.totalMarketValue;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 text-slate-900 dark:text-slate-100 sm:p-7">
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#000F47] via-[#04185E] to-[#002D72] px-6 py-9 text-white shadow-card sm:px-10 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Image
            src="/marsh-logo-white.png"
            alt="MARSH"
            width={154}
            height={37}
            priority
            className="h-7 w-auto object-contain"
          />
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#60B4FF]">
            DJSCE · On-the-job training project
          </span>
        </div>
        <h1 className="mt-6 max-w-3xl font-serif text-3xl font-semibold tracking-tight sm:text-5xl">Private Markets Portfolio Analytics</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          Portfolio data arrives in separate Excel workbooks with different fields for each asset class.
          This project validates those workbooks and brings dated holdings into a common dashboard for portfolio analysis.
        </p>
        <p className="mt-5 text-sm text-slate-300">Manan Shah · Final-year B.Tech Information Technology</p>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#00A3E0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#60B4FF] hover:text-[#000F47] transition-colors">
          Open analytics dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-border/80 bg-panel p-5 shadow-card dark:border-border-dark/80 dark:bg-panel-dark sm:p-6">
          <h2 className="font-serif text-2xl font-semibold tracking-tight">From Excel to analytics</h2>
          <ol className="mt-4 divide-y divide-border/70 dark:divide-border-dark/70">
            {stages.map(({ title, icon: Icon, detail, href, action }) => (
              <li key={href} className="flex gap-3 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{detail}</p>
                  <Link href={href} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-sky-800 hover:underline dark:text-sky-300">
                    {action} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-border/80 bg-panel p-5 shadow-card dark:border-border-dark/80 dark:bg-panel-dark sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold tracking-tight">Portfolio snapshot</h2>
            <div role="group" aria-label="Snapshot source" className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(["example", "live"] as const).map((source) => (
                <button key={source} type="button" aria-pressed={mode === source} onClick={() => setMode(source)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${mode === source ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-600 dark:text-slate-300"}`}>
                  {source === "example" ? "Example" : "Live data"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 text-sm text-slate-600 dark:text-slate-300" aria-live="polite">
            {mode === "example" && <p>Illustrative values across the four supported asset classes.</p>}
            {mode === "live" && isPending && <p>Loading the latest portfolio snapshot…</p>}
            {mode === "live" && isError && (
              <p>Couldn’t load the portfolio API. <button type="button" onClick={() => void refetch()} className="font-semibold underline">Retry</button></p>
            )}
            {mode === "live" && !isError && data && (
              <p>{data.asOfDate ? `Latest reporting date · ${data.asOfDate}` : "There are no holdings in the connected database yet."}</p>
            )}
          </div>
          {(mode === "example" || (!isError && data?.asOfDate)) && totalValue !== undefined && (
            <>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total market value</p>
              <p className="mt-1 font-serif text-3xl font-semibold tracking-tight tabular-nums">{formatCurrency(totalValue, { compact: true })}</p>
              <ul className="mt-5 space-y-4">
                {allocation.map((row) => (
                  <li key={row.assetClass}>
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span>{row.label}</span>
                      <span className="font-semibold tabular-nums">{row.weightPct.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, row.weightPct))}%`, background: ASSET_CLASS_META[row.assetClass].color }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-5 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
            Allocation is each asset class’s share of market value. The live snapshot uses holdings reported on the latest available date. A class without holdings on that date is absent from the snapshot.
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-border/80 bg-panel p-5 shadow-card dark:border-border-dark/80 dark:bg-panel-dark sm:p-6">
        <h2 className="font-serif text-2xl font-semibold tracking-tight">How to interpret the results</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Snapshot return and risk contributions sum the corresponding holding-level fields from the workbooks. The trend view repeats that aggregation for each reporting date. Use ingestion errors and reporting-date coverage to check the underlying data before comparing portfolios.
        </p>
        <Link href="/trend" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-800 hover:underline dark:text-sky-300">
          View historical trends <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
