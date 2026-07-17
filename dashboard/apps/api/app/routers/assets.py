from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, joinedload

from app.config.asset_classes import ASSET_CLASSES, to_camel_case
from app.db import get_db
from app.filters import CommonFilters, apply_fact_filters, common_filters
from app.ingestion.commit_rows import DIMENSION_MODEL
from app.models import FactHolding

router = APIRouter(prefix="/api/assets", tags=["assets"])


@router.get("")
def list_assets(
    request: Request,
    filters: CommonFilters = Depends(common_filters),
    db: Session = Depends(get_db),
):
    if not filters.asset_class:
        raise HTTPException(status_code=400, detail="assetClass query param is required")

    # Each asset's "latest" snapshot can fall on a different analysis_date (they're
    # not necessarily ingested on a shared reporting day), so listing assets must
    # rely on the is_latest flag per (asset, portfolio) rather than pinning the
    # whole result set to a single global max date -- doing the latter would drop
    # every asset whose own latest date isn't the overall max.
    q = (
        apply_fact_filters(db.query(FactHolding), filters)
        .options(joinedload(FactHolding.asset), joinedload(FactHolding.portfolio))
        .order_by(FactHolding.market_value.desc())
    )
    facts = q.all()

    config = ASSET_CLASSES[filters.asset_class]
    dim_model = DIMENSION_MODEL[filters.asset_class]
    asset_ids = [f.asset_id for f in facts]
    dims = db.query(dim_model).filter(dim_model.asset_id.in_(asset_ids)).all() if asset_ids else []
    dim_map = {d.asset_id: d for d in dims}

    # Optional dimension filters: ?dim.region=Asia+Pacific (field name in camelCase)
    dim_filter_entries = [
        (k[4:], v) for k, v in request.query_params.multi_items() if k.startswith("dim.")
    ]

    rows = []
    for f in facts:
        dim = dim_map.get(f.asset_id)
        row = {
            "assetId": f.asset_id,
            "sourceId": f.asset.source_id,
            "assetName": f.asset.asset_name,
            "portfolio": f.portfolio.name,
            "portfolioId": f.portfolio_id,
            "analysisDate": f.analysis_date,
            "holdings": float(f.holdings),
            "marketValue": float(f.market_value),
            "portfolioWeightPct": float(f.portfolio_weight_pct),
            "returnPct": float(f.return_pct),
            "contributionToReturn": float(f.contribution_to_return),
            "riskPct": float(f.risk_pct),
            "contributionToRisk": float(f.contribution_to_risk),
        }
        for field_name in config.field_map.values():
            row[to_camel_case(field_name)] = getattr(dim, field_name, None) if dim else None
        rows.append(row)

    if dim_filter_entries:
        rows = [r for r in rows if all(r.get(field_name) == value for field_name, value in dim_filter_entries)]

    return rows
