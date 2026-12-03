"""Phase 3 tests | Owner: Person A"""
import pytest

from engine import generation


@pytest.mark.parametrize("city", ["Bengaluru", "Mysuru"])
def test_generation_band(city):
    total = sum(generation.monthly_kwh(3, city))
    assert 1100 * 3 < total < 1800 * 3


def test_linear_in_size():
    two = sum(generation.monthly_kwh(2, "Bengaluru"))
    five = sum(generation.monthly_kwh(5, "Bengaluru"))
    assert five == pytest.approx(2.5 * two, rel=1e-3)


def test_shading_loss():
    clear = generation.monthly_kwh(3, "Bengaluru")
    shaded = generation.monthly_kwh(3, "Bengaluru", [0.12] * 12)
    assert sum(shaded) == pytest.approx(0.88 * sum(clear), rel=1e-3)
    with pytest.raises(ValueError):
        generation.monthly_kwh(3, "Bengaluru", [12] * 12)
