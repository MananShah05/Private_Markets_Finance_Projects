"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import clsx from "clsx";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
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
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const mobileOpen = menuPath === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);
  const { data: hasActiveJob = false } = useIngestionJobs(hasActiveIngestionJob);

  function renderLinks(compact = false) {
    return NAV_ITEMS.map(({ href, label, icon: Icon }) => {
      const active = pathname === href || (pathname === "/drilldown" && href === "/explorer");
      const showStatus = href === "/ingestion" && hasActiveJob;

      return (
        <Link
          key={href}
          href={href}
          title={compact ? label : undefined}
          aria-label={showStatus ? label + ", ingestion in progress" : label}
          aria-current={active ? "page" : undefined}
          onClick={() => setMenuPath(null)}
          className={clsx(
            "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-sky-300",
            compact && "justify-center px-0",
            active
              ? "bg-[#183361] text-white ring-1 ring-inset ring-sky-300/20"
              : "text-slate-300 hover:bg-white/10 hover:text-white",
          )}
        >
          <span className="relative shrink-0">
            <Icon aria-hidden="true" className={clsx("h-[17px] w-[17px]", active ? "text-sky-300" : "text-slate-400")} />
            {showStatus && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#081735]" />}
          </span>
          {!compact && <span className="truncate">{label}</span>}
        </Link>
      );
    });
  }

  return (
    <>
      <aside
        className={clsx(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[#1a2e54] bg-[#081735] text-white md:flex",
          collapsed ? "w-[4.5rem]" : "w-[14.5rem]",
        )}
      >
        <Link href="/" aria-label="MARSH Private Markets home" className={clsx("flex h-20 shrink-0 items-center border-b border-white/10 focus-visible:outline-sky-300", collapsed ? "justify-center" : "px-6")}>
          <Image
            src={collapsed ? "/marsh-mark-white.png" : "/marsh-logo-white.png"}
            alt="MARSH"
            width={collapsed ? 26 : 106}
            height={26}
            priority
            className="h-6 w-auto object-contain object-left"
          />
        </Link>
        <nav aria-label="Workspace" className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3 scrollbar-thin">
          {!collapsed && <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Private Markets</p>}
          {renderLinks(collapsed)}
        </nav>
        <div className={clsx("m-3 flex shrink-0 gap-2", collapsed ? "flex-col items-center" : "items-center")}>
          <ThemeToggle />
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
            className="flex h-10 min-w-10 flex-1 items-center justify-center gap-2 rounded-lg border border-white/20 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-sky-300"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /> Collapse sidebar</>}
          </button>
        </div>
      </aside>

      <div
        className="relative z-30 bg-[#081735] text-white md:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape" && mobileOpen) {
            setMenuPath(null);
            menuButton.current?.focus();
          }
        }}
      >
        <div className="flex min-h-16 items-center justify-between gap-4 px-4">
          <Link href="/" onClick={() => setMenuPath(null)} aria-label="MARSH Private Markets home" className="flex items-center gap-3 focus-visible:outline-sky-300">
            <Image src="/marsh-logo-white.png" alt="MARSH" width={90} height={22} priority className="h-5 w-auto" />
            <span className="border-l border-white/20 pl-3 text-xs font-medium text-slate-300">Private Markets</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <button
              ref={menuButton}
              type="button"
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuPath(mobileOpen ? null : pathname)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 hover:bg-white/10 focus-visible:outline-sky-300"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <nav id="mobile-navigation" aria-label="Workspace" hidden={!mobileOpen} className="space-y-1 border-t border-white/10 p-3">
          {renderLinks()}
        </nav>
      </div>
    </>
  );
}
