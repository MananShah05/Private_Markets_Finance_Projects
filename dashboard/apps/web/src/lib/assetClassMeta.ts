import type { AssetClassKey } from "./types";
import { Building2, Landmark, Wrench, TrendingUp } from "lucide-react";

export const ASSET_CLASS_META: Record<
  AssetClassKey,
  { label: string; slug: string; color: string; softColor: string; icon: typeof Building2 }
> = {
  REAL_ESTATE: {
    label: "Real Estate",
    slug: "real-estate",
    color: "#0D9488",
    softColor: "#CCFBF1",
    icon: Building2,
  },
  PRIVATE_EQUITY: {
    label: "Private Equity",
    slug: "private-equity",
    color: "#4F46E5",
    softColor: "#E0E7FF",
    icon: TrendingUp,
  },
  PRIVATE_DEBT: {
    label: "Private Debt",
    slug: "private-debt",
    color: "#D97706",
    softColor: "#FEF3C7",
    icon: Landmark,
  },
  INFRASTRUCTURE: {
    label: "Infrastructure",
    slug: "infrastructure",
    color: "#7C3AED",
    softColor: "#EDE9FE",
    icon: Wrench,
  },
};

export const ASSET_CLASS_ORDER: AssetClassKey[] = [
  "REAL_ESTATE",
  "PRIVATE_EQUITY",
  "PRIVATE_DEBT",
  "INFRASTRUCTURE",
];
