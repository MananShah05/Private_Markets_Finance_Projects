"""Ingests the 4 sample Excel files (from data/samples at the repository root)
through the real ingestion pipeline -- exercising the actual
parse/validate/commit code paths rather than inserting rows directly.
"""

import os
import shutil
import time

from app.db import SessionLocal
from app.settings import settings
from app.models import IngestionJob, IngestionStatus
from app.ingestion.run_ingestion import run_ingestion

SAMPLE_FILES = {
    "REAL_ESTATE": "Real_Estate_Enterprise_Sample.xlsx",
    "PRIVATE_EQUITY": "Private_Equity_Enterprise_Sample.xlsx",
    "PRIVATE_DEBT": "Private_Debt_Enterprise_Sample.xlsx",
    "INFRASTRUCTURE": "Infrastructure_Enterprise_Sample.xlsx",
}

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "..", ".."))
SAMPLES_DIR = os.path.join(PROJECT_ROOT, "data", "samples")


def main() -> None:
    os.makedirs(settings.upload_dir, exist_ok=True)

    for key, file_name in SAMPLE_FILES.items():
        source_path = os.path.join(SAMPLES_DIR, file_name)
        if not os.path.exists(source_path):
            print(f"Skipping {key}: sample file not found at {source_path}")
            continue

        dest_path = os.path.join(settings.upload_dir, f"seed-{int(time.time() * 1000)}-{file_name}")
        shutil.copyfile(source_path, dest_path)

        db = SessionLocal()
        try:
            job = IngestionJob(
                file_name=file_name,
                asset_class=key,
                storage_path=os.path.abspath(dest_path),
                status=IngestionStatus.RECEIVED,
            )
            db.add(job)
            db.commit()
            db.refresh(job)
            job_id = job.id
        finally:
            db.close()

        print(f"Ingesting {key} (job {job_id})...")
        run_ingestion(job_id)

        db = SessionLocal()
        try:
            final_job = db.get(IngestionJob, job_id)
            print(
                f"  -> status={final_job.status.value} total={final_job.total_rows} "
                f"valid={final_job.valid_rows} errors={final_job.error_rows}"
            )
        finally:
            db.close()

    print("Seed complete.")


if __name__ == "__main__":
    main()
