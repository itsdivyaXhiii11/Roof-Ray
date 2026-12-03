"""Phase 5 tests | Owner: Person B"""
from engine.finance import payback_years


def simple(net, saving, **kw):
    args = dict(gross_cost=net, deg=0, growth=0, om_pct=0, inv_year=12, inv_pct=0)
    args.update(kw)
    return payback_years(net, saving, **args)


def test_simple_payback():
    assert simple(100, 50) == 2.0


def test_fractional_year():
    assert simple(125, 50) == 2.5


def test_never_pays_back():
    assert simple(100, 0) == 26.0


def test_maintenance_slows_payback():
    assert simple(100, 50, om_pct=0.1) == 2.5
