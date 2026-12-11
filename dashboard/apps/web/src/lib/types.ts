export type AssetClassKey =
  | "REAL_ESTATE"
  | "PRIVATE_EQUITY"
  | "PRIVATE_DEBT"
  | "INFRASTRUCTURE";

export interface AssetClassOption {
  key: AssetClassKey;
  label: string;
  slug: string;
  specificColumns: string[];
}

export interface Portfolio {
  id: string;
  name: string;
  baseCurrency: string;
}

export interface OverviewAllocation {
  assetClass: AssetClassKey;
  label: string;
  marketValue: number;
  assetCount: number;
  weightPct: number;
}

export interface OverviewResponse {
  asOfDate: string | null;
  totalMarketValue: number;
  blendedReturnPct: number;
  blendedRiskPct: number;
  assetCount: number;
  allocationByAssetClass: OverviewAllocation[];
}

export interface TrendPoint {
  date: string;
  marketValue: number;
  returnPct: number;
  riskPct: number;
  /** Present when groupByClass=true; key is the AssetClassKey */
  [assetClass: string]: number | string | Record<string, number>;
}

export interface RiskReturnPoint {
  assetId: string;
  assetName: string;
  assetClass: AssetClassKey;
  assetClassLabel: string;
  portfolio: string;
  riskPct: number;
  returnPct: number;
  marketValue: number;
  portfolioWeightPct: number;
}

export interface AssetRow {
  assetId: string;
  sourceId: string;
  assetName: string;
  portfolio: string;
  portfolioId: string;
  analysisDate: string;
  holdings: number;
  marketValue: number;
  portfolioWeightPct: number;
  returnPct: number;
  contributionToReturn: number;
  riskPct: number;
  contributionToRisk: number;
  [dimensionField: string]: string | number | null;
}

export interface PaginatedAssets {
  total: number;
  limit: number;
  offset: number;
  rows: AssetRow[];
}

export interface AssetHistoryPoint {
  analysisDate: string;
  portfolio: string;
  holdings: number;
  marketValue: number;
  portfolioWeightPct: number;
  returnPct: number;
  contributionToReturn: number;
  riskPct: number;
  contributionToRisk: number;
  version: number;
}

export interface AssetRevisionPoint {
  analysisDate: string;
  version: number;
  isLatest: boolean;
  marketValue: number;
  returnPct: number;
  riskPct: number;
  createdAt: string;
}

export interface AssetHistoryResponse {
  asset: {
    id: string;
    sourceId: string;
    assetName: string;
    assetClass: AssetClassKey;
    label: string;
  };
  dimension: Record<string, string> | null;
  history: AssetHistoryPoint[];
}

export interface IngestionJob {
  id: string;
  fileName: string;
  assetClass: AssetClassKey;
  status:
    | "RECEIVED"
    | "PARSING"
    | "VALIDATING"
    | "STAGED"
    | "COMMITTING"
    | "COMPLETED"
    | "FAILED"
    | "COMPLETED_WITH_ERRORS";
  totalRows: number;
  validRows: number;
  errorRows: number;
  duplicateRows: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IngestionRowErrorItem {
  rowNumber: number;
  columnName: string | null;
  rawValue: string | null;
  errorCode: string;
  errorMessage: string;
}

export interface DataQualitySummary {
  errorsByColumn: { column: string; count: number }[];
  errorsByErrorCode: { errorCode: string; count: number }[];
  errorsByAssetClass: { assetClass: string; count: number }[];
  jobs: {
    jobId: string;
    fileName: string;
    assetClass: AssetClassKey;
    status: IngestionJob["status"];
    totalRows: number;
    validRows: number;
    errorRows: number;
    duplicateRows: number;
    qualityScore: number | null;
    createdAt: string;
  }[];
}

/** Attribution row returned by /api/analytics/attribution */
export interface AttributionRow {
  group: string;
  label: string;
  marketValue: number;
  weightPct: number;
  contributionToReturn: number;
  contributionToRisk: number;
  assetCount: number;
}

/** Concentration result from /api/analytics/concentration */
export interface ConcentrationResult {
  hhi: number;
  hhiLabel: string;
  groupBy: string;
  topN: AttributionRow[];
  totalGroups: number;
}

/** Date range from /api/analytics/date-range */
export interface DateRangeResponse {
  minDate: string | null;
  maxDate: string | null;
}
