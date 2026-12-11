"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
import { useIngestionJobs } from "@/lib/queries";
import type { IngestionJob } from "@/lib/types";

const IN_PROGRESS_STATUSES = new Set(["RECEIVED", "PARSING", "VALIDATING", "STAGED", "COMMITTING"]);

function hasActiveIngestionJob(jobs: IngestionJob[]) {
  return jobs.some((job) => IN_PROGRESS_STATUSES.has(job.status));
}

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { data: hasActiveJob = false } = useIngestionJobs(hasActiveIngestionJob);

  return (
    <aside
      className={clsx(
        "flex h-screen shrink-0 flex-col border-r border-slate-200 dark:border-[#172759] bg-white dark:bg-[#040D2E] transition-all duration-200 shadow-sm z-20 select-none",
        collapsed ? "w-[60px] sm:w-[70px]" : "w-[60px] sm:w-64",
      )}
    >
      {/* ── MARSH Header Brand Bar ────────────────────────────────────────── */}
      <Link
        href="/"
        className={clsx(
          "relative flex h-[4.25rem] items-center border-b border-white/10 bg-[#000F47] text-white transition-all",
          collapsed ? "justify-center px-2" : "gap-3 px-5",
        )}
        title="MARSH Alternatives Analytics"
      >
        {collapsed ? (
          <Image
            src="/marsh-mark-white.png"
            alt="MARSH"
            width={28}
            height={29}
            priority
            className="h-6 w-auto object-contain"
          />
        ) : (
          <>
            <Image
              src="/marsh-mark-white.png"
              alt="MARSH"
              width={26}
              height={27}
              priority
              className="sm:hidden h-6 w-auto object-contain"
            />
            <div className="hidden sm:flex flex-col">
              <Image
                src="/marsh-logo-white.png"
                alt="MARSH"
                width={126}
                height={30}
                priority
                className="h-[22px] w-auto object-contain object-left"
              />
              <span className="text-[10px] font-semibold text-[#60B4FF] uppercase tracking-[0.16em] mt-1.5 truncate">
                Alternatives Analytics
              </span>
            </div>
          </>
        )}
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#60B4FF] via-[#00A3E0] to-transparent opacity-85" />
      </Link>

      {/* ── Navigation Links ──────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-2.5 space-y-1">
        {!collapsed && (
          <div className="hidden sm:block px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
            Workspace
          </div>
        )}
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          const showBadge = item.href === "/ingestion" && hasActiveJob;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold tracking-wide transition-all duration-150",
                active
                  ? "bg-gradient-to-r from-[#000F47] to-[#002D72] text-white shadow-sm shadow-[#000F47]/25"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/[0.06] hover:text-[#000F47] dark:hover:text-white",
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#60B4FF]" />
              )}
              <span className="relative shrink-0">
                <Icon
                  className={clsx(
                    "h-4 w-4 transition-colors",
                    active ? "text-[#60B4FF]" : "text-slate-400 dark:text-slate-400 group-hover:text-[#002D72] dark:group-hover:text-white",
                  )}
                />
                {showBadge && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse-fast ring-2 ring-white dark:ring-[#040D2E]" />
                )}
              </span>
              {!collapsed && <span className="hidden truncate sm:inline">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* ── Collapse Toggle Button ────────────────────────────────────────── */}
      <button
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={() => setCollapsed((c) => !c)}
        className="hidden sm:flex items-center justify-center gap-2 border-t border-slate-200/80 dark:border-[#172759] py-3 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-white/[0.04] hover:text-[#000F47] dark:hover:text-white transition-colors"
      >
        {collapsed ? (
          <ChevronsRight className="h-4 w-4" />
        ) : (
          <>
            <ChevronsLeft className="h-4 w-4" />
            <span>Collapse</span>
          </>
        )}
      </button>
    </aside>
  );
}
