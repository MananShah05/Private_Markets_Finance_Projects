"""Analytics router — attribution, concentration, and date-range endpoints.

All endpoints are driven by the ASSET_CLASSES config, so adding a new asset
class automatically exposes its dimension fields for grouping without any
code changes here.
"""

from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.cache import cache_endpoint
from app.config.asset_classes import ASSET_CLASSES, to_camel_case
from app.db import get_db
from app.filters import CommonFilters, apply_fact_filters, common_filters
from app.ingestion.commit_rows import DIMENSION_MODEL
from app.models import FactHolding

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/date-range")
@cache_endpoint(ttl_seconds=300)
def date_range(db: Session = Depends(get_db)):
    """Returns the absolute min and max analysis dates available in the database."""
    result = db.query(
        func.min(FactHolding.analysis_date).label("minDate"),
        func.max(FactHolding.analysis_date).label("maxDate"),
    ).first()

    return {
        "minDate": result.minDate if result else None,
        "maxDate": result.maxDate if result else None,
    }


@router.get("/attribution")
@cache_endpoint(ttl_seconds=300)
def attribution(
    group_by: str = Query(alias="groupBy", default="assetClass"),
    filters: CommonFilters = Depends(common_filters),
    db: Session = Depends(get_db),
):
    """Returns contribution-to-return and contribution-to-risk broken down by
    any grouping field using SQL-level aggregation.
    """
    base_query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = base_query.order_by(FactHolding.analysis_date.desc()).first()
    if latest is None:
        return []

    as_of_date = latest[0]

    # ------------------------------------------------------------------
    # group_by = "assetClass" → execute SQL GROUP BY FactHolding.asset_class
    # ------------------------------------------------------------------
    if group_by == "assetClass":
        agg_query = (
            apply_fact_filters(
                db.query(
                    FactHolding.asset_class,
                    func.sum(FactHolding.market_value).label("market_value"),
                    func.sum(FactHolding.contribution_to_return).label("contribution_to_return"),
                    func.sum(FactHolding.contribution_to_risk).label("contribution_to_risk"),
                    func.count(FactHolding.id).label("asset_count"),
                ),
                filters,
            )
            .filter(FactHolding.analysis_date == as_of_date)
            .group_by(FactHolding.asset_class)
        )
        rows = agg_query.all()

        total_mv = sum(float(r.market_value or 0) for r in rows) or 1
        results = [
            {
                "group": r.asset_class.value if hasattr(r.asset_class, "value") else str(r.asset_class),
                "label": (
                    ASSET_CLASSES[r.asset_class.value].label
                    if hasattr(r.asset_class, "value") and r.asset_class.value in ASSET_CLASSES
                    else str(r.asset_class)
                ),
                "marketValue": float(r.market_value or 0),
                "weightPct": float(r.market_value or 0) / total_mv * 100,
                "contributionToReturn": float(r.contribution_to_return or 0),
                "contributionToRisk": float(r.contribution_to_risk or 0),
                "assetCount": r.asset_count,
            }
            for r in rows
        ]
        return sorted(results, key=lambda x: -x["marketValue"])

    # ------------------------------------------------------------------
    # group_by = dimension field (e.g. "region", "country", "sector")
    # Supports both specific assetClass filter and global (all asset classes)
    # ------------------------------------------------------------------
    target_classes = [filters.asset_class] if filters.asset_class else list(ASSET_CLASSES.keys())

    buckets: dict[str, dict] = defaultdict(
        lambda: {"marketValue": 0.0, "contributionToReturn": 0.0, "contributionToRisk": 0.0, "assetCount": 0}
    )

    for ac in target_classes:
        config = ASSET_CLASSES.get(ac)
        if not config:
            continue

        snake_field: Optional[str] = None
        for col_label, field_name in config.field_map.items():
            if to_camel_case(field_name) == group_by or field_name == group_by:
                snake_field = field_name
                break

        if not snake_field:
            continue

        dim_model = DIMENSION_MODEL.get(ac)
        if not dim_model:
            continue

        dim_attr = getattr(dim_model, snake_field)

        ac_filters = CommonFilters(
            asset_class=ac,
            portfolio_ids=filters.portfolio_ids,
            date_from=filters.date_from,
            date_to=filters.date_to,
            search=filters.search,
        )

        agg_query = (
            apply_fact_filters(
                db.query(
                    dim_attr.label("group_name"),
                    func.sum(FactHolding.market_value).label("market_value"),
                    func.sum(FactHolding.contribution_to_return).label("contribution_to_return"),
                    func.sum(FactHolding.contribution_to_risk).label("contribution_to_risk"),
                    func.count(FactHolding.id).label("asset_count"),
                ),
                ac_filters,
            )
            .filter(FactHolding.analysis_date == as_of_date)
            .join(dim_model, dim_model.asset_id == FactHolding.asset_id)
            .group_by(dim_attr)
        )

        for r in agg_query.all():
            g_name = r.group_name or "Unknown"
            b = buckets[g_name]
            b["marketValue"] += float(r.market_value or 0)
            b["contributionToReturn"] += float(r.contribution_to_return or 0)
            b["contributionToRisk"] += float(r.contribution_to_risk or 0)
            b["assetCount"] += r.asset_count

    total_mv = sum(b["marketValue"] for b in buckets.values()) or 1
    results = [
        {
            "group": key,
            "label": key,
            "marketValue": b["marketValue"],
            "weightPct": b["marketValue"] / total_mv * 100,
            "contributionToReturn": b["contributionToReturn"],
            "contributionToRisk": b["contributionToRisk"],
            "assetCount": b["assetCount"],
        }
        for key, b in buckets.items()
    ]
    return sorted(results, key=lambda x: -x["marketValue"])


@router.get("/concentration")
@cache_endpoint(ttl_seconds=300)
def concentration(
    group_by: str = Query(alias="groupBy", default="assetClass"),
    top_n: int = Query(alias="topN", default=5),
    filters: CommonFilters = Depends(common_filters),
    db: Session = Depends(get_db),
):
    """Returns concentration metrics — HHI and top-N analysis."""
    attribution_rows = attribution(group_by=group_by, filters=filters, db=db)

    if not attribution_rows:
        return {"hhi": 0, "hhiLabel": "No holdings", "topN": [], "groupBy": group_by, "totalGroups": 0}

    hhi = sum((row["weightPct"]) ** 2 for row in attribution_rows)
    top = sorted(attribution_rows, key=lambda r: -r["marketValue"])[:top_n]

    return {
        "hhi": round(hhi, 2),
        "hhiLabel": (
            "Highly Concentrated"
            if hhi > 2500
            else "Moderately Concentrated"
            if hhi > 1500
            else "Well Diversified"
        ),
        "groupBy": group_by,
        "topN": top,
        "totalGroups": len(attribution_rows),
    }
