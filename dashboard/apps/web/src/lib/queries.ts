import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type CommonFilterParams } from "./api";
import { useFilterStore } from "./filterStore";

/** Reads the shared Zustand filter slice and shapes it into the API's common filter params. */
export function useCommonFilterParams(overrideAssetClass?: string | null): CommonFilterParams {
  const { assetClass, portfolioIds, dateFrom, dateTo } = useFilterStore();
  return {
    assetClass: overrideAssetClass !== undefined ? overrideAssetClass ?? undefined : assetClass ?? undefined,
    portfolioIds: portfolioIds.length ? portfolioIds : undefined,
    dateFrom: dateFrom ?? undefined,
    dateTo: dateTo ?? undefined,
  };
}

export function usePortfolios() {
  return useQuery({ queryKey: ["portfolios"], queryFn: api.portfolios });
}

export function useAssetClasses() {
  return useQuery({ queryKey: ["asset-classes"], queryFn: api.assetClasses });
}

export function useOverview(filters: CommonFilterParams) {
  return useQuery({
    queryKey: ["overview", filters],
    queryFn: () => api.overview(filters),
    placeholderData: keepPreviousData,
  });
}

export function useTrend(filters: CommonFilterParams) {
  return useQuery({
    queryKey: ["trend", filters],
    queryFn: () => api.trend(filters),
    placeholderData: keepPreviousData,
  });
}

export function useRiskReturn(filters: CommonFilterParams) {
  return useQuery({
    queryKey: ["risk-return", filters],
    queryFn: () => api.riskReturn(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAssets(filters: CommonFilterParams, dimFilters?: Record<string, string>) {
  return useQuery({
    queryKey: ["assets", filters, dimFilters],
    queryFn: () => api.assets(filters, dimFilters),
    enabled: !!filters.assetClass,
    placeholderData: keepPreviousData,
  });
}

export function useDimensionOptions(assetClass: string | null | undefined) {
  return useQuery({
    queryKey: ["dimension-options", assetClass],
    queryFn: () => api.dimensionOptions(assetClass as string),
    enabled: !!assetClass,
  });
}

export function useAssetHistory(assetId: string | null) {
  return useQuery({
    queryKey: ["asset-history", assetId],
    queryFn: () => api.assetHistory(assetId as string),
    enabled: !!assetId,
  });
}

export function useIngestionJobs() {
  return useQuery({
    queryKey: ["ingestion-jobs"],
    queryFn: api.ingestionJobs,
    refetchInterval: 4000, // Phase-1 polling substitute for SSE/WebSocket push
  });
}

export function useIngestionJobErrors(jobId: string | null) {
  return useQuery({
    queryKey: ["ingestion-job-errors", jobId],
    queryFn: () => api.ingestionJobErrors(jobId as string),
    enabled: !!jobId,
  });
}

export function useDataQualitySummary() {
  return useQuery({ queryKey: ["data-quality-summary"], queryFn: api.dataQualitySummary });
}
