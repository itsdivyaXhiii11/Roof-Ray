
**MOCK DATA — FICTIONAL — FOR SOFTWARE TESTING ONLY — DO NOT USE FOR REAL SOLAR DECISIONS.**

## Metadata

- doc_id: MOCK-04
- title: Mock tariff and net-metering rules
- topic: tariff_export_rules
- region: Marnwick; Tolvane; Quillbrook (unverified)
- utility: BPDC; TGS; NEB
- effective_date: see each section (mock)
- source: MOCK-TARIFF-A / MOCK-TARIFF-B (fictional)
- last_checked: see each section (mock)
- status: see each section
- mock: true

Currency: MC (Mock Credits). "Units" means kWh. Slab rates apply to billed units (net imports after any offset).

## MOCK-04-C1 · BPDC slab tariff (Marnwick)

- utility: Brightvale Power Distribution Co. (BPDC)
- region: Marnwick
- effective_date: 2026-04-01 (mock)
- source: MOCK-TARIFF-A
- last_checked: 2026-12-01 (mock)
- status: MOCK-OK

| Slab (kWh per month) | Rate (MC per kWh) |
| -------------------- | ----------------- |
| 0–100               | 3.00              |
| 101–200             | 5.00              |
| 201–400             | 7.00              |
| above 400            | 9.00              |

Fixed charge: 100 MC per month.
Check: 300 kWh = 100×3 + 100×5 + 100×7 = 1,500, plus 100 fixed = 1,600 MC.

## MOCK-04-C2 · BPDC export rule: net metering with banking

- Exported units offset imported units one-for-one within the billing month.
- Surplus units are banked (kWh) and carried to later months.
- Banked units expire on 31 March (mock fiscal year end). No cash payout.
- Maximum residential system size: 5 kW (mock).
- effective_date: 2026-04-01 (mock). status: MOCK-OK.

Banking example (3 kW-type month pair, fictional):

- Month 1: generation 360, consumption 300, so surplus 60 kWh is banked, bill energy = 0.
- Month 2: generation 280, consumption 340, so net import = 60 kWh. The 60 banked units cover it, billed energy = 0. Fixed 100 MC still applies.
- If 60 units were still banked on 31 March, they would expire unpaid.

## MOCK-04-C3 · TGS slab tariff (Tolvane)

- utility: Tolvane Grid Services (TGS)
- region: Tolvane
- effective_date: 2026-07-01 (mock)
- source: MOCK-TARIFF-B
- last_checked: 2026-01-15 (mock)
- status: MOCK-STALE (last_checked is older than the effective_date, so it needs re-verification)

| Slab (kWh per month) | Rate (MC per kWh) |
| -------------------- | ----------------- |
| 0–150               | 4.00              |
| 151–300             | 6.00              |
| above 300            | 8.50              |

Fixed charge: 150 MC per month.
Check: 300 kWh = 150×4 + 150×6 = 1,500, plus 150 fixed = 1,650 MC.

## MOCK-04-C4 · TGS export rule: net billing with export credit

- Imports are billed at full slab rates. Exports are credited at 2.50 MC per kWh as a bill credit.
- Credit offsets the whole bill, including fixed charge.
- Unused credit carries forward up to 6 months, then expires. No cash payout.
- status: MOCK-STALE.

Credit example: a month with 0 kWh imported has a bill of 150 (fixed). Exports of 108 kWh earn 270 MC credit. Bill = 0 and 120 MC credit carries forward.

## MOCK-04-C5 · NEB (Quillbrook North)

- utility: Northmere Electric Board (NEB)
- effective_date: unknown
- source: none on file
- last_checked: none
- status: MOCK-UNVERIFIED
- The dataset has no verified tariff or export rule. The chatbot must not guess one.

## MOCK-04-C6 · Local rules change savings: same home, two fictional cities

Home: 300 kWh/month use, 3 kW system, 270 kWh/month generation (from MOCK-02).

**Marnwick (BPDC net metering):** net import 30 kWh. Bill = 30×3 + 100 = 190 MC. Baseline 1,600. Savings = **1,410 MC/month**.

**Tolvane (TGS net billing):** assume 60% of generation used on-site at the time (mock) = 162 kWh. Exports = 108 kWh. Imports = 300 − 162 = 138 kWh.

- Bill before credit = 138×4 + 150 = 702 MC.
- Export credit = 108 × 2.50 = 270 MC.
- Bill after credit = 432 MC. Baseline 1,650. Savings = **1,218 MC/month**.

Differences come from different slabs, fixed charges and export rules together. The two tariffs and rules are different, so this is not a clean one-variable comparison. The point: always use the user's own local rules.
