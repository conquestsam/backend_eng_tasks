# Backend Engineering Assessment

Two independent backend services in a shared mono-repo:

| Service | Stack | Port |
|---|---|---|
| **InsightOps** (`python-service/`) | FastAPI · SQLAlchemy · Jinja2 | 8000 |
| **TalentFlow** (`ts-service/`) | NestJS · TypeORM · Gemini AI | 3000 |

Both share a single PostgreSQL instance via Docker Compose.

---

## Prerequisites

- Docker (for PostgreSQL)
- Python 3.12 + pip
- Node.js 22+ + npm
- (Optional) Gemini API key from [Google AI Studio](https://aistudio.google.com/)

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d postgres
```

DB: `assessment_db` · User: `assessment_user` · Password: `assessment_pass`

### 2. Python Service (InsightOps)

```bash
cd python-service
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Run migrations
python -m app.db.run_migrations up

# Start server
python -m uvicorn app.main:app --reload --port 8000

# Run tests
python -m pytest -v
```

**API Endpoints:**

| Method | Path | Description |
|---|---|---|
| `POST` | `/briefings` | Create briefing with points, risks, metrics |
| `GET` | `/briefings` | List (paginated: `?skip=0&limit=20`) |
| `GET` | `/briefings/{id}` | Get single briefing |
| `PATCH` | `/briefings/{id}` | Update briefing fields |
| `DELETE` | `/briefings/{id}` | Delete briefing (cascade) |
| `POST` | `/briefings/{id}/generate` | Mark as generated |
| `GET` | `/briefings/{id}/html` | Rendered HTML report |

**Example — Create a briefing:**
```bash
curl -X POST http://localhost:8000/briefings \
  -H "Content-Type: application/json" \
  -d '{
    "company_name": "Acme Corp",
    "ticker": "ACME",
    "sector": "Technology",
    "analyst_name": "Jane Doe",
    "summary": "Strong cloud growth trajectory.",
    "recommendation": "Buy",
    "key_points": [
      {"point_text": "Revenue up 30% YoY"},
      {"point_text": "APAC expansion underway"}
    ],
    "risks": [
      {"risk_text": "EU regulatory headwinds"}
    ],
    "metrics": [
      {"metric_name": "P/E Ratio", "metric_value": "25.3"},
      {"metric_name": "Market Cap", "metric_value": "$4.2B"}
    ]
  }'
```

### 3. TypeScript Service (TalentFlow)

```bash
cd ts-service
npm install
cp .env.example .env
# Optional: set GEMINI_API_KEY in .env for real LLM integration

# Run migrations
npm run migration:run

# Start server
npm run start:dev

# Run tests
npm test
npm run test:e2e
```

**Auth Headers** (required for all candidate endpoints):
- `x-user-id`: any string (e.g. `user-1`)
- `x-workspace-id`: workspace ID for scoping (e.g. `workspace-1`)

**API Endpoints:**

| Method | Path | Description |
|---|---|---|
| `POST` | `/candidates/:id/documents` | Upload candidate document |
| `GET` | `/candidates/:id/documents` | List documents |
| `GET` | `/candidates/:id/documents/:docId` | Get document |
| `POST` | `/candidates/:id/summaries/generate` | Trigger summary (202) |
| `GET` | `/candidates/:id/summaries` | List summaries (paginated) |
| `GET` | `/candidates/:id/summaries/:sumId` | Get summary |

**Example — Upload document and generate summary:**
```bash
# Upload document
curl -X POST http://localhost:3000/candidates/abc-123/documents \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-1" \
  -H "x-workspace-id: workspace-1" \
  -d '{
    "candidateId": "abc-123",
    "documentType": "resume",
    "fileName": "resume.pdf",
    "rawText": "Senior engineer with 10 years of experience in distributed systems..."
  }'

# Generate summary
curl -X POST http://localhost:3000/candidates/abc-123/summaries/generate \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-1" \
  -H "x-workspace-id: workspace-1" \
  -d '{}'
```

## Database Migrations

| Service | Up | Down |
|---|---|---|
| Python | `python -m app.db.run_migrations up` | `python -m app.db.run_migrations down --steps 1` |
| TypeScript | `npm run migration:run` | `npm run migration:revert` |

## Service Guides

- [python-service/README.md](python-service/README.md)
- [ts-service/README.md](ts-service/README.md)