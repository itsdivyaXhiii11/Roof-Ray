
**MOCK DATA — FICTIONAL — FOR SOFTWARE TESTING ONLY — DO NOT USE FOR REAL SOLAR DECISIONS.**

## Metadata

- doc_id: MOCK-03
- title: Mock local utility / DISCOM directory
- topic: utility_directory
- region: Veloria (fictional): Marnwick, Tolvane, Quillbrook, Harrowmere
- utility: see entries
- effective_date: n/a
- source: see each entry (all MOCK)
- last_checked: see each entry (all mock dates)
- status: see each entry
- mock: true

All names, phones, emails, addresses and websites are fictional. Phone numbers are deliberately non-dialable.

## MOCK-03-C1 · Entry U-01

- region: Marnwick
- utility: Brightvale Power Distribution Co. (BPDC)
- service_area: Marnwick city wards 1–12 and Dunsby Heights (fictional)
- phone: 000-000-0001-FAKE
- email: support@brightvale.example.invalid
- address: 0 Placeholder Street, Marnwick (FICTIONAL)
- website: https://brightvale.example.invalid
- source: MOCK-DIR-A (fictional)
- last_checked: 2026-12-01 (mock)
- status: MOCK-OK

## MOCK-03-C2 · Entry U-02

- region: Tolvane
- utility: Tolvane Grid Services (TGS)
- service_area: Tolvane city and Reedlake suburb (fictional)
- phone: 000-000-0002-FAKE
- email: help@tolvane-grid.example.invalid
- address: 0 Nowhere Avenue, Tolvane (FICTIONAL)
- website: https://tolvane-grid.example.invalid
- source: MOCK-DIR-B (fictional)
- last_checked: 2026-01-15 (mock)
- status: MOCK-STALE

## MOCK-03-C3 · Entry U-03

- region: Quillbrook (north of the fictional Ashen River)
- utility: Northmere Electric Board (NEB)
- service_area: Quillbrook North (fictional)
- phone: 000-000-0003-FAKE
- email: info@northmere.example.invalid
- address: 0 Imaginary Road, Quillbrook (FICTIONAL)
- website: https://northmere.example.invalid
- source: MOCK-DIR-B (fictional)
- last_checked: 2026-06-10 (mock)
- status: MOCK-UNVERIFIED

## MOCK-03-C4 · Entry U-04 (conflicts with U-03)

- region: Quillbrook (south of the fictional Ashen River)
- utility: Brightvale Power Distribution Co. (BPDC)
- service_area: "Quillbrook South" per source MOCK-DIR-C; source MOCK-DIR-B lists all of Quillbrook under NEB
- source: MOCK-DIR-C (fictional)
- last_checked: 2026-09-20 (mock)
- status: MOCK-CONFLICTING

## MOCK-03-C5 · Harrowmere

- region: Harrowmere
- No entry exists in this mock directory. status: no record.

## MOCK-03-C6 · When the chatbot must say it cannot identify the utility with confidence

1. The city is not in the directory (e.g., Harrowmere).
2. The city has more than one possible utility or a border area (e.g., Quillbrook with no zone given).
3. The entry status is MOCK-UNVERIFIED, MOCK-STALE or MOCK-CONFLICTING and the user needs a firm answer.
4. The user gives only a state or a very broad area.

## MOCK-03-C7 · Example responses

User: "I live in Quillbrook. Who is my electricity provider?"
Chatbot: "I can't identify your provider with confidence. In my test data, Quillbrook has conflicting records: some list one utility, others list another, depending on which side of the river you live. Please check your latest electricity bill or ask your local DISCOM to confirm."

User: "Who supplies power in Harrowmere?"
Chatbot: "I don't have verified information for Harrowmere. Your electricity bill should name your DISCOM. You can also contact your local electricity office."

User: "What's the Tolvane Grid Services phone number?"
Chatbot: "My test record lists a placeholder number, but that record is marked stale and is fictional, so I can't give a number you should rely on. Please find the official contact on your bill or your DISCOM's official website."
