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


def _chunked(items: List[str], size: int = 500):
    for i in range(0, len(items), size):
        yield items[i : i + size]


def commit_rows(db: Session, rows: List[ValidatedRow], asset_class: str, ingestion_job_id: str) -> tuple[int, int]:
    if not rows:
        return 0, 0

    committed = 0
    duplicates_replaced = 0

    portfolio_names = list({r.portfolio for r in rows})
    existing_portfolios = {
        p.name: p
        for p in db.query(Portfolio).filter(Portfolio.name.in_(portfolio_names)).all()
    }
    new_portfolios: List[Portfolio] = []
    for name in portfolio_names:
        if name not in existing_portfolios:
            p = Portfolio(name=name)
            db.add(p)
            new_portfolios.append(p)
            existing_portfolios[name] = p
    if new_portfolios:
        db.flush()
    portfolio_map: Dict[str, str] = {name: p.id for name, p in existing_portfolios.items()}

    dim_model = DIMENSION_MODEL[asset_class]
    asset_ids = list({asset_global_id(r.asset_source_id, asset_class) for r in rows})

    assets_map: Dict[str, Asset] = {}
    dims_map: Dict[str, object] = {}
    latest_facts_map: Dict[tuple, FactHolding] = {}

    for batch in _chunked(asset_ids):
        for a in db.query(Asset).filter(Asset.id.in_(batch)).all():
            assets_map[a.id] = a
        for d in db.query(dim_model).filter(dim_model.asset_id.in_(batch)).all():
            dims_map[d.asset_id] = d
        for f in (
            db.query(FactHolding)
            .filter(FactHolding.asset_id.in_(batch), FactHolding.is_latest.is_(True))
            .all()
        ):
            latest_facts_map[(f.analysis_date, f.portfolio_id, f.asset_id)] = f

    new_facts: List[FactHolding] = []

    for row in rows:
        asset_id = asset_global_id(row.asset_source_id, asset_class)
        portfolio_id = portfolio_map[row.portfolio]

        asset = assets_map.get(asset_id)
        if asset is None:
            asset = Asset(
                id=asset_id,
                source_id=row.asset_source_id,
                asset_class=AssetClass(asset_class),
                asset_name=row.asset_name,
            )
            db.add(asset)
            assets_map[asset_id] = asset
        else:
            asset.asset_name = row.asset_name

        dim = dims_map.get(asset_id)
        if dim is None:
            dim = dim_model(asset_id=asset_id, **row.specific)
            db.add(dim)
            dims_map[asset_id] = dim
        else:
            for field_name, value in row.specific.items():
                setattr(dim, field_name, value)

        fact_key = (row.analysis_date, portfolio_id, asset_id)
        existing = latest_facts_map.get(fact_key)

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
        new_facts.append(fact)
        latest_facts_map[fact_key] = fact
        committed += 1

    db.add_all(new_facts)
    db.commit()
    return committed, duplicates_replaced
