"""Row-level type validation + category validation.

Returns rows that passed (typed) and structured errors for rows that failed.
A single row can produce multiple errors (one per bad column); the row is
excluded from `valid` if it has any error.
"""

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Dict, List, Optional

from app.config.asset_classes import ASSET_CLASSES, COMMON_NUMERIC_COLUMNS, expected_columns
from app.ingestion.parse_workbook import ParsedRow


@dataclass
class RowError:
    row_number: int
    column_name: Optional[str]
    raw_value: Optional[str]
    error_code: str
    error_message: str


@dataclass
class ValidatedRow:
    row_number: int
    analysis_date: date
    portfolio: str
    asset_source_id: str
    asset_name: str
    holdings: float
    market_value: float
    portfolio_weight_pct: float
    return_pct: float
    contribution_to_return: float
    risk_pct: float
    contribution_to_risk: float
    specific: Dict[str, str] = field(default_factory=dict)


@dataclass
class StructuralCheckResult:
    ok: bool
    missing_columns: List[str]
    unmapped_columns: List[str]


def check_structure(headers: List[str], asset_class: str) -> StructuralCheckResult:
    expected = expected_columns(asset_class)
    header_set = set(headers)
    missing = [c for c in expected if c not in header_set]
    unmapped = [h for h in headers if h not in expected]
    return StructuralCheckResult(ok=len(missing) == 0, missing_columns=missing, unmapped_columns=unmapped)


def _to_number(value: Any) -> Optional[float]:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value).replace(",", "").strip())
    except (ValueError, TypeError):
        return None


def _to_date(value: Any) -> Optional[date]:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    try:
        return datetime.fromisoformat(str(value)).date()
    except ValueError:
        return None


def validate_rows(rows: List[ParsedRow], asset_class: str) -> tuple[List[ValidatedRow], List[RowError]]:
    config = ASSET_CLASSES[asset_class]
    valid: List[ValidatedRow] = []
    errors: List[RowError] = []

    for row in rows:
        row_errors: List[RowError] = []
        v = row.values

        analysis_date = _to_date(v.get("Analysis Date"))
        if analysis_date is None:
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Analysis Date",
                    raw_value=str(v.get("Analysis Date") or ""),
                    error_code="INVALID_DATE",
                    error_message="Analysis Date could not be parsed as a valid date.",
                )
            )

        portfolio = str(v.get("Portfolio") or "").strip()
        if not portfolio:
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Portfolio",
                    raw_value=None,
                    error_code="REQUIRED_FIELD",
                    error_message="Portfolio is required.",
                )
            )

        asset_source_id = str(v.get("Asset ID") or "").strip()
        if not asset_source_id:
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Asset ID",
                    raw_value=None,
                    error_code="REQUIRED_FIELD",
                    error_message="Asset ID is required.",
                )
            )

        asset_name = str(v.get("Asset Name") or "").strip()
        if not asset_name:
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Asset Name",
                    raw_value=None,
                    error_code="REQUIRED_FIELD",
                    error_message="Asset Name is required.",
                )
            )

        numeric_values: Dict[str, float] = {}
        for col in COMMON_NUMERIC_COLUMNS:
            n = _to_number(v.get(col))
            if n is None:
                row_errors.append(
                    RowError(
                        row_number=row.row_number,
                        column_name=col,
                        raw_value=str(v.get(col) or ""),
                        error_code="INVALID_NUMBER",
                        error_message=f"{col} could not be parsed as a number.",
                    )
                )
            else:
                numeric_values[col] = n

        weight = numeric_values.get("Portfolio Weight (%)")
        if weight is not None and (weight < -100 or weight > 100):
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Portfolio Weight (%)",
                    raw_value=str(weight),
                    error_code="OUT_OF_RANGE",
                    error_message="Portfolio Weight (%) must be between -100 and 100.",
                )
            )

        risk = numeric_values.get("Risk (%)")
        if risk is not None and risk < 0:
            row_errors.append(
                RowError(
                    row_number=row.row_number,
                    column_name="Risk (%)",
                    raw_value=str(risk),
                    error_code="OUT_OF_RANGE",
                    error_message="Risk (%) cannot be negative.",
                )
            )

        specific: Dict[str, str] = {}
        for col in config.specific_columns:
            raw = v.get(col)
            str_val = "" if raw is None else str(raw).strip()
            if not str_val:
                row_errors.append(
                    RowError(
                        row_number=row.row_number,
                        column_name=col,
                        raw_value=None,
                        error_code="REQUIRED_FIELD",
                        error_message=f"{col} is required.",
                    )
                )
            else:
                specific[config.field_map[col]] = str_val

        if row_errors:
            errors.extend(row_errors)
            continue

        valid.append(
            ValidatedRow(
                row_number=row.row_number,
                analysis_date=analysis_date,  # type: ignore[arg-type]
                portfolio=portfolio,
                asset_source_id=asset_source_id,
                asset_name=asset_name,
                holdings=numeric_values["Holdings"],
                market_value=numeric_values["Market Value"],
                portfolio_weight_pct=numeric_values["Portfolio Weight (%)"],
                return_pct=numeric_values["Return (%)"],
                contribution_to_return=numeric_values["Contribution to Return"],
                risk_pct=numeric_values["Risk (%)"],
                contribution_to_risk=numeric_values["Contribution to Risk"],
                specific=specific,
            )
        )

    return valid, errors
