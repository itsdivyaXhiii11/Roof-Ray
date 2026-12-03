"""Phase 11 tests | Solar sharing / peer-to-peer simulation."""
import pytest

from modules.sharing import balanced_price, simulate


def run(**changes):
    values = {
        "own_units": [40] * 12,
        "generation": [100] * 12,
        "neighbours": [{"name": "Home A", "monthly_use": 30}],
        "price": 4,
        "export_credit": 2,
        "retail": 6,
        "platform_fee_pct": 0,
        "loss_pct": 0,
    }
    values.update(changes)
    return simulate(**values)


def test_basic_settlement():
    r = run()
    t = r["totals"]
    assert t["surplus_kwh"] == pytest.approx(720)
    assert t["demand_kwh"] == pytest.approx(360)
    assert t["matched_kwh"] == pytest.approx(360)
    assert t["seller_income"] == pytest.approx(1440)
    assert t["export_value"] == pytest.approx(720)
    assert t["seller_gain"] == pytest.approx(720)
    assert t["buyer_saving"] == pytest.approx(720)
    assert t["utilisation_pct"] == pytest.approx(50)
    assert t["demand_covered_pct"] == pytest.approx(100)
    assert all(m["matched_kwh"] == pytest.approx(30) for m in r["monthly"])


def test_surplus_is_the_limit():
    r = run(own_units=[90] * 12, generation=[100] * 12)
    assert r["totals"]["matched_kwh"] == pytest.approx(120)
    assert r["totals"]["utilisation_pct"] == pytest.approx(100)
    assert r["totals"]["demand_covered_pct"] == pytest.approx(120 / 360 * 100)


def test_allocation_follows_demand():
    r = run(neighbours=[
        {"name": "Small", "monthly_use": 100},
        {"name": "Large", "monthly_use": 300},
    ])
    got = {n["name"]: n for n in r["neighbours"]}
    assert got["Small"]["received_kwh"] == pytest.approx(180)
    assert got["Large"]["received_kwh"] == pytest.approx(540)
    assert sum(n["received_kwh"] for n in r["neighbours"]) == pytest.approx(
        r["totals"]["delivered_kwh"])


def test_losses_and_platform_fee():
    r = run(loss_pct=0.10, platform_fee_pct=0.05)
    t = r["totals"]
    assert t["delivered_kwh"] == pytest.approx(324)
    assert t["seller_income"] == pytest.approx(324 * 4 * 0.95)
    assert t["platform_fee"] == pytest.approx(324 * 4 * 0.05)
    assert t["buyer_saving"] == pytest.approx(324 * 2)


def test_balanced_price_splits_the_gain():
    assert balanced_price(2, 6) == 4
    assert run()["band"] == {"floor": 2, "balanced": 4, "ceiling": 6, "price": 4}


def test_price_above_retail_is_flagged():
    r = run(price=7)
    assert any("retail tariff" in f["text"] for f in r["flags"])
    assert r["verdict_kind"] == "warn"


def test_price_below_export_credit_is_flagged():
    r = run(price=1)
    assert any("export credit" in f["text"] for f in r["flags"])
    assert r["verdict_kind"] == "warn"


def test_no_surplus():
    r = run(generation=[10] * 12)
    assert r["totals"]["matched_kwh"] == 0
    assert r["verdict_kind"] == "warn"
    assert any("No surplus" in f["text"] for f in r["flags"])


def test_no_neighbours():
    r = run(neighbours=[])
    assert r["totals"]["demand_kwh"] == 0
    assert r["totals"]["matched_kwh"] == 0
    assert r["verdict_kind"] == "info"


def test_short_series_are_padded():
    r = simulate([40], [100], [{"name": "A", "monthly_use": 30}], 4, 2, 6)
    assert r["totals"]["matched_kwh"] == pytest.approx(30)
    assert len(r["monthly"]) == 12


def test_monthly_rows_add_up():
    r = run(own_units=[20 + i for i in range(12)],
            generation=[80 + i for i in range(12)],
            neighbours=[{"name": "A", "monthly_use": 25}])
    assert sum(m["matched_kwh"] for m in r["monthly"]) == pytest.approx(
        r["totals"]["matched_kwh"])
    assert sum(n["paid"] for n in r["neighbours"]) == pytest.approx(
        r["totals"]["delivered_kwh"] * 4)
