from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.config.asset_classes import ASSET_CLASSES, to_camel_case
from app.db import get_db
from app.ingestion.commit_rows import DIMENSION_MODEL
from app.models import Asset, FactHolding

router = APIRouter(prefix="/api/assets", tags=["drilldown"])


@router.get("/{asset_id}/history")
def asset_history(asset_id: str, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")

    asset_class = asset.asset_class.value
    dim_model = DIMENSION_MODEL[asset_class]
    dimension = db.get(dim_model, asset_id)

    facts = (
        db.query(FactHolding)
        .filter(FactHolding.asset_id == asset_id, FactHolding.is_latest.is_(True))
        .options(joinedload(FactHolding.portfolio))
        .order_by(FactHolding.analysis_date.asc())
        .all()
    )

    config = ASSET_CLASSES[asset_class]
    dimension_payload = None
    if dimension is not None:
        dimension_payload = {"assetId": asset_id}
        for field_name in config.field_map.values():
            dimension_payload[to_camel_case(field_name)] = getattr(dimension, field_name)

    return {
        "asset": {
            "id": asset.id,
            "sourceId": asset.source_id,
            "assetName": asset.asset_name,
            "assetClass": asset_class,
            "label": config.label,
        },
        "dimension": dimension_payload,
        "history": [
            {
                "analysisDate": f.analysis_date,
                "portfolio": f.portfolio.name,
                "holdings": float(f.holdings),
                "marketValue": float(f.market_value),
                "portfolioWeightPct": float(f.portfolio_weight_pct),
                "returnPct": float(f.return_pct),
                "contributionToReturn": float(f.contribution_to_return),
                "riskPct": float(f.risk_pct),
                "contributionToRisk": float(f.contribution_to_risk),
                "version": f.version,
            }
            for f in facts
        ],
    }


@router.get("/{asset_id}/revisions")
def asset_revisions(asset_id: str, db: Session = Depends(get_db)):
    facts = (
        db.query(FactHolding)
        .filter(FactHolding.asset_id == asset_id)
        .order_by(FactHolding.analysis_date.asc(), FactHolding.version.asc())
        .all()
    )
    return [
        {
            "analysisDate": f.analysis_date,
            "version": f.version,
            "isLatest": f.is_latest,
            "marketValue": float(f.market_value),
            "returnPct": float(f.return_pct),
            "riskPct": float(f.risk_pct),
            "createdAt": f.created_at,
        }
        for f in facts
    ]
