"""Runs the full ingestion pipeline synchronously for a given job.

In a production deployment this body would be executed by a background
worker (Celery/RQ + Redis) triggered off the job creation event; kept
synchronous here (invoked via FastAPI BackgroundTasks) for a small-team MVP
deploy, but isolated behind this function so lifting it into a queue
consumer later is a non-breaking move.
"""

from app.db import SessionLocal
from app.config.asset_classes import ASSET_CLASSES, auto_detect_asset_class
from app.ingestion.parse_workbook import parse_workbook
from app.ingestion.validate_rows import check_structure, validate_rows
from app.ingestion.commit_rows import commit_rows
from app.models import AssetClass, IngestionJob, IngestionRowError, IngestionStatus


def run_ingestion(job_id: str) -> None:
    db = SessionLocal()
    try:
        job = db.get(IngestionJob, job_id)
        if job is None:
            return

        try:
            job.status = IngestionStatus.PARSING
            db.commit()

            sheet = parse_workbook(job.storage_path)

            structural = check_structure(sheet.headers, job.asset_class.value)
            if not structural.ok:
                detected_key = auto_detect_asset_class(sheet.headers)
                if detected_key and detected_key != job.asset_class.value:
                    detected_struct = check_structure(sheet.headers, detected_key)
                    if detected_struct.ok or len(detected_struct.missing_columns) < len(structural.missing_columns):
                        job.asset_class = AssetClass[detected_key]
                        db.commit()
                        structural = detected_struct

            if not structural.ok:
                job.status = IngestionStatus.FAILED
                job.error_message = f"Missing required columns: {', '.join(structural.missing_columns)}"
                job.total_rows = len(sheet.rows)
                db.commit()
                return


            job.status = IngestionStatus.VALIDATING
            job.total_rows = len(sheet.rows)
            db.commit()

            valid, errors = validate_rows(sheet.rows, job.asset_class.value)

            if errors:
                db.bulk_save_objects(
                    [
                        IngestionRowError(
                            job_id=job_id,
                            row_number=e.row_number,
                            column_name=e.column_name,
                            raw_value=e.raw_value,
                            error_code=e.error_code,
                            error_message=e.error_message,
                        )
                        for e in errors
                    ]
                )

            job.status = IngestionStatus.STAGED
            job.valid_rows = len(valid)
            job.error_rows = len({e.row_number for e in errors})
            db.commit()

            job.status = IngestionStatus.COMMITTING
            db.commit()

            _, duplicates_replaced = commit_rows(db, valid, job.asset_class.value, job_id)

            job.status = IngestionStatus.COMPLETED_WITH_ERRORS if errors else IngestionStatus.COMPLETED
            job.duplicate_rows = duplicates_replaced
            db.commit()

            from app.cache import invalidate_cache
            invalidate_cache()
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            job = db.get(IngestionJob, job_id)
            if job is not None:
                job.status = IngestionStatus.FAILED
                job.error_message = str(exc)
                db.commit()
    finally:
        db.close()
