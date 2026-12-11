import enum
import uuid
from datetime import datetime, date

from sqlalchemy import (
    String,
    Numeric,
    Integer,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Enum,
    UniqueConstraint,
    Index,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def cuid() -> str:
    return uuid.uuid4().hex


class AssetClass(str, enum.Enum):
    REAL_ESTATE = "REAL_ESTATE"
    PRIVATE_EQUITY = "PRIVATE_EQUITY"
    PRIVATE_DEBT = "PRIVATE_DEBT"
    INFRASTRUCTURE = "INFRASTRUCTURE"


class IngestionStatus(str, enum.Enum):
    RECEIVED = "RECEIVED"
    PARSING = "PARSING"
    VALIDATING = "VALIDATING"
    STAGED = "STAGED"
    COMMITTING = "COMMITTING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    COMPLETED_WITH_ERRORS = "COMPLETED_WITH_ERRORS"


class Portfolio(Base):
    __tablename__ = "dim_portfolio"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=cuid)
    name: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    base_currency: Mapped[str] = mapped_column(String, default="USD", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    facts: Mapped[list["FactHolding"]] = relationship(back_populates="portfolio")


class Asset(Base):
    __tablename__ = "dim_asset"

    id: Mapped[str] = mapped_column(String, primary_key=True)  # e.g. AST00001-REAL_ESTATE
    source_id: Mapped[str] = mapped_column(String, nullable=False)  # raw Asset ID, e.g. AST00001
    asset_class: Mapped[AssetClass] = mapped_column(Enum(AssetClass, name="asset_class"), nullable=False)
    asset_name: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    real_estate: Mapped["AssetRealEstate"] = relationship(back_populates="asset", uselist=False, cascade="all, delete-orphan")
    private_equity: Mapped["AssetPrivateEquity"] = relationship(back_populates="asset", uselist=False, cascade="all, delete-orphan")
    private_debt: Mapped["AssetPrivateDebt"] = relationship(back_populates="asset", uselist=False, cascade="all, delete-orphan")
    infrastructure: Mapped["AssetInfrastructure"] = relationship(back_populates="asset", uselist=False, cascade="all, delete-orphan")
    facts: Mapped[list["FactHolding"]] = relationship(back_populates="asset")

    __table_args__ = (
        UniqueConstraint("source_id", "asset_class", name="uq_asset_source_class"),
        Index("ix_asset_class", "asset_class"),
    )


class AssetRealEstate(Base):
    __tablename__ = "dim_asset_real_estate"

    asset_id: Mapped[str] = mapped_column(ForeignKey("dim_asset.id", ondelete="CASCADE"), primary_key=True)
    property_type: Mapped[str] = mapped_column(String, nullable=False)
    region: Mapped[str] = mapped_column(String, nullable=False)
    country: Mapped[str] = mapped_column(String, nullable=False)
    market: Mapped[str] = mapped_column(String, nullable=False)
    sub_market: Mapped[str] = mapped_column(String, nullable=False)
    investment_style: Mapped[str] = mapped_column(String, nullable=False)

    asset: Mapped["Asset"] = relationship(back_populates="real_estate")


class AssetPrivateEquity(Base):
    __tablename__ = "dim_asset_private_equity"

    asset_id: Mapped[str] = mapped_column(ForeignKey("dim_asset.id", ondelete="CASCADE"), primary_key=True)
    strategy: Mapped[str] = mapped_column(String, nullable=False)
    sector: Mapped[str] = mapped_column(String, nullable=False)
    region: Mapped[str] = mapped_column(String, nullable=False)
    country: Mapped[str] = mapped_column(String, nullable=False)
    stage: Mapped[str] = mapped_column(String, nullable=False)

    asset: Mapped["Asset"] = relationship(back_populates="private_equity")


class AssetPrivateDebt(Base):
    __tablename__ = "dim_asset_private_debt"

    asset_id: Mapped[str] = mapped_column(ForeignKey("dim_asset.id", ondelete="CASCADE"), primary_key=True)
    strategy: Mapped[str] = mapped_column(String, nullable=False)
    debt_type: Mapped[str] = mapped_column(String, nullable=False)
    borrower_sector: Mapped[str] = mapped_column(String, nullable=False)
    region: Mapped[str] = mapped_column(String, nullable=False)
    country: Mapped[str] = mapped_column(String, nullable=False)
    interest_type: Mapped[str] = mapped_column(String, nullable=False)

    asset: Mapped["Asset"] = relationship(back_populates="private_debt")


class AssetInfrastructure(Base):
    __tablename__ = "dim_asset_infrastructure"

    asset_id: Mapped[str] = mapped_column(ForeignKey("dim_asset.id", ondelete="CASCADE"), primary_key=True)
    sector: Mapped[str] = mapped_column(String, nullable=False)
    subsector: Mapped[str] = mapped_column(String, nullable=False)
    region: Mapped[str] = mapped_column(String, nullable=False)
    country: Mapped[str] = mapped_column(String, nullable=False)
    asset_stage: Mapped[str] = mapped_column(String, nullable=False)
    revenue_model: Mapped[str] = mapped_column(String, nullable=False)

    asset: Mapped["Asset"] = relationship(back_populates="infrastructure")


class IngestionJob(Base):
    __tablename__ = "ingestion_job"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=cuid)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    asset_class: Mapped[AssetClass] = mapped_column(Enum(AssetClass, name="asset_class"), nullable=False)
    storage_path: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[IngestionStatus] = mapped_column(
        Enum(IngestionStatus, name="ingestion_status"), default=IngestionStatus.RECEIVED, nullable=False
    )
    total_rows: Mapped[int] = mapped_column(Integer, default=0)
    valid_rows: Mapped[int] = mapped_column(Integer, default=0)
    error_rows: Mapped[int] = mapped_column(Integer, default=0)
    duplicate_rows: Mapped[int] = mapped_column(Integer, default=0)
    error_message: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    row_errors: Mapped[list["IngestionRowError"]] = relationship(back_populates="job", cascade="all, delete-orphan")
    facts: Mapped[list["FactHolding"]] = relationship(back_populates="ingestion_job")


class IngestionRowError(Base):
    __tablename__ = "ingestion_row_errors"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=cuid)
    job_id: Mapped[str] = mapped_column(ForeignKey("ingestion_job.id", ondelete="CASCADE"), nullable=False)
    row_number: Mapped[int] = mapped_column(Integer, nullable=False)
    column_name: Mapped[str | None] = mapped_column(String, nullable=True)
    raw_value: Mapped[str | None] = mapped_column(String, nullable=True)
    error_code: Mapped[str] = mapped_column(String, nullable=False)
    error_message: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    job: Mapped["IngestionJob"] = relationship(back_populates="row_errors")

    __table_args__ = (Index("ix_row_errors_job", "job_id"),)


class FactHolding(Base):
    __tablename__ = "fact_holdings"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=cuid)
    analysis_date: Mapped[date] = mapped_column(Date, nullable=False)
    portfolio_id: Mapped[str] = mapped_column(ForeignKey("dim_portfolio.id"), nullable=False)
    asset_id: Mapped[str] = mapped_column(ForeignKey("dim_asset.id"), nullable=False)
    asset_class: Mapped[AssetClass] = mapped_column(Enum(AssetClass, name="asset_class"), nullable=False)

    holdings: Mapped[float] = mapped_column(Numeric(20, 4), nullable=False)
    market_value: Mapped[float] = mapped_column(Numeric(20, 4), nullable=False)
    portfolio_weight_pct: Mapped[float] = mapped_column(Numeric(10, 4), nullable=False)
    return_pct: Mapped[float] = mapped_column(Numeric(10, 4), nullable=False)
    contribution_to_return: Mapped[float] = mapped_column(Numeric(12, 6), nullable=False)
    risk_pct: Mapped[float] = mapped_column(Numeric(10, 4), nullable=False)
    contribution_to_risk: Mapped[float] = mapped_column(Numeric(12, 6), nullable=False)

    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_latest: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ingestion_job_id: Mapped[str | None] = mapped_column(ForeignKey("ingestion_job.id"), nullable=True)
    source_row_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    portfolio: Mapped["Portfolio"] = relationship(back_populates="facts")
    asset: Mapped["Asset"] = relationship(back_populates="facts")
    ingestion_job: Mapped["IngestionJob"] = relationship(back_populates="facts")

    __table_args__ = (
        Index("ix_fact_is_latest", "is_latest"),
        Index("ix_fact_is_latest_class_date", "is_latest", "asset_class", "analysis_date"),
        Index("ix_fact_is_latest_portfolio", "is_latest", "portfolio_id"),
        Index("ix_fact_is_latest_date", "is_latest", "analysis_date"),
        Index("ix_fact_is_latest_asset", "is_latest", "asset_id"),
        Index("ix_fact_portfolio_date", "portfolio_id", "analysis_date"),
        Index("ix_fact_asset_date", "asset_id", "analysis_date"),
        Index("ix_fact_class_date", "asset_class", "analysis_date"),
        Index("ix_fact_date", "analysis_date"),
    )
