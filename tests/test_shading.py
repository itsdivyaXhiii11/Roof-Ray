"""Phase 6 tests | Owner: Person B"""
import pytest

from engine.shading import horizon_from_obstacles, shading_loss_monthly


def block(height, distance, azimuth, width):
    return {'height_m': height, 'distance_m': distance, 'azimuth_deg': azimuth, 'width_deg': width}


def test_elevation_angle():
    h = horizon_from_obstacles([block(1.5, 3, 180, 40)])
    assert h[180] == pytest.approx(26.57, abs=0.01)
    assert h[0] == 0


def test_wraps_around_north():
    h = horizon_from_obstacles([block(2, 2, 0, 20)])
    assert h[355] == pytest.approx(45) and h[5] == pytest.approx(45)


def test_no_obstacles_no_loss():
    assert shading_loss_monthly(horizon_from_obstacles([]), 'Bengaluru') == [0.0] * 12


def test_south_wall_hurts_winter_more():
    loss = shading_loss_monthly(horizon_from_obstacles([block(5, 5, 180, 120)]), 'Bengaluru')
    assert loss[11] > loss[5]
    assert all(0 <= x <= 1 for x in loss)
