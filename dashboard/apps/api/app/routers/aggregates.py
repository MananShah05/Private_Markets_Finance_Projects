from collections import defaultdict

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.cache import cache_endpoint
from app.config.asset_classes import ASSET_CLASSES
from app.db import get_db
from app.filters import CommonFilters, apply_fact_filters, common_filters
from app.models import Asset, FactHolding, Portfolio

router = APIRouter(prefix="/api/aggregates", tags=["aggregates"])


@router.get("/latest-date")
@cache_endpoint(ttl_seconds=300)
def latest_date(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = query.order_by(FactHolding.analysis_date.desc()).first()
    return {"latestDate": latest[0] if latest else None}


@router.get("/overview")
@cache_endpoint(ttl_seconds=300)
def overview(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    base_query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = base_query.order_by(FactHolding.analysis_date.desc()).first()

    if latest is None:
        return {
            "asOfDate": None,
            "totalMarketValue": 0,
            "blendedReturnPct": 0,
            "blendedRiskPct": 0,
            "assetCount": 0,
            "allocationByAssetClass": [],
        }

    as_of_date = latest[0]

    # Execute SQL aggregation grouped by asset_class for maximum performance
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

    results = agg_query.all()

    total_market_value = sum(float(r.market_value or 0) for r in results)
    blended_return = sum(float(r.contribution_to_return or 0) for r in results)
    blended_risk = sum(float(r.contribution_to_risk or 0) for r in results)
    total_asset_count = sum(r.asset_count for r in results)

    allocation_list = []
    for r in results:
        ac = r.asset_class.value if hasattr(r.asset_class, "value") else str(r.asset_class)
        mv = float(r.market_value or 0)
        allocation_list.append(
            {
                "assetClass": ac,
                "label": ASSET_CLASSES[ac].label if ac in ASSET_CLASSES else ac,
                "marketValue": mv,
                "assetCount": r.asset_count,
                "weightPct": (mv / total_market_value * 100) if total_market_value > 0 else 0,
            }
        )

    return {
        "asOfDate": as_of_date,
        "totalMarketValue": total_market_value,
        "blendedReturnPct": blended_return,
        "blendedRiskPct": blended_risk,
        "assetCount": total_asset_count,
        "allocationByAssetClass": allocation_list,
    }


@router.get("/trend")
@cache_endpoint(ttl_seconds=300)
def trend(
    group_by_class: bool = Query(default=False, alias="groupByClass"),
    filters: CommonFilters = Depends(common_filters),
    db: Session = Depends(get_db),
):
    """Aggregate trend over time using SQL-level aggregation."""
    if not group_by_class:
        agg_query = (
            apply_fact_filters(
                db.query(
                    FactHolding.analysis_date,
                    func.sum(FactHolding.market_value).label("market_value"),
                    func.sum(FactHolding.contribution_to_return).label("return_pct"),
                    func.sum(FactHolding.contribution_to_risk).label("risk_pct"),
                ),
                filters,
            )
            .group_by(FactHolding.analysis_date)
            .order_by(FactHolding.analysis_date.asc())
        )
        return [
            {
                "date": r.analysis_date.isoformat(),
                "marketValue": float(r.market_value or 0),
                "returnPct": float(r.return_pct or 0),
                "riskPct": float(r.risk_pct or 0),
            }
            for r in agg_query.all()
        ]

    # Grouped by asset class using SQL
    agg_query = (
        apply_fact_filters(
            db.query(
                FactHolding.analysis_date,
                FactHolding.asset_class,
                func.sum(FactHolding.market_value).label("market_value"),
                func.sum(FactHolding.contribution_to_return).label("return_pct"),
                func.sum(FactHolding.contribution_to_risk).label("risk_pct"),
            ),
            filters,
        )
        .group_by(FactHolding.analysis_date, FactHolding.asset_class)
        .order_by(FactHolding.analysis_date.asc())
    )

    rows = agg_query.all()
    by_date_class: dict[str, dict[str, dict]] = defaultdict(
        lambda: defaultdict(lambda: {"marketValue": 0.0, "returnPct": 0.0, "riskPct": 0.0})
    )
    asset_classes = set()

    for r in rows:
        key = r.analysis_date.isoformat()
        ac = r.asset_class.value if hasattr(r.asset_class, "value") else str(r.asset_class)
        asset_classes.add(ac)
        by_date_class[key][ac] = {
            "marketValue": float(r.market_value or 0),
            "returnPct": float(r.return_pct or 0),
            "riskPct": float(r.risk_pct or 0),
        }

    result = []
    for date_str in sorted(by_date_class.keys()):
        entry: dict = {"date": date_str}
        for ac in asset_classes:
            entry[ac] = by_date_class[date_str].get(ac, {"marketValue": 0.0, "returnPct": 0.0, "riskPct": 0.0})
        result.append(entry)
    return result


@router.get("/risk-return")
@cache_endpoint(ttl_seconds=300)
def risk_return(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    """Returns risk/return scatter points using SQL-level column selection."""
    base_query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = base_query.order_by(FactHolding.analysis_date.desc()).first()
    if latest is None:
        return []

    as_of_date = latest[0]
    q = (
        apply_fact_filters(
            db.query(
                FactHolding.asset_id,
                Asset.asset_name,
                FactHolding.asset_class,
                Portfolio.name.label("portfolio_name"),
                FactHolding.risk_pct,
                FactHolding.return_pct,
                FactHolding.market_value,
                FactHolding.portfolio_weight_pct,
            ),
            filters,
        )
        .filter(FactHolding.analysis_date == as_of_date)
        .join(Asset, Asset.id == FactHolding.asset_id)
        .join(Portfolio, Portfolio.id == FactHolding.portfolio_id)
    )
    rows = q.all()

    return [
        {
            "assetId": r.asset_id,
            "assetName": r.asset_name,
            "assetClass": r.asset_class.value if hasattr(r.asset_class, "value") else str(r.asset_class),
            "assetClassLabel": (
                ASSET_CLASSES[r.asset_class.value].label
                if hasattr(r.asset_class, "value") and r.asset_class.value in ASSET_CLASSES
                else str(r.asset_class)
            ),
            "portfolio": r.portfolio_name,
            "riskPct": float(r.risk_pct),
            "returnPct": float(r.return_pct),
            "marketValue": float(r.market_value),
            "portfolioWeightPct": float(r.portfolio_weight_pct),
        }
        for r in rows
    ]
