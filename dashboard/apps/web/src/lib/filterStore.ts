import { create } from "zustand";
import type { AssetClassKey } from "./types";

interface FilterState {
  assetClass: AssetClassKey | null; // null = all asset classes (cross-asset views)
  portfolioIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
  dimensionFilters: Record<string, string>; // e.g. { region: "Asia Pacific" }

  setAssetClass: (assetClass: AssetClassKey | null) => void;
  setPortfolioIds: (ids: string[]) => void;
  setDateRange: (from: string | null, to: string | null) => void;
  setDimensionFilter: (field: string, value: string) => void;
  clearDimensionFilters: () => void;
  resetAll: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  assetClass: null,
  portfolioIds: [],
  dateFrom: null,
  dateTo: null,
  dimensionFilters: {},

  setAssetClass: (assetClass) => set({ assetClass, dimensionFilters: {} }),
  setPortfolioIds: (portfolioIds) => set({ portfolioIds }),
  setDateRange: (dateFrom, dateTo) => set({ dateFrom, dateTo }),
  setDimensionFilter: (field, value) =>
    set((state) => ({
      dimensionFilters: value
        ? { ...state.dimensionFilters, [field]: value }
        : Object.fromEntries(Object.entries(state.dimensionFilters).filter(([k]) => k !== field)),
    })),
  clearDimensionFilters: () => set({ dimensionFilters: {} }),
  resetAll: () => set({ assetClass: null, portfolioIds: [], dateFrom: null, dateTo: null, dimensionFilters: {} }),
}));

// Compare tray: entities selected for cross-asset comparison (Phase 2 workspace,
// but the tray itself is cheap to build now and used by row "add to compare" actions).
interface CompareItem {
  assetId: string;
  assetName: string;
  assetClass: AssetClassKey;
}

interface CompareState {
  items: CompareItem[];
  add: (item: CompareItem) => void;
  remove: (assetId: string) => void;
  clear: () => void;
}

export const useCompareStore = create<CompareState>((set) => ({
  items: [],
  add: (item) =>
    set((state) => (state.items.some((i) => i.assetId === item.assetId) ? state : { items: [...state.items, item] })),
  remove: (assetId) => set((state) => ({ items: state.items.filter((i) => i.assetId !== assetId) })),
  clear: () => set({ items: [] }),
}));
