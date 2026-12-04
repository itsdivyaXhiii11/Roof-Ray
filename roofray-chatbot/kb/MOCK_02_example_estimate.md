
**MOCK DATA — FICTIONAL — FOR SOFTWARE TESTING ONLY — DO NOT USE FOR REAL SOLAR DECISIONS.**

## Metadata

- doc_id: MOCK-02
- title: Example estimate for a fictional home (MOCK)
- topic: example_estimate
- region: Marnwick (fictional)
- utility: Brightvale Power Distribution Co. (BPDC, fictional)
- effective_date: 2026-04-01 (mock, tariff from MOCK-04)
- source: MOCK-INTERNAL-FICTIONAL-001
- last_checked: 2026-12-01 (mock)
- status: MOCK-OK
- mock: true

These figures are illustrative only. They are NOT recommended sizes, NOT guaranteed, and NOT real prices or tariffs.

## MOCK-02-C1 · Fictional home

- Household: "Fernwick household" (fictional), Marnwick, served by BPDC.
- Total roof area: 45 m². Usable area after tanks and obstructions: 30 m².
- Shade: a fictional tree causes an assumed 10% yearly generation loss.
- Last 6 monthly bills (mock, using the BPDC tariff in MOCK-04):

| Month | Units (kWh) | Bill (MC) |
| ----- | ----------- | --------- |
| Jun   | 280         | 1,460     |
| Jul   | 260         | 1,320     |
| Aug   | 270         | 1,390     |
| Sep   | 300         | 1,600     |
| Oct   | 340         | 1,880     |
| Nov   | 350         | 1,950     |
| Total | 1,800       | 9,600     |

Average: 300 kWh/month, 1,600 MC/month, so 19,200 MC/year baseline.

## MOCK-02-C2 · Assumptions

1. Mock base yield: 1,200 kWh per kW per year.
2. Shade factor 0.90, so adjusted yield = 1,200 × 0.90 = 1,080 kWh per kW per year.
3. Space needed (mock): 7 m² per kW.
4. Every month is assumed identical: 300 kWh use and generation = annual ÷ 12. Real months differ, and slabs make bills non-linear.
5. BPDC rule used: net metering with banking (surplus units offset later imports; banked units expire; no cash payout). See MOCK-04.
6. Fixed charge of 100 MC/month still applies with solar.
7. Excluded: subsidy, panel ageing, repairs, inverter replacement, financing, tariff changes, cleaning costs.
8. Generation uncertainty shown as ±15% (mock).

## MOCK-02-C3 · Three sample system sizes (not recommendations)

| Item                            | 2 kW         | 3 kW         | 4 kW         |
| ------------------------------- | ------------ | ------------ | ------------ |
| Roof area needed (7 m²/kW)     | 14 m²       | 21 m²       | 28 m²       |
| Fits in 30 m² usable?          | Yes          | Yes          | Yes          |
| Annual generation (kW × 1,080) | 2,160 kWh    | 3,240 kWh    | 4,320 kWh    |
| ±15% range                     | 1,836–2,484 | 2,754–3,726 | 3,672–4,968 |
| Monthly generation (÷12)       | 180 kWh      | 270 kWh      | 360 kWh      |
| Mock system cost                | 110,000 MC   | 155,000 MC   | 205,000 MC   |

## MOCK-02-C4 · How savings are derived (BPDC slabs from MOCK-04: 0–100 at 3, 101–200 at 5, 201–400 at 7, above 400 at 9; fixed 100 MC)

Baseline, 300 kWh: 100×3 + 100×5 + 100×7 = 300 + 500 + 700 = 1,500, plus 100 fixed = **1,600 MC/month**.

**2 kW:** net import = 300 − 180 = 120 kWh. Energy = 100×3 + 20×5 = 400. Plus fixed 100 = 500. Savings = 1,600 − 500 = **1,100 MC/month = 13,200 MC/year**.

**3 kW:** net import = 300 − 270 = 30 kWh. Energy = 30×3 = 90. Plus fixed 100 = 190. Savings = 1,600 − 190 = **1,410 MC/month = 16,920 MC/year**.

**4 kW:** generation 360 exceeds use 300. Net import = 0, bill = fixed 100. Savings = 1,600 − 100 = **1,500 MC/month = 18,000 MC/year**. Surplus = 60 kWh/month (720 kWh/year) goes into the bank. In this example the bank is assumed to expire unused, so it is valued at 0.

## MOCK-02-C5 · Simple payback (no subsidy)

|                        | 2 kW              | 3 kW              | 4 kW              |
| ---------------------- | ----------------- | ----------------- | ----------------- |
| Cost ÷ annual savings | 110,000 ÷ 13,200 | 155,000 ÷ 16,920 | 205,000 ÷ 18,000 |
| Simple payback         | 8.33 years        | 9.16 years        | 11.39 years       |

Observation: going from 3 kW to 4 kW adds only 1,080 MC/year of savings (18,000 − 16,920) for 50,000 MC more cost, because the extra output is mostly surplus. This is a feature of this fictional example, not a general rule.

## MOCK-02-C6 · Things this example does not tell you

It does not say which size to buy. Real decisions need real bills, a real tariff, a site visit and a qualified professional. See MOCK-08.
