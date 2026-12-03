from fastapi.testclient import TestClient

import api


def test_estimate_endpoint_delegates_to_existing_simulation(monkeypatch):
    received = {}

    def fake_simulate(simulation_input):
        received.update(simulation_input)
        return {"sizes": []}

    monkeypatch.setattr(api, "simulate", fake_simulate)
    response = TestClient(api.app).post(
        "/api/estimate",
        json={
            "city": "Mysuru",
            "winter_bill": 1200,
            "summer_bill": 2600,
            "shade": "Heavy",
        },
    )

    assert response.status_code == 200
    assert response.json() == {"sizes": []}
    assert received["city"] == "Mysuru"
    assert received["monthly_bills"] == [
        1200, 1200, 2600, 2600, 2600, 2600,
        1900, 1900, 1900, 1900, 1200, 1200,
    ]
    assert received["shading_loss_monthly"] == [0.25] * 12
    assert received["sizes_kw"] == [2, 3, 5]


def test_estimate_endpoint_rejects_unsupported_inputs():
    response = TestClient(api.app).post(
        "/api/estimate",
        json={
            "city": "Mumbai",
            "winter_bill": 1200,
            "summer_bill": 2600,
            "shade": "Light",
        },
    )

    assert response.status_code == 422
