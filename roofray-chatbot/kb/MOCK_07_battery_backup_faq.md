
**MOCK DATA — FICTIONAL — FOR SOFTWARE TESTING ONLY — DO NOT USE FOR REAL SOLAR DECISIONS.**

## Metadata

- doc_id: MOCK-07
- title: Battery and backup FAQ (MOCK)
- topic: battery_backup
- region: Veloria (fictional); examples use Marnwick and Tolvane
- utility: BPDC; TGS
- effective_date: n/a
- source: MOCK-INTERNAL-FICTIONAL-001
- last_checked: 2026-12-01 (mock)
- status: MOCK-OK
- mock: true

All numbers below are fictional.

## MOCK-07-C1 · Backup power versus bill savings

- **Backup power** keeps selected appliances running during a grid outage. It is about resilience.
- **Bill savings** come from using or exporting solar units under your tariff and export rule. See MOCK-04.
- A battery mainly adds backup. It may add little or even negative bill savings, depending on local rules and battery losses.

## MOCK-07-C2 · Do panels alone give backup?

Grid-connected systems without a battery or backup-capable inverter typically stop supplying the home during an outage. Whether a given system can run during outages depends on its equipment. Ask a qualified solar professional.

## MOCK-07-C3 · Fictional battery example

- Usable battery capacity: 5 kWh (mock).
- Mock battery cost: 60,000 MC.
- Runtime = usable kWh ÷ load in kW (losses ignored here):

| Load (mock)          | Power  | Runtime    |
| -------------------- | ------ | ---------- |
| Lights, fans, router | 0.4 kW | 12.5 hours |
| Plus fridge          | 0.8 kW | 6.25 hours |
| One air conditioner  | 1.5 kW | 3.33 hours |

## MOCK-07-C4 · Fictional bill effect by local rule

- **Marnwick (BPDC net metering, 1:1 banking):** exports are banked at full unit value, so storing them in a battery adds about 0 MC/year of savings in this mock example.
- **Tolvane (TGS net billing):** export credit is 2.50 MC per kWh, but an avoided import is worth 4.00 MC per kWh at the lowest slab. Shifting 2 kWh/day for 330 days = 660 kWh. Gain = 660 × (4.00 − 2.50) = 990 MC/year (losses ignored).
- Mock payback on bill savings alone: 60,000 ÷ 990 = about 60.6 years. This shows why batteries are usually bought for backup, not savings, in this mock dataset.

## MOCK-07-C5 · Q&A

**Q: Will a battery lower my bill?** In this mock data, only slightly or not at all. The main benefit is backup.
**Q: How long will a battery run my house?** It depends on battery size and what you connect. See the mock table; real answers need a professional's load assessment.
**Q: Does the mock subsidy cover batteries?** No. See MOCK-05.
**Q: Can the chatbot size a battery for me?** No. Direct the user to a qualified solar professional.
