from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config.asset_classes import ASSET_CLASSES
from app.db import get_db
from app.filters import CommonFilters, apply_fact_filters, common_filters
from app.models import Asset, FactHolding, Portfolio

router = APIRouter(prefix="/api/aggregates", tags=["aggregates"])


@router.get("/latest-date")
def latest_date(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = query.order_by(FactHolding.analysis_date.desc()).first()
    return {"latestDate": latest[0] if latest else None}


@router.get("/overview")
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
    q = apply_fact_filters(db.query(FactHolding), filters).filter(FactHolding.analysis_date == as_of_date)
    rows = q.all()

    total_market_value = 0.0
    blended_return = 0.0
    blended_risk = 0.0
    allocation: dict[str, float] = defaultdict(float)

    for r in rows:
        mv = float(r.market_value)
        total_market_value += mv
        blended_return += float(r.contribution_to_return)
        blended_risk += float(r.contribution_to_risk)
        allocation[r.asset_class.value] += mv

    return {
        "asOfDate": as_of_date,
        "totalMarketValue": total_market_value,
        "blendedReturnPct": blended_return,
        "blendedRiskPct": blended_risk,
        "assetCount": len(rows),
        "allocationByAssetClass": [
            {
                "assetClass": ac,
                "label": ASSET_CLASSES[ac].label,
                "marketValue": mv,
                "weightPct": (mv / total_market_value * 100) if total_market_value > 0 else 0,
            }
            for ac, mv in allocation.items()
        ],
    }


@router.get("/trend")
def trend(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    q = apply_fact_filters(db.query(FactHolding), filters).order_by(FactHolding.analysis_date.asc())
    rows = q.all()

    by_date: dict[str, dict[str, float]] = defaultdict(lambda: {"marketValue": 0.0, "returnPct": 0.0, "riskPct": 0.0})
    for r in rows:
        key = r.analysis_date.isoformat()
        bucket = by_date[key]
        bucket["marketValue"] += float(r.market_value)
        bucket["returnPct"] += float(r.contribution_to_return)
        bucket["riskPct"] += float(r.contribution_to_risk)

    return [{"date": d, **v} for d, v in sorted(by_date.items())]


@router.get("/risk-return")
def risk_return(filters: CommonFilters = Depends(common_filters), db: Session = Depends(get_db)):
    base_query = apply_fact_filters(db.query(FactHolding.analysis_date), filters)
    latest = base_query.order_by(FactHolding.analysis_date.desc()).first()
    if latest is None:
        return []

    as_of_date = latest[0]
    q = (
        apply_fact_filters(db.query(FactHolding), filters)
        .filter(FactHolding.analysis_date == as_of_date)
        .join(Asset, Asset.id == FactHolding.asset_id)
        .join(Portfolio, Portfolio.id == FactHolding.portfolio_id)
    )
    rows = q.all()

    return [
        {
            "assetId": r.asset_id,
            "assetName": r.asset.asset_name,
            "assetClass": r.asset_class.value,
            "portfolio": r.portfolio.name,
            "riskPct": float(r.risk_pct),
            "returnPct": float(r.return_pct),
            "marketValue": float(r.market_value),
        }
        for r in rows
    ]
