# Canonical schema configuration per asset class.
# This is the single source of truth for column mapping, validation and
# dimension persistence. Adding a 5th asset class means adding one entry here
# plus one ORM model + migration -- nothing else in the ingestion pipeline
# needs to change.

from dataclasses import dataclass, field
from typing import Dict, List

COMMON_COLUMNS: List[str] = [
    "Analysis Date",
    "Portfolio",
    "Asset ID",
    "Asset Name",
    "Holdings",
    "Market Value",
    "Portfolio Weight (%)",
    "Return (%)",
    "Contribution to Return",
    "Risk (%)",
    "Contribution to Risk",
]

COMMON_NUMERIC_COLUMNS: List[str] = [
    "Holdings",
    "Market Value",
    "Portfolio Weight (%)",
    "Return (%)",
    "Contribution to Return",
    "Risk (%)",
    "Contribution to Risk",
]


@dataclass(frozen=True)
class AssetClassConfig:
    key: str
    label: str
    slug: str
    specific_columns: List[str]
    category_columns: List[str]
    field_map: Dict[str, str] = field(default_factory=dict)
    dimension_table: str = ""  # ORM table name for the specific-dimension model


ASSET_CLASSES: Dict[str, AssetClassConfig] = {
    "REAL_ESTATE": AssetClassConfig(
        key="REAL_ESTATE",
        label="Real Estate",
        slug="real-estate",
        specific_columns=[
            "Property Type",
            "Region",
            "Country",
            "Market",
            "Sub Market",
            "Investment Style",
        ],
        category_columns=[
            "Property Type",
            "Region",
            "Country",
            "Market",
            "Sub Market",
            "Investment Style",
        ],
        field_map={
            "Property Type": "property_type",
            "Region": "region",
            "Country": "country",
            "Market": "market",
            "Sub Market": "sub_market",
            "Investment Style": "investment_style",
        },
        dimension_table="dim_asset_real_estate",
    ),
    "PRIVATE_EQUITY": AssetClassConfig(
        key="PRIVATE_EQUITY",
        label="Private Equity",
        slug="private-equity",
        specific_columns=["Strategy", "Sector", "Region", "Country", "Stage"],
        category_columns=["Strategy", "Sector", "Region", "Country", "Stage"],
        field_map={
            "Strategy": "strategy",
            "Sector": "sector",
            "Region": "region",
            "Country": "country",
            "Stage": "stage",
        },
        dimension_table="dim_asset_private_equity",
    ),
    "PRIVATE_DEBT": AssetClassConfig(
        key="PRIVATE_DEBT",
        label="Private Debt",
        slug="private-debt",
        specific_columns=[
            "Strategy",
            "Debt Type",
            "Borrower Sector",
            "Region",
            "Country",
            "Interest Type",
        ],
        category_columns=[
            "Strategy",
            "Debt Type",
            "Borrower Sector",
            "Region",
            "Country",
            "Interest Type",
        ],
        field_map={
            "Strategy": "strategy",
            "Debt Type": "debt_type",
            "Borrower Sector": "borrower_sector",
            "Region": "region",
            "Country": "country",
            "Interest Type": "interest_type",
        },
        dimension_table="dim_asset_private_debt",
    ),
    "INFRASTRUCTURE": AssetClassConfig(
        key="INFRASTRUCTURE",
        label="Infrastructure",
        slug="infrastructure",
        specific_columns=[
            "Sector",
            "Subsector",
            "Region",
            "Country",
            "Asset Stage",
            "Revenue Model",
        ],
        category_columns=[
            "Sector",
            "Subsector",
            "Region",
            "Country",
            "Asset Stage",
            "Revenue Model",
        ],
        field_map={
            "Sector": "sector",
            "Subsector": "subsector",
            "Region": "region",
            "Country": "country",
            "Asset Stage": "asset_stage",
            "Revenue Model": "revenue_model",
        },
        dimension_table="dim_asset_infrastructure",
    ),
}


def to_camel_case(snake_str: str) -> str:
    parts = snake_str.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


def asset_class_by_slug(slug: str) -> AssetClassConfig | None:
    for c in ASSET_CLASSES.values():
        if c.slug == slug:
            return c
    return None


def expected_columns(key: str) -> List[str]:
    return [*COMMON_COLUMNS, *ASSET_CLASSES[key].specific_columns]
