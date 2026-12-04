# Rooftop Solar Estimator (CE 02)

Independent estimate of solar generation, savings and payback as ranges, with stated assumptions.

> Estimate only. Not financial advice. Not a quote.

## Setup
```
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pytest -q
```

## Run

There are two frontends during the transition:

| App | Stack | Run |
|---|---|---|
| Deployable app | FastAPI + React (`api/`, `web/`) | see [DEPLOYMENT.md](DEPLOYMENT.md) |
| Legacy app | Streamlit (`app.py`) | `streamlit run app.py` |

Quick local start for the deployable app:
```
# terminal 1
uvicorn api.main:app --reload --port 8000

# terminal 2
cd web && npm install && npm run dev
```

For a single production URL, build the frontend and let FastAPI serve it:
```
cd web && npm ci && npm run build && cd ..
uvicorn api.main:app --host 0.0.0.0 --port 8000
```
Then open http://localhost:8000.

Status: engine and API are implemented. The React app now exposes the full estimator plus ranges, sensitivity, shading, battery, quote audit, consumption, backup, sharing, commercial, complaints, voice input and multilingual summary. Streamlit remains available as the legacy UI.

## Phases
| Phase | Work | Owner | Files |
|---|---|---|---|
| [1](docs/phases/phase-01-scope-research-data.md) | scope research data | A | config/*.yaml, settings.py, fetch_data.py, docs/sources.md, fixtures/x_case.json |
| [2](docs/phases/phase-02-architecture-data-model.md) | architecture data model | B | schemas.py, engine/mock.py, engine/pipeline.py |
| [3](docs/phases/phase-03-generation-engine.md) | generation engine | A | engine/generation.py, tests/test_generation.py |
| [4](docs/phases/phase-04-load-tariff-netmetering.md) | load tariff netmetering | A | engine/tariff.py, tests/test_tariff.py |
| [5](docs/phases/phase-05-finance-montecarlo.md) | finance montecarlo | A | engine/finance.py, engine/montecarlo.py, tests/test_finance.py |
| [6](docs/phases/phase-06-shading-opencv.md) | shading opencv | B | engine/shading.py, tests/test_shading.py |
| [7](docs/phases/phase-07-quote-auditor-battery.md) | quote auditor battery | A | modules/auditor.py, modules/battery.py, tests/test_auditor.py |
| [8](docs/phases/phase-08-llm-readers-explainer.md) | llm readers explainer | B | modules/bill_reader.py, modules/explainer.py, tests/test_readers.py |
| [9](docs/phases/phase-09-ui-report.md) | ui report | B | app.py |
| [10](docs/phases/phase-10-validation-demo-deck.md) | validation demo deck | B | docs/validation.md, docs/demo-script.md |

## Round 1 split
Person A: Phases 1, 3, 4. Person B: Phases 2, 5, 9.
(Phase 5 belongs to A in the full plan, but B writes it in round 1.)

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/contract.md](docs/contract.md).

## Frontend (React + Vite, deployed with FastAPI)
```
cd web
npm install
npm run dev      # http://localhost:5173, /api proxied to :8000
```
Build for production with `npm run build`; FastAPI serves `web/dist` at `/`. Deployment details: [DEPLOYMENT.md](DEPLOYMENT.md).

## Rooftop visualiser (PM Surya Ghar style)
The app now mirrors the National Portal's rooftop-visualisation flow:

1. **Rooftop Visualisation form** — State, District, DISCOM, Consumer No,
   Sanctioned Load, Latitude and Longitude, with Clear / Find my Rooftop.
2. **How would you like to view your roof?** — Best resolution, Google Solar
   analytics or Simple 2D.
3. **Draw on your Rooftop** — pan/zoom Esri satellite imagery, drag a rectangle
   over the roof, and see panels laid out automatically (500 W, 2 m × 1 m).
4. **Solar Rooftop System Details** — capacity, annual generation, cost,
   PM Surya Ghar subsidy, consumer share, payback, IRR, CUF, cumulative savings,
   monthly generation/bill charts, consumption table, costing parameters and
   component details. Download report produces a PDF.

Sizing follows the sanctioned load (about 1.2× the connection, capped at 10 kW
for the residential subsidy), not the entire drawn roof. Demo values are
pre-filled for Bengaluru; change the latitude/longitude to use another roof.
This is a visual clone for the project — it is not affiliated with the official
portal, and consumer numbers are not verified. Imagery © Esri, Maxar, Earthstar
Geographics. The previous detailed estimator remains under **Roof → Detailed
Estimate**.
