# REST API Reference
**Intelligent Survey Data Validation Platform**

Base URL: `http://localhost:8000/api`
Interactive Swagger Docs: `http://localhost:8000/docs`

---

## 1. Authentication
- `POST /api/auth/login`: Authenticate and obtain role session token.
- `GET /api/auth/me`: Retrieve current active user profile and permissions.

## 2. Ingestion & Validation
- `POST /api/ingestion/upload`: Multipart upload of CSV/XLSX/JSON survey schedule.
- `POST /api/ingestion/batch`: Trigger batch validation on pre-loaded server datasets.
- `GET /api/ingestion/status/{job_id}`: Query asynchronous job status and progress.
- `POST /api/validate/run`: Execute parameterized validation run with custom scope filters.

## 3. Anomaly Scrutiny & Adjudication
- `GET /api/anomalies`: List flagged anomalies with filter query params (`severity`, `state`, `enumerator_id`, `status`).
- `GET /api/anomalies/{flag_id}`: Retrieve detailed evidence and feature contributions for a specific record.
- `POST /api/anomalies/{flag_id}/review`: Submit supervisor adjudication (`decision`: `MARK NORMAL` | `CONFIRM ANOMALY` | `NEEDS INVESTIGATION`, `comments`).

## 4. Hierarchical Diagnostics
- `GET /api/enumerators`: Fetch enumerator leaderboard, peer z-scores, and velocity stats.
- `GET /api/enumerators/{enum_id}`: Fetch individual enumerator response distributions and flagged records.
- `GET /api/clusters`: Fetch cluster/FSU demographic shift scores and privacy coordinates.
- `GET /api/aggregates`: Fetch state and district aggregate indicators vs historical baselines.
- `GET /api/temporal`: Fetch monthly time-series trajectory with EWMA control bands.

## 5. Integrity Rules Engine
- `GET /api/rules`: List all active deterministic integrity rules.
- `POST /api/rules`: Define a new integrity rule.
- `PUT /api/rules/{id}`: Update rule condition or severity.
- `DELETE /api/rules/{id}`: Remove an integrity rule.

## 6. AI Insights & Reports
- `GET /api/insights`: Obtain synthesized executive insights from actual backend calculations.
- `GET /api/reports`: List all generated audit dossiers.
- `POST /api/reports`: Compile and export a new audit report (`PDF`, `CSV`, `JSON`).
- `GET /api/audit-logs`: Query immutable system activity logs.
- `GET /api/settings`: Retrieve active model weights and algorithm hyperparameters.
