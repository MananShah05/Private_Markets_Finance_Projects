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
}

export interface RiskReturnPoint {
  assetId: string;
  assetName: string;
  assetClass: AssetClassKey;
  portfolio: string;
  riskPct: number;
  returnPct: number;
  marketValue: number;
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
