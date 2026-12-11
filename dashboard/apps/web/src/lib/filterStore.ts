import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AssetClassKey } from "./types";

interface FilterState {
  assetClass: AssetClassKey | null; // null = all asset classes (cross-asset views)
  portfolioIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
  dimensionFilters: Record<string, string>; // e.g. { region: "Asia Pacific" }
  search: string;
  page: number;
  pageSize: number;

  setAssetClass: (assetClass: AssetClassKey | null) => void;
  setPortfolioIds: (ids: string[]) => void;
  setDateRange: (from: string | null, to: string | null) => void;
  setDimensionFilter: (field: string, value: string) => void;
  clearDimensionFilters: () => void;
  setSearch: (q: string) => void;
  setPage: (page: number) => void;
  resetAll: () => void;
  hasActiveFilters: () => boolean;
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      assetClass: null,
      portfolioIds: [],
      dateFrom: null,
      dateTo: null,
      dimensionFilters: {},
      search: "",
      page: 0,
      pageSize: 200,

      setAssetClass: (assetClass) => set((state) =>
        state.assetClass === assetClass ? state : { assetClass, dimensionFilters: {}, page: 0 },
      ),
      setPortfolioIds: (portfolioIds) => set({ portfolioIds, page: 0 }),
      setDateRange: (dateFrom, dateTo) => set({ dateFrom, dateTo, page: 0 }),
      setDimensionFilter: (field, value) =>
        set((state) => ({
          dimensionFilters: value
            ? { ...state.dimensionFilters, [field]: value }
            : Object.fromEntries(Object.entries(state.dimensionFilters).filter(([k]) => k !== field)),
          page: 0,
        })),
      clearDimensionFilters: () => set({ dimensionFilters: {}, page: 0 }),
      setSearch: (search) => set({ search, page: 0 }),
      setPage: (page) => set({ page }),
      resetAll: () =>
        set({ assetClass: null, portfolioIds: [], dateFrom: null, dateTo: null, dimensionFilters: {}, search: "", page: 0 }),

      hasActiveFilters: () => {
        const s = get();
        return (
          s.portfolioIds.length > 0 ||
          s.dateFrom !== null ||
          s.dateTo !== null ||
          Object.keys(s.dimensionFilters).length > 0 ||
          s.search !== ""
        );
      },
    }),
    {
      name: "alt-dashboard-filters",      // sessionStorage key
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        // Persist filter values only — not actions
        assetClass: state.assetClass,
        portfolioIds: state.portfolioIds,
        dateFrom: state.dateFrom,
        dateTo: state.dateTo,
        dimensionFilters: state.dimensionFilters,
        search: state.search,
        pageSize: state.pageSize,
      }),
    },
  ),
);

// ── Compare Tray ────────────────────────────────────────────────────────────

export interface CompareItem {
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
