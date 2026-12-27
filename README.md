# Uravugal Uthavum Karangal (உறவுகள் உதவும் கரங்கள்)
Every contribution matters. Every expense counts.

**Status: Phase 3 of 8 (admin sign-in). Not ready for real donations.** Design: [docs/PLAN.md](docs/PLAN.md).

## Run locally
Needs Python 3.12+, Node 22+, and PostgreSQL 16 (or Docker).

```bash
docker compose up -d
docker compose exec db createdb -U uuk uuk_test

cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env                 # then set JWT_SECRET (command is in the file)
alembic upgrade head
python -m scripts.seed_data
python -m scripts.create_admin       # your first administrator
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

## What works
- Public pages: home, about, activities and details, transparency, contact, donate form, policy drafts
- Read APIs for published donations, expenses, activities and chart data; contact form with rate limit
- Admin: sign in at `/admin/login`, dashboard, session refresh, logout, audit log of sign-ins
- Reset a password: `python -m scripts.create_admin --reset`
- Not yet: recording money, payments, document uploads, reports

## Content to replace
- Hero photo: add an approved, consented image to `frontend/public/` and set `HERO_IMAGE` in `frontend/src/constants/site.js`
- About page placeholders: `frontend/src/pages/public/About.jsx`
- Policy drafts: `frontend/src/pages/public/Legal.jsx`

## Before deploying
- Set `CORS_ORIGINS` to the website address; sign-in is refused from other origins.
- Run uvicorn with `--proxy-headers` and trusted `--forwarded-allow-ips`, or the login limit treats all visitors as one.

Replace the backend host in `frontend/vercel.json`, set the backend environment variables from
`backend/.env.example` with `ENVIRONMENT=production`, and finish Phase 8.
