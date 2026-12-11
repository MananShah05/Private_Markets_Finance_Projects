import asyncio
import json
import os
import re
import time

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config.asset_classes import asset_class_by_slug
from app.db import SessionLocal, get_db
from app.ingestion.run_ingestion import run_ingestion
from app.models import IngestionJob, IngestionRowError, IngestionStatus
from app.settings import settings

router = APIRouter(prefix="/api/ingestion", tags=["ingestion"])

os.makedirs(settings.upload_dir, exist_ok=True)

_SAFE_NAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def _safe_filename(name: str) -> str:
    base = os.path.basename(name)
    return _SAFE_NAME_RE.sub("_", base)


def _serialize_job(j: IngestionJob) -> dict:
    return {
        "id": j.id,
        "fileName": j.file_name,
        "assetClass": j.asset_class.value,
        "status": j.status.value,
        "totalRows": j.total_rows,
        "validRows": j.valid_rows,
        "errorRows": j.error_rows,
        "duplicateRows": j.duplicate_rows,
        "errorMessage": j.error_message,
        "createdAt": j.created_at.isoformat() if j.created_at else None,
        "updatedAt": j.updated_at.isoformat() if j.updated_at else None,
    }


@router.post("/upload", status_code=202)
async def upload_file(
    background_tasks: BackgroundTasks,
    asset_class: str = Query(default="auto", alias="assetClass"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    config = asset_class_by_slug(asset_class)

    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx files are accepted")

    contents = await file.read()
    if len(contents) > settings.max_upload_size_bytes:
        raise HTTPException(status_code=400, detail="File exceeds maximum upload size")

    safe_name = _safe_filename(file.filename)
    os.makedirs(settings.upload_dir, exist_ok=True)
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

    if os.environ.get("VERCEL"):
        run_ingestion(job.id)
        db.refresh(job)
    else:
        background_tasks.add_task(run_ingestion, job.id)

    return {"jobId": job.id, "status": job.status.value}


@router.get("/jobs")
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.query(IngestionJob).order_by(IngestionJob.created_at.desc()).limit(100).all()
    return [_serialize_job(j) for j in jobs]


@router.get("/jobs/stream")
async def stream_jobs():
    """Server-Sent Events endpoint — pushes job list updates as they change.

    The client connects once; the server pushes a ``data:`` event every
    2 seconds with the full job list JSON.  The browser's EventSource API
    will automatically reconnect on disconnect.

    Falls back gracefully: if sse_enabled=False the endpoint still works but
    clients should fall back to polling /api/ingestion/jobs instead.
    """
    if not settings.sse_enabled:
        raise HTTPException(status_code=501, detail="SSE is disabled on this server")

    async def event_generator():
        last_payload: str | None = None
        while True:
            db = SessionLocal()
            try:
                jobs = db.query(IngestionJob).order_by(IngestionJob.created_at.desc()).limit(100).all()
                payload = json.dumps([_serialize_job(j) for j in jobs])
                # Only push if data changed
                if payload != last_payload:
                    last_payload = payload
                    yield f"data: {payload}\n\n"
            finally:
                db.close()
            await asyncio.sleep(2)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",   # disable nginx buffering
        },
    )


@router.get("/jobs/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.get(IngestionJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return _serialize_job(job)


@router.delete("/jobs/{job_id}", status_code=204)
def delete_job(job_id: str, db: Session = Depends(get_db)):
    """Deletes an ingestion job and all its associated row errors.

    Only allows deletion of terminal states (COMPLETED, FAILED,
    COMPLETED_WITH_ERRORS) to prevent accidentally removing in-flight jobs.
    """
    job = db.get(IngestionJob, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    terminal = {IngestionStatus.COMPLETED, IngestionStatus.FAILED, IngestionStatus.COMPLETED_WITH_ERRORS}
    if job.status not in terminal:
        raise HTTPException(status_code=409, detail="Cannot delete an in-progress job")
    db.delete(job)
    db.commit()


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
