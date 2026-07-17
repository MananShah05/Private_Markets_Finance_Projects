import os
import time
import re

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.config.asset_classes import asset_class_by_slug
from app.db import get_db
from app.ingestion.run_ingestion import run_ingestion
from app.models import IngestionJob, IngestionRowError, IngestionStatus
from app.settings import settings

router = APIRouter(prefix="/api/ingestion", tags=["ingestion"])

os.makedirs(settings.upload_dir, exist_ok=True)

_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def _safe_filename(name: str) -> str:
    base = os.path.basename(name)
    return _SAFE_NAME_RE.sub("_", base)


@router.post("/upload", status_code=202)
async def upload_file(
    background_tasks: BackgroundTasks,
    asset_class: str = Query(alias="assetClass"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    config = asset_class_by_slug(asset_class)
    if config is None:
        raise HTTPException(status_code=400, detail=f"Unknown assetClass slug: {asset_class}")

    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx files are accepted")

    contents = await file.read()
    if len(contents) > settings.max_upload_size_bytes:
        raise HTTPException(status_code=400, detail="File exceeds maximum upload size")

    safe_name = _safe_filename(file.filename)
    dest_path = os.path.join(settings.upload_dir, f"{int(time.time() * 1000)}-{safe_name}")
    with open(dest_path, "wb") as f:
        f.write(contents)

    job = IngestionJob(
        file_name=file.filename,
        asset_class=config.key,
        storage_path=os.path.abspath(dest_path),
        status=IngestionStatus.RECEIVED,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(run_ingestion, job.id)

    return {"jobId": job.id, "status": job.status.value}


@router.get("/jobs")
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.query(IngestionJob).order_by(IngestionJob.created_at.desc()).limit(100).all()
    return [
        {
            "id": j.id,
            "fileName": j.file_name,
            "assetClass": j.asset_class.value,
            "status": j.status.value,
            "totalRows": j.total_rows,
            "validRows": j.valid_rows,
            "errorRows": j.error_rows,
            "duplicateRows": j.duplicate_rows,
            "errorMessage": j.error_message,
            "createdAt": j.created_at,
            "updatedAt": j.updated_at,
        }
        for j in jobs
    ]


@router.get("/jobs/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.get(IngestionJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "id": job.id,
        "fileName": job.file_name,
        "assetClass": job.asset_class.value,
        "status": job.status.value,
        "totalRows": job.total_rows,
        "validRows": job.valid_rows,
        "errorRows": job.error_rows,
        "duplicateRows": job.duplicate_rows,
        "errorMessage": job.error_message,
        "createdAt": job.created_at,
        "updatedAt": job.updated_at,
    }


@router.get("/jobs/{job_id}/errors")
def get_job_errors(job_id: str, db: Session = Depends(get_db)):
    errors = (
        db.query(IngestionRowError)
        .filter(IngestionRowError.job_id == job_id)
        .order_by(IngestionRowError.row_number.asc())
        .limit(1000)
        .all()
    )
    return [
        {
            "rowNumber": e.row_number,
            "columnName": e.column_name,
            "rawValue": e.raw_value,
            "errorCode": e.error_code,
            "errorMessage": e.error_message,
        }
        for e in errors
    ]
