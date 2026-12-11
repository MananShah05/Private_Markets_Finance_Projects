# Private Markets Portfolio Analytics

A full-stack portfolio analytics platform that ingests, validates, stores, and visualizes private-market holdings across **Real Estate**, **Private Equity**, **Private Debt**, and **Infrastructure** Excel workbooks.

Open [Project Walkthrough](http://localhost:3000/project) after starting the frontend for an interactive overview of the pipeline from Excel upload to portfolio intelligence.

---

## Project Structure

```text
.
├── README.md                          # Project documentation & setup guide
├── .gitignore
├── data/
│   ├── samples/                       # Baseline single-period sample workbooks (used by db:seed)
│   │   ├── Infrastructure_Enterprise_Sample.xlsx
│   │   ├── Private_Debt_Enterprise_Sample.xlsx
│   │   ├── Private_Equity_Enterprise_Sample.xlsx
│   │   └── Real_Estate_Enterprise_Sample.xlsx
│   └── history-tests/                 # Generated 6-month multi-period workbooks for trend testing
│       ├── Infrastructure_Enterprise_History_Test.xlsx
│       ├── Private_Debt_Enterprise_History_Test.xlsx
│       ├── Private_Equity_Enterprise_History_Test.xlsx
│       └── Real_Estate_Enterprise_History_Test.xlsx
├── reports/
│   └── audit.json                     # Saved npm dependency audit report
└── dashboard/                         # Application monorepo (npm workspaces)
    ├── package.json                   # Root workspace scripts (dev:web, dev:api, build:web, db:migrate, db:seed)
    ├── docker-compose.yml             # Optional PostgreSQL 16 service
    └── apps/
        ├── api/                       # FastAPI backend, SQLAlchemy models, Alembic migrations & ingestion pipeline
        │   ├── alembic/               # Database migration scripts
        │   ├── app/
        │   │   ├── config/            # Asset-class schemas and field definitions
        │   │   ├── ingestion/         # Workbook parser, row validator, commit & job runner
        │   │   ├── routers/           # API endpoints (aggregates, analytics, assets, data_quality, drilldown, filters, ingestion)
        │   │   ├── scripts/           # seed.py and enrich_sample_history.py
        │   │   ├── db.py
        │   │   ├── main.py
        │   │   ├── models.py
        │   │   └── settings.py
        │   ├── uploads/               # Uploaded & seeded workbook storage
        │   ├── .env                   # Local SQLite/upload configuration
        │   ├── alembic.ini
        │   ├── package.json
        │   └── requirements.txt
        └── web/                       # Next.js 15 + React 18 frontend
            ├── README.md              # Frontend & presentation quick-start notes
            ├── next.config.mjs
            ├── tailwind.config.ts
            └── src/
                ├── app/               # App Router pages (/project, /, /portfolio, /explorer, /trend, /risk-return, /drilldown, /ingestion, /data-quality)
                ├── components/        # Charts, filters, ingestion widgets, layout, and UI primitives
                └── lib/               # API client, React Query hooks, Zustand filter store, formatters, and types
```

---

## Tech Stack

- **Frontend (`dashboard/apps/web`)**: Next.js 15, React 18, TypeScript, Tailwind CSS, Apache ECharts (`echarts-for-react`), TanStack Query, Zustand, Framer Motion, Lucide Icons
- **Backend (`dashboard/apps/api`)**: FastAPI, Uvicorn, SQLAlchemy 2, Alembic, Pydantic Settings, OpenPyXL
- **Database**: SQLite (configured by default in `dashboard/apps/api/.env`) or PostgreSQL 16 (via `dashboard/docker-compose.yml`)

---

## Getting Started (Windows PowerShell)

All application workspace commands run from the `dashboard/` directory.

### 1. Start the Frontend

```powershell
cd dashboard
npm.cmd ci
npm.cmd run dev:web
```

The frontend runs on [http://localhost:3000](http://localhost:3000). The `/project` walkthrough page also works standalone in **Example** mode before connecting the backend.

### 2. First-Time Backend Setup

From the `dashboard/` directory:

```powershell
py -3.10 -m venv apps/api/venv
apps/api/venv/Scripts/python.exe -m pip install -r apps/api/requirements.txt
```

Run migrations and seed the database from `data/samples/`:

```powershell
npm.cmd run db:migrate
npm.cmd run db:seed
```

### 3. Start the Backend

Open a second PowerShell terminal in `dashboard/` and run:

```powershell
npm.cmd run dev:api
```

The API listens on [http://127.0.0.1:4000](http://127.0.0.1:4000) (health check at `/api/health`).

### Optional: Isolated SQLite Demo Database

To run against a clean, separate SQLite database without modifying the default `alt_dashboard.db`:

```powershell
cd dashboard
$env:DATABASE_URL = 'sqlite:///./professor-demo.db'
$env:UPLOAD_DIR = './professor-demo-uploads'
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev:api
```

### Optional: PostgreSQL via Docker Compose

`dashboard/apps/api/app/settings.py` defaults to PostgreSQL if `dashboard/apps/api/.env` is not overriding `DATABASE_URL`:

```powershell
cd dashboard
docker compose up -d
```

---

## Scripts & Workbook Utilities

| Command (from `dashboard/`) | Description |
| --- | --- |
| `npm.cmd run dev:web` | Start Next.js development server on port `3000` |
| `npm.cmd run build:web` | Create production Next.js build |
| `npm.cmd run lint --workspace=apps/web` | Run ESLint checks on the frontend |
| `npm.cmd run dev:api` | Start FastAPI development server with reload on port `4000` |
| `npm.cmd run db:migrate` | Apply Alembic database migrations (`alembic upgrade head`) |
| `npm.cmd run db:seed` | Ingest the 4 workbooks in `data/samples/` through the ingestion pipeline |
| `apps\api\venv\Scripts\python.exe apps\api\app\scripts\enrich_sample_history.py` | Regenerate the 6-month multi-period test workbooks in `data/history-tests/` from `data/samples/` |

---

## Dashboard Pages

- **Project Walkthrough (`/project`)**: Pipeline overview and switchable Example vs. Live portfolio snapshot
- **Overview (`/`)**: Portfolio-wide KPIs, asset-class allocation, and top holdings summary
- **Portfolio Intelligence (`/portfolio`)**: Cross-asset allocation, attribution, and portfolio-level breakdowns
- **Asset Class Explorer (`/explorer`)**: Asset-class-specific attributes, filtering, and search
- **Trend & Performance (`/trend`)**: Historical snapshots and performance/exposure trends over time
- **Risk & Return (`/risk-return`)**: Holding-level risk vs. return scatter and return-to-risk ratios
- **Drilldown (`/drilldown`)**: Detailed holding and asset inspection
- **Ingestion Monitor (`/ingestion`)**: Upload Excel workbooks (manual or auto-detected asset class) and track job status
- **Data Quality View (`/data-quality`)**: Trace row-level validation errors by job, column, and error code
