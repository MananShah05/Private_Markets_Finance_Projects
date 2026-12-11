from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, joinedload

from app.cache import cache_endpoint
from app.config.asset_classes import ASSET_CLASSES, to_camel_case
from app.db import get_db
from app.filters import CommonFilters, apply_fact_filters, common_filters
from app.ingestion.commit_rows import DIMENSION_MODEL
from app.models import FactHolding
from app.settings import settings

router = APIRouter(prefix="/api/assets", tags=["assets"])


@router.get("")
@cache_endpoint(ttl_seconds=120)
def list_assets(
    request: Request,
    filters: CommonFilters = Depends(common_filters),
    db: Session = Depends(get_db),
):
    if not filters.asset_class:
        raise HTTPException(status_code=400, detail="assetClass query param is required")

    config = ASSET_CLASSES[filters.asset_class]
    dim_model = DIMENSION_MODEL[filters.asset_class]

    # Optional dimension filters: ?dim.region=Asia+Pacific (field name in camelCase)
    dim_filter_entries = [
        (k[4:], v) for k, v in request.query_params.multi_items() if k.startswith("dim.")
    ]

    q = (
        apply_fact_filters(db.query(FactHolding), filters)
        .options(joinedload(FactHolding.asset), joinedload(FactHolding.portfolio))
    )

    # Push dimension filters down to SQL
    if dim_filter_entries:
        q = q.join(dim_model, dim_model.asset_id == FactHolding.asset_id)
        for camel_field, val in dim_filter_entries:
            for col_label, field_name in config.field_map.items():
                if to_camel_case(field_name) == camel_field or field_name == camel_field:
                    q = q.filter(getattr(dim_model, field_name) == val)
                    break

    q = q.order_by(FactHolding.market_value.desc())

    # Get accurate total count in SQL
    total = q.count()

    # Apply server-side pagination in SQL
    page_limit = filters.limit or settings.default_page_size
    if page_limit:
        q = q.limit(page_limit).offset(filters.offset)

    facts = q.all()

    asset_ids = [f.asset_id for f in facts]
    dims = db.query(dim_model).filter(dim_model.asset_id.in_(asset_ids)).all() if asset_ids else []
    dim_map = {d.asset_id: d for d in dims}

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

    return {
        "total": total,
        "limit": page_limit,
        "offset": filters.offset,
        "rows": rows,
    }
