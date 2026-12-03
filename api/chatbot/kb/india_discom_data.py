"""
India DISCOM Directory – State-wise electricity distribution utilities.

Source: India_DISCOM_District_Reference_RoofRay.docx
Compiled from: BEE, CERC, CEA, Delhi Transco Ltd. directories.
"""

INDIA_DISCOMS = {
    "andhra pradesh": {
        "discoms": ["APCPDCL", "APEPDCL", "APSPDCL"],
        "names": [
            "Andhra Pradesh Central Power Distribution Company Limited",
            "Andhra Pradesh Eastern Power Distribution Company Limited",
            "Andhra Pradesh Southern Power Distribution Company Limited",
        ],
        "note": "Multiple regional utilities. APNPDCL appears in older directories.",
        "region": "Southern India",
        "multiple": True,
    },
    "arunachal pradesh": {
        "discoms": ["DoP/AP"],
        "names": ["Department of Power, Government of Arunachal Pradesh"],
        "note": "State electricity department.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "assam": {
        "discoms": ["APDCL"],
        "names": ["Assam Power Distribution Company Limited"],
        "note": "Statewide utility.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "bihar": {
        "discoms": ["NBPDCL", "SBPDCL"],
        "names": [
            "North Bihar Power Distribution Company Limited",
            "South Bihar Power Distribution Company Limited",
        ],
        "note": "Regional split between North and South Bihar.",
        "region": "Eastern India",
        "multiple": True,
    },
    "chhattisgarh": {
        "discoms": ["CSPDCL"],
        "names": ["Chhattisgarh State Power Distribution Company Limited"],
        "note": "Statewide utility.",
        "region": "Central India",
        "multiple": False,
    },
    "goa": {
        "discoms": ["Goa Electricity Department"],
        "names": ["Electricity Department, Government of Goa"],
        "note": "Government department.",
        "region": "Western India",
        "multiple": False,
    },
    "gujarat": {
        "discoms": ["DGVCL", "MGVCL", "PGVCL", "UGVCL"],
        "names": [
            "Dakshin Gujarat Vij Company Limited",
            "Madhya Gujarat Vij Company Limited",
            "Paschim Gujarat Vij Company Limited",
            "Uttar Gujarat Vij Company Limited",
        ],
        "note": "Four regional companies. Verify service boundaries with bill or PIN code.",
        "region": "Western India",
        "multiple": True,
    },
    "haryana": {
        "discoms": ["DHBVNL", "UHBVNL"],
        "names": [
            "Dakshin Haryana Bijli Vitran Nigam",
            "Uttar Haryana Bijli Vitran Nigam",
        ],
        "note": "South Haryana and North Haryana regional split.",
        "region": "Northern India",
        "multiple": True,
    },
    "himachal pradesh": {
        "discoms": ["HPSEBL"],
        "names": ["Himachal Pradesh State Electricity Board Limited"],
        "note": "Statewide utility.",
        "region": "Northern India",
        "multiple": False,
    },
    "jharkhand": {
        "discoms": ["JBVNL"],
        "names": ["Jharkhand Bijli Vitran Nigam Limited"],
        "note": "Some urban/industrial areas may have separate licensed operators.",
        "region": "Eastern India",
        "multiple": False,
    },
    "karnataka": {
        "discoms": ["BESCOM", "CESC", "GESCOM", "HESCOM", "MESCOM"],
        "names": [
            "Bangalore Electricity Supply Company",
            "Chamundeshwari Electricity Supply Corporation",
            "Gulbarga Electricity Supply Company",
            "Hubli Electricity Supply Company",
            "Mangalore Electricity Supply Company",
        ],
        "note": "Five regional ESCOMs. District mapping must be confirmed against current boundaries.",
        "region": "Southern India",
        "multiple": True,
    },
    "kerala": {
        "discoms": ["KSEBL"],
        "names": ["Kerala State Electricity Board Limited"],
        "note": "Statewide utility.",
        "region": "Southern India",
        "multiple": False,
    },
    "madhya pradesh": {
        "discoms": [
            "MP Madhya Kshetra Vidyut Vitran Company",
            "MP Poorv Kshetra Vidyut Vitran Company",
            "MP Paschim Kshetra Vidyut Vitran Company",
        ],
        "names": [
            "Madhya Pradesh Madhya Kshetra Vidyut Vitran Company (Central)",
            "Madhya Pradesh Poorv Kshetra Vidyut Vitran Company (Eastern)",
            "Madhya Pradesh Paschim Kshetra Vidyut Vitran Company (Western)",
        ],
        "note": "Central, eastern and western regions.",
        "region": "Central India",
        "multiple": True,
    },
    "maharashtra": {
        "discoms": ["MSEDCL", "BEST", "Adani Electricity", "Tata Power"],
        "names": [
            "Maharashtra State Electricity Distribution Company Limited (Mahavitaran)",
            "Brihanmumbai Electric Supply and Transport",
            "Adani Electricity Mumbai",
            "Tata Power",
        ],
        "note": "Multiple licensees, especially in Mumbai. Verify exact DISCOM from bill.",
        "region": "Western India",
        "multiple": True,
    },
    "manipur": {
        "discoms": ["MSPDCL"],
        "names": ["Manipur State Power Distribution Company Limited"],
        "note": "State utility.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "meghalaya": {
        "discoms": ["MePDCL"],
        "names": ["Meghalaya Power Distribution Corporation Limited"],
        "note": "State utility.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "mizoram": {
        "discoms": ["Mizoram Power & Electricity Department"],
        "names": ["Power & Electricity Department, Government of Mizoram"],
        "note": "Government department.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "nagaland": {
        "discoms": ["Nagaland Power Department"],
        "names": ["Department of Power, Government of Nagaland"],
        "note": "Government department.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "odisha": {
        "discoms": ["TPCODL", "TPNODL", "TPWODL", "TPSODL"],
        "names": [
            "TP Central Odisha Distribution Limited",
            "TP Northern Odisha Distribution Limited",
            "TP Western Odisha Distribution Limited",
            "TP Southern Odisha Distribution Limited",
        ],
        "note": "Four regional distribution companies.",
        "region": "Eastern India",
        "multiple": True,
    },
    "punjab": {
        "discoms": ["PSPCL"],
        "names": ["Punjab State Power Corporation Limited"],
        "note": "Statewide utility.",
        "region": "Northern India",
        "multiple": False,
    },
    "rajasthan": {
        "discoms": ["JVVNL", "AVVNL", "JDVVNL"],
        "names": [
            "Jaipur Vidyut Vitran Nigam Limited",
            "Ajmer Vidyut Vitran Nigam Limited",
            "Jodhpur Vidyut Vitran Nigam Limited",
        ],
        "note": "Three regional distribution companies.",
        "region": "Northern India",
        "multiple": True,
    },
    "sikkim": {
        "discoms": ["Sikkim Power Department"],
        "names": ["Power Department, Government of Sikkim"],
        "note": "Government department.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "tamil nadu": {
        "discoms": ["TNPDCL"],
        "names": ["Tamil Nadu Power Distribution Corporation Limited (formerly TANGEDCO)"],
        "note": "State distribution utility.",
        "region": "Southern India",
        "multiple": False,
    },
    "telangana": {
        "discoms": ["TGSPDCL", "TGNPDCL"],
        "names": [
            "Telangana State Southern Power Distribution Company Limited",
            "Telangana State Northern Power Distribution Company Limited",
        ],
        "note": "Southern and Northern utilities. Cooperative/other local arrangements may exist.",
        "region": "Southern India",
        "multiple": True,
    },
    "tripura": {
        "discoms": ["TSECL"],
        "names": ["Tripura State Electricity Corporation Limited"],
        "note": "Statewide utility.",
        "region": "North-Eastern India",
        "multiple": False,
    },
    "uttar pradesh": {
        "discoms": ["DVVNL", "MVVNL", "PVVNL", "PuVVNL", "KESCO", "NPCL"],
        "names": [
            "Dakshinanchal Vidyut Vitran Nigam Limited",
            "Madhyanchal Vidyut Vitran Nigam Limited",
            "Paschimanchal Vidyut Vitran Nigam Limited",
            "Purbanchal Vidyut Vitran Nigam Limited",
            "Kanpur Electricity Supply Company",
            "Noida Power Company Limited",
        ],
        "note": "Multiple regional utilities and private licensees. Verify with bill/PIN code.",
        "region": "Northern India",
        "multiple": True,
    },
    "uttarakhand": {
        "discoms": ["UPCL"],
        "names": ["Uttarakhand Power Corporation Limited"],
        "note": "Statewide utility.",
        "region": "Northern India",
        "multiple": False,
    },
    "west bengal": {
        "discoms": ["WBSEDCL", "CESC", "DPL"],
        "names": [
            "West Bengal State Electricity Distribution Company Limited",
            "Calcutta Electric Supply Corporation",
            "Durgapur Projects Limited",
        ],
        "note": "Multiple licensees. CESC serves Kolkata and surrounding areas.",
        "region": "Eastern India",
        "multiple": True,
    },
    "andaman and nicobar islands": {
        "discoms": ["A&N Electricity Department"],
        "names": ["Electricity Department, Andaman & Nicobar Administration"],
        "note": "Government electricity department.",
        "region": "Island Territory",
        "multiple": False,
    },
    "chandigarh": {
        "discoms": ["Chandigarh Electricity Department"],
        "names": ["Chandigarh electricity distribution utility / department"],
        "note": "Confirm current licensed operator.",
        "region": "Northern India",
        "multiple": False,
    },
    "dadra and nagar haveli and daman and diu": {
        "discoms": ["DNH & Daman Diu Electricity Department"],
        "names": ["DNH and Daman & Diu electricity distribution utility / department"],
        "note": "Verify current operator on bill.",
        "region": "Western India",
        "multiple": False,
    },
    "delhi": {
        "discoms": ["BRPL", "BYPL", "TPDDL", "NDMC"],
        "names": [
            "BSES Rajdhani Power Limited",
            "BSES Yamuna Power Limited",
            "Tata Power Delhi Distribution Limited",
            "New Delhi Municipal Council",
        ],
        "note": "Area-based distribution within NCT of Delhi. Verify by locality/PIN code.",
        "region": "Northern India",
        "multiple": True,
    },
    "jammu and kashmir": {
        "discoms": ["JPDCL", "KPDCL"],
        "names": [
            "Jammu Power Distribution Corporation Limited",
            "Kashmir Power Distribution Corporation Limited",
        ],
        "note": "Jammu and Kashmir regional utilities.",
        "region": "Northern India",
        "multiple": True,
    },
    "ladakh": {
        "discoms": ["LPDD"],
        "names": ["Ladakh Power Development Department"],
        "note": "Government electricity department.",
        "region": "Northern India",
        "multiple": False,
    },
    "lakshadweep": {
        "discoms": ["Lakshadweep Electricity Department"],
        "names": ["Lakshadweep Electricity Department"],
        "note": "Government electricity department.",
        "region": "Island Territory",
        "multiple": False,
    },
    "puducherry": {
        "discoms": ["Puducherry Electricity Department"],
        "names": ["Electricity Department, Puducherry"],
        "note": "Includes geographically separate regions (Puducherry, Karaikal, Mahe, Yanam).",
        "region": "Southern India",
        "multiple": False,
    },
}


def get_discom_for_state(state_name: str) -> dict | None:
    """Get DISCOM information for a given state/UT name."""
    key = state_name.strip().lower()
    return INDIA_DISCOMS.get(key)


def search_discom(query: str) -> list[dict]:
    """Search for states matching a query string (state name or DISCOM code)."""
    query = query.strip().lower()
    results = []
    for state, info in INDIA_DISCOMS.items():
        if query in state:
            results.append({"state": state.title(), **info})
            continue
        for discom in info["discoms"]:
            if query in discom.lower():
                results.append({"state": state.title(), **info})
                break
    return results


def list_all_states() -> list[str]:
    """Get a list of all states/UTs in the directory."""
    return [s.title() for s in sorted(INDIA_DISCOMS.keys())]