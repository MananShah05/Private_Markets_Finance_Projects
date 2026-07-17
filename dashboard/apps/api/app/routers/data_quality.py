from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import IngestionJob, IngestionRowError

router = APIRouter(prefix="/api/data-quality", tags=["data-quality"])


@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    jobs = db.query(IngestionJob).order_by(IngestionJob.created_at.desc()).limit(50).all()
    job_ids = [j.id for j in jobs]
    errors = db.query(IngestionRowError).filter(IngestionRowError.job_id.in_(job_ids)).all() if job_ids else []

    job_by_id = {j.id: j for j in jobs}

    by_column: dict[str, int] = defaultdict(int)
    by_error_code: dict[str, int] = defaultdict(int)
    by_asset_class: dict[str, int] = defaultdict(int)

    for e in errors:
        by_column[e.column_name or "(row-level)"] += 1
        by_error_code[e.error_code] += 1
        job = job_by_id.get(e.job_id)
        if job:
            by_asset_class[job.asset_class.value] += 1

    job_scores = [
        {
            "jobId": j.id,
            "fileName": j.file_name,
            "assetClass": j.asset_class.value,
            "status": j.status.value,
            "totalRows": j.total_rows,
            "validRows": j.valid_rows,
            "errorRows": j.error_rows,
            "duplicateRows": j.duplicate_rows,
            "qualityScore": (j.valid_rows / j.total_rows) if j.total_rows > 0 else None,
            "createdAt": j.created_at,
        }
        for j in jobs
    ]

    return {
        "errorsByColumn": [{"column": k, "count": v} for k, v in by_column.items()],
        "errorsByErrorCode": [{"errorCode": k, "count": v} for k, v in by_error_code.items()],
        "errorsByAssetClass": [{"assetClass": k, "count": v} for k, v in by_asset_class.items()],
        "jobs": job_scores,
    }
