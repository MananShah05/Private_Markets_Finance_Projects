import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { IngestionJob } from "./types";
import { api, type CommonFilterParams } from "./api";
import { useFilterStore } from "./filterStore";

/** Reads the shared Zustand filter slice and shapes it into the API's common filter params. */
export function useCommonFilterParams(overrideAssetClass?: string | null): CommonFilterParams {
  const { assetClass, portfolioIds, dateFrom, dateTo, search } = useFilterStore();
  return {
    assetClass: overrideAssetClass !== undefined ? overrideAssetClass ?? undefined : assetClass ?? undefined,
    portfolioIds: portfolioIds.length ? portfolioIds : undefined,
    dateFrom: dateFrom ?? undefined,
    dateTo: dateTo ?? undefined,
    search: search || undefined,
  };
}

export function usePortfolios() {
  return useQuery({ queryKey: ["portfolios"], queryFn: api.portfolios, staleTime: 5 * 60 * 1000 });
}

export function useAssetClasses() {
  return useQuery({ queryKey: ["asset-classes"], queryFn: api.assetClasses, staleTime: 10 * 60 * 1000 });
}

export function useOverview(filters: CommonFilterParams, enabled = true) {
  return useQuery({
    queryKey: ["overview", filters],
    queryFn: () => api.overview(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useTrend(filters: CommonFilterParams, groupByClass = false) {
  return useQuery({
    queryKey: ["trend", filters, groupByClass],
    queryFn: () => api.trend(filters, groupByClass),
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
    queryKey: ["assets", filters, dimFilters] as const,
    queryFn: () => api.assets(filters, dimFilters),
    enabled: !!filters.assetClass,
    placeholderData: (previous, query) =>
      query?.queryKey[1].assetClass === filters.assetClass ? previous : undefined,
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

export function useAssetRevisions(assetId: string | null) {
  return useQuery({
    queryKey: ["asset-revisions", assetId],
    queryFn: () => api.assetRevisions(assetId as string),
    enabled: !!assetId,
  });
}

/** Keeps one ingestion feed active for the dashboard layout. */
export function useIngestionJobFeed() {
  const queryClient = useQueryClient();
  const [streamConnected, setStreamConnected] = useState(false);

  useEffect(() => {
    if (!("EventSource" in window)) return;

    const unsubscribe = api.subscribeToIngestionJobs(
      (jobs) => {
        queryClient.setQueryData(["ingestion-jobs"], jobs);
        setStreamConnected(true);
      },
      () => {
        unsubscribe();
        setStreamConnected(false);
      },
    );
    return unsubscribe;
  }, [queryClient]);

  useQuery({
    queryKey: ["ingestion-jobs"],
    queryFn: api.ingestionJobs,
    enabled: !streamConnected,
    refetchInterval: streamConnected ? false : 4000,
    staleTime: 4000,
  });
}

export function useIngestionJobs<T = IngestionJob[]>(select?: (jobs: IngestionJob[]) => T) {
  return useQuery({
    queryKey: ["ingestion-jobs"],
    queryFn: api.ingestionJobs,
    enabled: false,
    select,
  });
}

export function useDeleteIngestionJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => api.deleteIngestionJob(jobId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ingestion-jobs"] }),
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

// ── Analytics hooks ──────────────────────────────────────────────────────────

export function useDateRange() {
  return useQuery({
    queryKey: ["date-range"],
    queryFn: api.dateRange,
    staleTime: 5 * 60 * 1000, // 5 min — date bounds don't change often
  });
}

export function useAttribution(filters: CommonFilterParams, groupBy = "assetClass") {
  return useQuery({
    queryKey: ["attribution", filters, groupBy],
    queryFn: () => api.attribution(filters, groupBy),
    placeholderData: keepPreviousData,
  });
}

export function useConcentration(filters: CommonFilterParams, groupBy = "assetClass", topN = 5) {
  return useQuery({
    queryKey: ["concentration", filters, groupBy, topN],
    queryFn: () => api.concentration(filters, groupBy, topN),
    placeholderData: keepPreviousData,
  });
}
