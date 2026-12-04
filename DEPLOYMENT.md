# Deployment: FastAPI + React as one service

Production is a **single web service**:

```
Browser ──> FastAPI (uvicorn)
              ├── /api/*    -> Python engine
              ├── /docs     -> OpenAPI docs
              └── /*        -> web/dist (built React app)
```

Node is only used during the build step (`npm run build`). There is no Node server in production.

## Local development

Two processes, with Vite proxying `/api` to FastAPI:

```bash
# terminal 1 - API
source .venv/bin/activate
uvicorn api.main:app --reload --port 8000

# terminal 2 - React dev server
cd web
npm install
npm run dev            # http://localhost:5173
```

## Local production check

```bash
cd web
npm ci
npm run build          # writes web/dist
cd ..
source .venv/bin/activate
uvicorn api.main:app --host 0.0.0.0 --port 8000
```

Open <http://localhost:8000>. FastAPI serves the built frontend and the API from the same origin, so no CORS or API URL configuration is needed.

If `web/dist` is missing, `/` returns a JSON message telling you to build the frontend; `/api/*` and `/docs` still work.

## Option 1: Render (recommended)

1. Push the repository to GitHub.
2. In Render, choose **New > Blueprint** and select the repo.
3. Render reads [`render.yaml`](render.yaml), builds the [`Dockerfile`](Dockerfile), and deploys one service.
4. Health check: `/api/health`.

The Docker image uses `requirements-api.txt` (FastAPI runtime only), not the heavier Streamlit requirements in `requirements.txt`.

## Option 2: Railway

1. Push the repository to GitHub.
2. In Railway, choose **New Project > Deploy from GitHub repo**.
3. Railway detects the `Dockerfile` automatically.
4. Railway sets `PORT`; the container binds to it.

## Option 3: Any Docker host

```bash
docker build -t roof-ray .
docker run --rm -p 8000:8000 -e PORT=8000 roof-ray
```

## Notes

- `requirements-api.txt` is the deployment dependency set.
- `requirements.txt` still contains the full set used by the legacy Streamlit app (`app.py`).
- `WEB_DIST` can point FastAPI at a different build directory, e.g. `WEB_DIST=/app/web/dist`.
- API calls need outbound internet access to PVGIS / Open-Meteo for live sunlight and geocoding.
- Voice input uses the browser's built-in speech recognition, so no Whisper model or extra server dependency is deployed. Typing the transcript always works as a fallback.
- The React app is the deployment target. `app.py` (Streamlit) remains available for local use while feature parity is being completed.
