"""Commits validated rows into the normalized schema:
 - upserts dim_portfolio
 - upserts dim_asset + the asset-class-specific dimension table
 - upserts fact_holdings keyed on (analysis_date, portfolio_id, asset_id),
   versioning the previous row instead of overwriting it.
"""

from typing import Dict, List, Type

from sqlalchemy.orm import Session

from app.config.asset_classes import ASSET_CLASSES
from app.ingestion.validate_rows import ValidatedRow
from app.models import (
    Asset,
    AssetClass,
    AssetInfrastructure,
    AssetPrivateDebt,
    AssetPrivateEquity,
    AssetRealEstate,
    FactHolding,
    Portfolio,
)

DIMENSION_MODEL: Dict[str, Type] = {
    "REAL_ESTATE": AssetRealEstate,
    "PRIVATE_EQUITY": AssetPrivateEquity,
    "PRIVATE_DEBT": AssetPrivateDebt,
    "INFRASTRUCTURE": AssetInfrastructure,
}


def asset_global_id(source_id: str, asset_class: str) -> str:
    return f"{source_id}-{asset_class}"


def commit_rows(db: Session, rows: List[ValidatedRow], asset_class: str, ingestion_job_id: str) -> tuple[int, int]:
    committed = 0
    duplicates_replaced = 0

    portfolio_names = {r.portfolio for r in rows}
    portfolio_map: Dict[str, str] = {}
    for name in portfolio_names:
        portfolio = db.query(Portfolio).filter(Portfolio.name == name).one_or_none()
        if portfolio is None:
            portfolio = Portfolio(name=name)
            db.add(portfolio)
            db.flush()
        portfolio_map[name] = portfolio.id

    dim_model = DIMENSION_MODEL[asset_class]

    for row in rows:
        asset_id = asset_global_id(row.asset_source_id, asset_class)
        portfolio_id = portfolio_map[row.portfolio]

        asset = db.get(Asset, asset_id)
        if asset is None:
            asset = Asset(
                id=asset_id,
                source_id=row.asset_source_id,
                asset_class=AssetClass(asset_class),
                asset_name=row.asset_name,
            )
            db.add(asset)
            db.flush()
        else:
            asset.asset_name = row.asset_name

        dim = db.get(dim_model, asset_id)
        if dim is None:
            dim = dim_model(asset_id=asset_id, **row.specific)
            db.add(dim)
        else:
            for field_name, value in row.specific.items():
                setattr(dim, field_name, value)

        existing = (
            db.query(FactHolding)
            .filter(
                FactHolding.analysis_date == row.analysis_date,
                FactHolding.portfolio_id == portfolio_id,
                FactHolding.asset_id == asset_id,
                FactHolding.is_latest.is_(True),
            )
            .one_or_none()
        )

        version = 1
        if existing is not None:
            existing.is_latest = False
            version = existing.version + 1
            duplicates_replaced += 1

        fact = FactHolding(
            analysis_date=row.analysis_date,
            portfolio_id=portfolio_id,
            asset_id=asset_id,
            asset_class=AssetClass(asset_class),
            holdings=row.holdings,
            market_value=row.market_value,
            portfolio_weight_pct=row.portfolio_weight_pct,
            return_pct=row.return_pct,
            contribution_to_return=row.contribution_to_return,
            risk_pct=row.risk_pct,
            contribution_to_risk=row.contribution_to_risk,
            version=version,
            is_latest=True,
            ingestion_job_id=ingestion_job_id,
            source_row_number=row.row_number,
        )
        db.add(fact)
        committed += 1

    db.commit()
    return committed, duplicates_replaced
