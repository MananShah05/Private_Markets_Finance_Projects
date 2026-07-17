from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import aggregates, assets, data_quality, drilldown, filters, ingestion

app = FastAPI(title="Alternatives Portfolio Analytics API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"ok": True}


app.include_router(ingestion.router)
app.include_router(filters.router)
app.include_router(aggregates.router)
app.include_router(assets.router)
app.include_router(drilldown.router)
app.include_router(data_quality.router)
