import type {
  AssetClassOption,
  AssetHistoryResponse,
  AssetRow,
  DataQualitySummary,
  IngestionJob,
  IngestionRowErrorItem,
  OverviewResponse,
  Portfolio,
  RiskReturnPoint,
  TrendPoint,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface CommonFilterParams {
  assetClass?: string;
  portfolioIds?: string[];
  dateFrom?: string;
  dateTo?: string;
}

function buildQuery(params: Record<string, string | string[] | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(","));
    } else if (value !== "") {
      search.set(key, value);
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail ?? detail;
    } catch {
      // ignore parse failure, fall back to statusText
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

function filterQuery(filters: CommonFilterParams): string {
  return buildQuery({
    assetClass: filters.assetClass,
    portfolioIds: filters.portfolioIds,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });
}

export const api = {
  health: () => request<{ ok: boolean }>("/api/health"),

  portfolios: () => request<Portfolio[]>("/api/filters/portfolios"),

  assetClasses: () => request<AssetClassOption[]>("/api/filters/asset-classes"),

  dimensionOptions: (assetClass: string) =>
    request<Record<string, string[]>>(`/api/filters/dimension-options?assetClass=${assetClass}`),

  overview: (filters: CommonFilterParams) =>
    request<OverviewResponse>(`/api/aggregates/overview${filterQuery(filters)}`),

  trend: (filters: CommonFilterParams) =>
    request<TrendPoint[]>(`/api/aggregates/trend${filterQuery(filters)}`),

  riskReturn: (filters: CommonFilterParams) =>
    request<RiskReturnPoint[]>(`/api/aggregates/risk-return${filterQuery(filters)}`),

  assets: (filters: CommonFilterParams, dimFilters?: Record<string, string>) => {
    const base = filterQuery(filters);
    const dimParams = dimFilters
      ? Object.entries(dimFilters)
          .filter(([, v]) => v)
          .map(([k, v]) => `dim.${k}=${encodeURIComponent(v)}`)
          .join("&")
      : "";
    if (!dimParams) return request<AssetRow[]>(`/api/assets${base}`);
    const sep = base ? "&" : "?";
    return request<AssetRow[]>(`/api/assets${base}${sep}${dimParams}`);
  },

  assetHistory: (assetId: string) => request<AssetHistoryResponse>(`/api/assets/${assetId}/history`),

  ingestionJobs: () => request<IngestionJob[]>("/api/ingestion/jobs"),

  ingestionJob: (jobId: string) => request<IngestionJob>(`/api/ingestion/jobs/${jobId}`),

  ingestionJobErrors: (jobId: string) =>
    request<IngestionRowErrorItem[]>(`/api/ingestion/jobs/${jobId}/errors`),

  uploadFile: async (assetClassSlug: string, file: File): Promise<{ jobId: string; status: string }> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_URL}/api/ingestion/upload?assetClass=${assetClassSlug}`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail = body.detail ?? detail;
      } catch {
        // ignore
      }
      throw new Error(detail);
    }
    return res.json();
  },

  dataQualitySummary: () => request<DataQualitySummary>("/api/data-quality/summary"),
};
