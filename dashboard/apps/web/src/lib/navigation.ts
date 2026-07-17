import {
  LayoutDashboard,
  Layers,
  Search,
  ListTree,
  LineChart,
  ScatterChart,
  UploadCloud,
  ShieldCheck,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/portfolio", label: "Portfolio Intelligence", icon: Layers },
  { href: "/explorer", label: "Asset Class Explorer", icon: Search },
  { href: "/drilldown", label: "Drilldown Analyzer", icon: ListTree },
  { href: "/trend", label: "Trend & Performance", icon: LineChart },
  { href: "/risk-return", label: "Risk & Return", icon: ScatterChart },
  { href: "/ingestion", label: "Ingestion Monitor", icon: UploadCloud },
  { href: "/data-quality", label: "Data Quality View", icon: ShieldCheck },
] as const;
