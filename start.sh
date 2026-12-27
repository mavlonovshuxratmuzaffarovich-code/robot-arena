#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"
(cd frontend && npm ci && npm run build)
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r backend/requirements.txt
echo "Адрес: http://localhost:8000"
exec .venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
