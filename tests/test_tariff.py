"""Phase 4 tests | Owner: Person A"""
import pytest

from engine import tariff
from settings import load_config

cfg = load_config()
# fixed example tariff, so hand checks do not change when real rates are updated
T = {"slabs": [[100, 4.5], [200, 6.0], [None, 7.0]], "fixed_charge": 100, "tax_pct": 0}


def test_bill_points():
    assert tariff.bill_amount(0, T) == 100
    assert tariff.bill_amount(100, T) == 550
    assert tariff.bill_amount(150, T) == 850
    assert tariff.bill_amount(250, T) == 1500


def test_configured_tariff():
    t = cfg["tariffs"]["Bengaluru"]
    assert tariff.bill_amount(100, t) == pytest.approx((100 * 6.15 + 450) * 1.09)


def test_inverse():
    assert abs(tariff.kwh_from_bill(850, T) - 150) < 0.5
    assert tariff.kwh_from_bill(50, T) == 0.0


def test_full_offset_saves_energy_charges():
    r = tariff.monthly_savings([150] * 12, [150] * 12, T)
    assert round(r["annual_savings"]) == 9000  # (850 - 100) x 12


def test_credit_carries_forward():
    r = tariff.monthly_savings([100] * 12, [200] + [0] + [100] * 10, T)
    assert r["bill_after"][:2] == [100, 100]
    assert r["unused_credit_kwh"] == 0


def test_subsidy_tiers():
    s = cfg["subsidy"]
    assert tariff.subsidy(1, s) == 30000
    assert tariff.subsidy(2, s) == 60000
    assert tariff.subsidy(3, s) == 78000
    assert tariff.subsidy(5, s) == 78000


def test_wrong_length_rejected():
    with pytest.raises(ValueError):
        tariff.monthly_savings([1] * 11, [1] * 12, T)
