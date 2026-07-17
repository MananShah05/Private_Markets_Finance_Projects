"""Every list/aggregate endpoint shares this exact filter shape so the
frontend's filter state maps 1:1 to query params regardless of page.
"""

from dataclasses import dataclass
from datetime import date, datetime
from typing import List, Optional

from fastapi import Query
from sqlalchemy import and_
from sqlalchemy.orm import Query as ORMQuery

from app.config.asset_classes import ASSET_CLASSES
from app.models import FactHolding


@dataclass
class CommonFilters:
    asset_class: Optional[str] = None
    portfolio_ids: Optional[List[str]] = None
    date_from: Optional[date] = None
    date_to: Optional[date] = None


def common_filters(
    asset_class: Optional[str] = Query(default=None, alias="assetClass"),
    portfolio_ids: Optional[str] = Query(default=None, alias="portfolioIds"),
    date_from: Optional[str] = Query(default=None, alias="dateFrom"),
    date_to: Optional[str] = Query(default=None, alias="dateTo"),
) -> CommonFilters:
    ac = asset_class if asset_class in ASSET_CLASSES else None
    ids = [p for p in portfolio_ids.split(",") if p] if portfolio_ids else None
    d_from = datetime.fromisoformat(date_from).date() if date_from else None
    d_to = datetime.fromisoformat(date_to).date() if date_to else None
    return CommonFilters(asset_class=ac, portfolio_ids=ids, date_from=d_from, date_to=d_to)


def apply_fact_filters(query: ORMQuery, filters: CommonFilters, latest_only: bool = True) -> ORMQuery:
    conditions = []
    if latest_only:
        conditions.append(FactHolding.is_latest.is_(True))
    if filters.asset_class:
        conditions.append(FactHolding.asset_class == filters.asset_class)
    if filters.portfolio_ids:
        conditions.append(FactHolding.portfolio_id.in_(filters.portfolio_ids))
    if filters.date_from:
        conditions.append(FactHolding.analysis_date >= filters.date_from)
    if filters.date_to:
        conditions.append(FactHolding.analysis_date <= filters.date_to)
    if conditions:
        query = query.filter(and_(*conditions))
    return query
