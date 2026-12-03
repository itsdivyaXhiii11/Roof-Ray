"""Phase 11 | API-level integration test for the sharing endpoint."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.append(str(ROOT))

from fastapi.testclient import TestClient
from api.main import app

client = TestClient(app)


def test_sharing_endpoint_returns_expected_structure():
    payload = {
        "name": "Bengaluru",
        "lat": 12.97,
        "lon": 77.59,
        "kw": 3,
        "rate": 5.8,
        "fixed": 150,
        "sload": 3,
        "bills": [2000] * 12,
        "own_units": [40] * 12,
        "neighbours": [
            {"name": "Home A", "monthly_use": 30},
            {"name": "Home B", "monthly_use": 50},
        ],
        "peer_price": 4,
        "export_credit": 2,
        "platform_fee_pct": 0.02,
        "loss_pct": 0.05,
    }
    r = client.post("/api/sharing", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert "totals" in data
    assert "monthly" in data
    assert "neighbours" in data
    assert "band" in data
    assert "verdict" in data
    assert "flags" in data
    assert len(data["monthly"]) == 12
    assert len(data["neighbours"]) == 2
    t = data["totals"]
    assert t["surplus_kwh"] > 0
    assert t["seller_gain"] >= 0
    assert t["buyer_saving"] >= 0
