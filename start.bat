@echo off
chcp 65001 >nul
cd /d "%~dp0"
pushd frontend
call npm ci || exit /b 1
call npm run build || exit /b 1
popd
if not exist .venv python -m venv .venv || exit /b 1
.venv\Scripts\python -m pip install -q -r backend\requirements.txt || exit /b 1
echo Адрес: http://localhost:8000
.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
