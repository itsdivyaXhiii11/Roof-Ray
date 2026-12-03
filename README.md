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
After the code is written: `python fetch_data.py`, then `streamlit run app.py`.

Status: skeleton only. Code is still to be written.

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

## Frontend (React + Vite)
```
cd frontend
npm install
npm run dev
```
Landing page only for now; it is not connected to the Python engine. Design notes: [docs/design-system.md](docs/design-system.md).
