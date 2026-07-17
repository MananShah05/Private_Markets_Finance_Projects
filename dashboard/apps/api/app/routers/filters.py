from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config.asset_classes import ASSET_CLASSES, to_camel_case
from app.db import get_db
from app.ingestion.commit_rows import DIMENSION_MODEL

router = APIRouter(prefix="/api/filters", tags=["filters"])


@router.get("/portfolios")
def list_portfolios(db: Session = Depends(get_db)):
    from app.models import Portfolio

    rows = db.query(Portfolio).order_by(Portfolio.name.asc()).all()
    return [{"id": p.id, "name": p.name, "baseCurrency": p.base_currency} for p in rows]


@router.get("/asset-classes")
def list_asset_classes():
    return [
        {"key": c.key, "label": c.label, "slug": c.slug, "specificColumns": c.specific_columns}
        for c in ASSET_CLASSES.values()
    ]


@router.get("/dimension-options")
def dimension_options(asset_class: str = Query(alias="assetClass"), db: Session = Depends(get_db)):
    if asset_class not in ASSET_CLASSES:
        raise HTTPException(status_code=400, detail="assetClass query param is required")

    config = ASSET_CLASSES[asset_class]
    model = DIMENSION_MODEL[asset_class]
    rows = db.query(model).all()

    options: dict[str, list[str]] = {}
    for field_name in config.field_map.values():
        values = {getattr(r, field_name) for r in rows if getattr(r, field_name)}
        options[to_camel_case(field_name)] = sorted(values)

    return options
