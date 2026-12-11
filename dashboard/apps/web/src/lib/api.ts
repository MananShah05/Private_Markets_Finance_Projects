import type {
  AssetClassOption,
  AssetHistoryResponse,
  AssetRevisionPoint,
  AssetRow,
  AttributionRow,
  ConcentrationResult,
  DataQualitySummary,
  DateRangeResponse,
  IngestionJob,
  IngestionRowErrorItem,
  OverviewResponse,
  PaginatedAssets,
  Portfolio,
  RiskReturnPoint,
  TrendPoint,
} from "./types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");

export interface CommonFilterParams {
  assetClass?: string;
  portfolioIds?: string[];
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

function buildQuery(params: Record<string, string | string[] | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(","));
    } else if (value !== "") {
      search.set(key, String(value));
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
    search: filters.search,
    sortBy: filters.sortBy,
    sortDir: filters.sortDir,
    limit: filters.limit,
    offset: filters.offset,
  });
}

export const api = {
  health: () => request<{ ok: boolean }>("/api/health"),

  portfolios: () => request<Portfolio[]>("/api/filters/portfolios"),

  assetClasses: () => request<AssetClassOption[]>("/api/filters/asset-classes"),

  dimensionOptions: (assetClass: string) =>
    request<Record<string, string[]>>(
      `/api/filters/dimension-options${buildQuery({ assetClass })}`,
    ),

  overview: (filters: CommonFilterParams) =>
    request<OverviewResponse>(`/api/aggregates/overview${filterQuery(filters)}`),

  trend: (filters: CommonFilterParams, groupByClass = false) =>
    request<TrendPoint[]>(
      `/api/aggregates/trend${buildQuery({
        ...filters,
        groupByClass: groupByClass ? "true" : undefined,
      })}`,
    ),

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
    if (!dimParams) return request<PaginatedAssets>(`/api/assets${base}`);
    const sep = base ? "&" : "?";
    return request<PaginatedAssets>(`/api/assets${base}${sep}${dimParams}`);
  },

  assetHistory: (assetId: string) => request<AssetHistoryResponse>(`/api/assets/${assetId}/history`),

  assetRevisions: (assetId: string) => request<AssetRevisionPoint[]>(`/api/assets/${assetId}/revisions`),

  // ── Ingestion ─────────────────────────────────────────────────────────────

  ingestionJobs: () => request<IngestionJob[]>("/api/ingestion/jobs"),

  ingestionJob: (jobId: string) => request<IngestionJob>(`/api/ingestion/jobs/${jobId}`),

  ingestionJobErrors: (jobId: string) =>
    request<IngestionRowErrorItem[]>(`/api/ingestion/jobs/${jobId}/errors`),

  deleteIngestionJob: async (jobId: string): Promise<void> => {
    const res = await fetch(`${API_URL}/api/ingestion/jobs/${jobId}`, { method: "DELETE" });
    if (!res.ok) {
      let detail = res.statusText;
      try { const body = await res.json(); detail = body.detail ?? detail; } catch { /* ignore */ }
      throw new Error(detail);
    }
  },

  uploadFile: async (assetClassSlug: string, file: File): Promise<{ jobId: string; status: string }> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_URL}/api/ingestion/upload${buildQuery({ assetClass: assetClassSlug })}`, {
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

  /** Subscribe to SSE stream of ingestion jobs. Returns an unsubscribe function. */
  subscribeToIngestionJobs: (
    onData: (jobs: IngestionJob[]) => void,
    onError?: (err: Event) => void,
  ): (() => void) => {
    const es = new EventSource(`${API_URL}/api/ingestion/jobs/stream`);
    es.onmessage = (e) => {
      try {
        onData(JSON.parse(e.data) as IngestionJob[]);
      } catch { /* ignore parse errors */ }
    };
    if (onError) es.onerror = onError;
    return () => es.close();
  },

  // ── Analytics ─────────────────────────────────────────────────────────────

  dateRange: () => request<DateRangeResponse>("/api/analytics/date-range"),

  attribution: (filters: CommonFilterParams, groupBy = "assetClass") =>
    request<AttributionRow[]>(
      `/api/analytics/attribution${buildQuery({ ...filters, groupBy })}`,
    ),

  concentration: (filters: CommonFilterParams, groupBy = "assetClass", topN = 5) =>
    request<ConcentrationResult>(
      `/api/analytics/concentration${buildQuery({ ...filters, groupBy, topN })}`,
    ),

  // ── Data Quality ──────────────────────────────────────────────────────────

  dataQualitySummary: () => request<DataQualitySummary>("/api/data-quality/summary"),
};
