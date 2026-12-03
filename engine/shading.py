"""Phase 6 | Owner: Person B
Manual obstacle horizon and sun-path overlay. (Photo pipeline is not built yet.)

Assumptions: the array is one block seen from one point; a shaded hour loses the
direct beam (times a partial-shade penalty, capped at 100%); sky diffuse is reduced
by the share of sky blocked; ground-reflected light is unchanged.
"""
import numpy as np
import pandas as pd
import pvlib

from engine.generation import CITIES, D, load_tmy


def horizon_from_obstacles(obstacles):
    """obstacles: dicts with height_m (above panels), distance_m, azimuth_deg (centre,
    0 = north, 90 = east) and width_deg. Returns 360 elevation angles in degrees.
    """
    horizon = np.zeros(360)
    az = np.arange(360)
    for o in obstacles:
        if o['height_m'] <= 0 or o['width_deg'] <= 0:
            continue
        if o['distance_m'] <= 0:
            raise ValueError('obstacle distance must be above 0')
        elevation = np.degrees(np.arctan(o['height_m'] / o['distance_m']))
        off = np.abs((az - o['azimuth_deg'] + 180) % 360 - 180)
        inside = off <= o['width_deg'] / 2
        horizon[inside] = np.maximum(horizon[inside], elevation)
    return horizon


def horizon_from_photos(photos):
    """Return horizon elevation per azimuth."""
    raise NotImplementedError("TODO: Phase 6 photo pipeline")


def hourly_loss(horizon, city, penalty=None):
    """Return a DataFrame (UTC hours) with plane-of-array irradiance and the part lost."""
    horizon = np.asarray(horizon, dtype=float)
    penalty = D.get('partial_shade_penalty', 1.0) if penalty is None else penalty
    lat, lon, alt = CITIES[city]
    tmy = load_tmy(city)
    sp = pvlib.location.Location(lat, lon, altitude=alt).get_solarposition(tmy.index)
    poa = pvlib.irradiance.get_total_irradiance(
        D['tilt'], D['azimuth'], sp['apparent_zenith'], sp['azimuth'],
        dni=tmy['dni'], ghi=tmy['ghi'], dhi=tmy['dhi']).fillna(0)
    bins = np.round(sp['azimuth'].to_numpy()).astype(int) % 360
    elevation = sp['apparent_elevation'].to_numpy()
    shaded = (elevation > 0) & (elevation < horizon[bins])
    sky_blocked = 1 - np.mean(np.cos(np.radians(horizon)) ** 2)
    beam = np.where(shaded, np.minimum(poa['poa_direct'] * penalty, poa['poa_global']), 0.0)
    lost = np.minimum(beam + poa['poa_sky_diffuse'] * sky_blocked, poa['poa_global'])
    return pd.DataFrame({'poa': poa['poa_global'], 'lost': lost}, index=tmy.index)


def _fraction(h, keys):
    g = h.groupby(keys)[['poa', 'lost']].sum()
    return (g['lost'] / g['poa'].where(g['poa'] > 0)).fillna(0)


def shading_loss_monthly(horizon, city):
    """Return 12 loss fractions, Jan to Dec."""
    h = hourly_loss(horizon, city)
    month = h.index.tz_convert('Asia/Kolkata').month
    m = _fraction(h, month).reindex(range(1, 13)).fillna(0)
    return [round(float(min(max(x, 0), 1)), 4) for x in m]


def shading_heatmap(horizon, city):
    """Loss fraction by hour of day (rows, India time) and month (columns)."""
    h = hourly_loss(horizon, city)
    local = h.index.tz_convert('Asia/Kolkata')
    table = _fraction(h, [local.hour, local.month]).unstack().reindex(
        index=range(6, 19), columns=range(1, 13))
    return table.fillna(0)
