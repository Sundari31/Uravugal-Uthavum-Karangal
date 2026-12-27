# Uravugal Uthavum Karangal (உறவுகள் உதவும் கரங்கள்)
Every contribution matters. Every expense counts.

**Status: Phase 1 of 8 (foundation). Not ready for real donations.** Design: [docs/PLAN.md](docs/PLAN.md).

## Run locally
Needs Python 3.12+, Node 22+, and PostgreSQL 16 (or Docker).

```bash
docker compose up -d
docker compose exec db createdb -U uuk uuk_test

cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
alembic upgrade head
python -m scripts.seed_data
uvicorn app.main:app --reload        # API docs: http://localhost:8000/api/docs
```
In a second terminal:
```bash
cd frontend
npm install
npm run dev                          # http://localhost:5173
```

## Test
```bash
cd backend && pytest                 # wipes and rebuilds uuk_test only
cd frontend && npm test && npm run build
```

## What Phase 1 contains
- All tables and the first migration; database-enforced append-only ledger
- One backend finance calculation; organisation, categories, summary and statistics APIs
- Public layout, navigation, home hero and live financial overview, 404
- Other pages show "being prepared"
- No login, donations or payments yet

## Before deploying
Replace the backend host in `frontend/vercel.json`, set the backend environment variables from
`backend/.env.example` with `ENVIRONMENT=production`, and finish Phase 8.
