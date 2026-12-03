# Person A: 5 phases (Thu 3 Dec, engine ready by 3:00 pm)

These 5 phases are a round 1 schedule. They are not the 10 roadmap phases in README.md.

## Phase 1 (now to 1:00): setup, config, data
Files: settings.py, config/*.yaml, fetch_data.py, data/, docs/sources.md

    git checkout -b person-a-engine
    # unzip roofray_person_a.zip into the repo root
    python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python fetch_data.py

Done when: data/tmy_source.txt says "PVGIS TMY" for both cities.

## Phase 2 (1:00 to 1:30): generation engine
File: engine/generation.py

    python -m engine.generation

Done when: about 1,300-1,600 kWh per kW a year, lowest in June-August, 5 kW = 2.5 x 2 kW.
Be able to explain: hourly sunlight, sun position, tilted-panel irradiance, cell temperature,
PVWatts DC power, losses, monthly sum, shading.

## Phase 3 (1:30 to 2:15): tariff, net metering, subsidy
File: engine/tariff.py

Hand checks: 0 kWh = 100, 100 = 550, 150 = 850, 250 = 1500.
Subsidy: 1 kW = 30,000, 2 kW = 60,000, 3 kW and above = 78,000.

## Phase 4 (2:15 to 3:00): test and push
Files: tests/test_generation.py, tests/test_tariff.py

    python -m pytest -q
    git add settings.py fetch_data.py config data/*.csv data/tmy_source.txt engine/generation.py engine/tariff.py tests/test_generation.py tests/test_tariff.py docs/sources.md
    git commit -m "Person A: config, data, generation, tariff, tests"
    git push -u origin person-a-engine

Then open a pull request for B to merge.

## Phase 5 (3:00 to 4:00): integrate and rehearse
- B sets USE_MOCK = False in engine/pipeline.py; run `streamlit run app.py` together.
- Check: savings below the old bill; generation low in monsoon; 5 kW pays back slowly.
- App assumptions list: monthly net metering with banking; year-end credit worth zero;
  fixed charge always paid; tariff and cost figures ILLUSTRATIVE; data source as in data/tmy_source.txt.

Say: "The physics is pvlib with PVGIS sunlight data. Tariff and cost numbers are illustrative
placeholders, flagged in the assumptions list, and swapped from config files without touching code."
(Say PVGIS only if tmy_source.txt confirms it.)

- Where do numbers come from? PVGIS (cached); editable YAML with status tags.
- How accurate? Standard PVWatts model, range sanity check; full cross-check is next.
- Why monthly netting? No hourly load data.
- What is missing? Photo shading, quote auditing, bill reading.

## If behind
Keep test_bill_points and test_generation_band. If PVGIS fails: `python fetch_data.py --fallback`
and tell the judges the sunlight data is synthetic.
