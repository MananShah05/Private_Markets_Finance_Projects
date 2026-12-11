# Private Markets Portfolio Analytics

Open [Project Walkthrough](http://localhost:3000/project) for the OJT presentation. It explains how Excel workbooks become portfolio analytics and opens with an illustrative allocation across real estate, private equity, private debt, and infrastructure. Use **Live data** to show the latest reporting date from the connected API.

## Start the frontend on Windows

From the dashboard workspace root:

```powershell
npm.cmd ci
npm.cmd run dev:web
```

The walkthrough example runs with the web app alone.

## Start the backend on Windows

For live data, open a second PowerShell terminal at the dashboard workspace root. With the Python environment and database configured, run:

```powershell
npm.cmd run dev:api
```

The backend listens on [http://127.0.0.1:4000](http://127.0.0.1:4000).

### First-time backend setup

Create the Python environment if needed:

```powershell
py -3.10 -m venv apps/api/venv
apps/api/venv/Scripts/python.exe -m pip install -r apps/api/requirements.txt
```

The API reads `apps/api/.env` and defaults to the PostgreSQL credentials in the workspace's Docker Compose file. To use a separate SQLite demo database, set these variables in the API terminal:

```powershell
$env:DATABASE_URL = 'sqlite:///./professor-demo.db'
$env:UPLOAD_DIR = './professor-demo-uploads'
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev:api
```

The seed command reads the four `*_Enterprise_Sample.xlsx` workbooks from `data/samples/` at the repository root (and `enrich_sample_history.py` outputs multi-period test workbooks to `data/history-tests/`). If those files are unavailable, upload representative workbooks in **Ingestion Monitor**. The frontend defaults to API port 4000 and supports overriding the URL through `NEXT_PUBLIC_API_URL`.

See the root [README.md](../../../README.md) for the complete repository layout and setup instructions.

## Presentation flow

1. Open **Project Walkthrough** and explain the workbook validation and data model.
2. In **Ingestion Monitor**, show a completed upload and its row counts. If the upload has errors, open **Data Quality View** to show how they can be traced.
3. Switch the walkthrough to **Live data** and explain the reporting date and allocation. Use **Trend & Performance** to show the historical snapshots.
4. Open **Risk & Return** to compare holding-level figures. Its ratio divides reported return by positive reported risk. Portfolio contribution views sum the corresponding holding-level contribution fields.
