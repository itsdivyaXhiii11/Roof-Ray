"""Phase 3 | Owner: Person A
Hourly generation with pvlib.
"""
import functools
import os

import numpy as np
import pandas as pd
import pvlib

from settings import load_config

# lat, lon, altitude in m
CITIES = {"Bengaluru": (12.97, 77.59, 920), "Mysuru": (12.30, 76.64, 770)}
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
D = load_config()["defaults"]


def load_tmy(city):
    path = os.path.join(DATA_DIR, "tmy_" + city.lower() + ".csv")
    if not os.path.exists(path):
        raise FileNotFoundError(path + " is missing. Run: python fetch_data.py")
    tmy = pd.read_csv(path, index_col=0)
    tmy.index = pd.to_datetime(tmy.index, utc=True)
    return tmy


@functools.lru_cache(maxsize=32)
def hourly_kwh(kw, city):
    lat, lon, alt = CITIES[city]
    tmy = load_tmy(city)
    loc = pvlib.location.Location(lat, lon, altitude=alt)
    sp = loc.get_solarposition(tmy.index)
    poa = pvlib.irradiance.get_total_irradiance(
        D["tilt"], D["azimuth"], sp["apparent_zenith"], sp["azimuth"],
        dni=tmy["dni"], ghi=tmy["ghi"], dhi=tmy["dhi"])
    t_cell = pvlib.temperature.faiman(poa["poa_global"], tmy["temp_air"], tmy["wind_speed"])
    pdc = pvlib.pvsystem.pvwatts_dc(
        poa["poa_global"], t_cell, pdc0=kw * 1000, gamma_pdc=D["gamma_pdc"])
    pac = pdc * D["inverter_eff"] * (1 - D["soiling"]) * (1 - D["wiring"]) * (1 - D["other_losses"])
    return pac.fillna(0) / 1000.0  # hourly data: W for one hour = Wh


def monthly_kwh(kw, city="Bengaluru", shading_loss_monthly=None):
    """Return 12 floats, kWh Jan to Dec."""
    h = hourly_kwh(float(kw), city)
    month = h.index.tz_convert("Asia/Kolkata").month
    m = h.groupby(month).sum().reindex(range(1, 13)).fillna(0).to_numpy()
    if shading_loss_monthly is not None:
        loss = np.asarray(shading_loss_monthly, dtype=float)
        if loss.shape != (12,) or not ((loss >= 0) & (loss <= 1)).all():
            raise ValueError("shading_loss_monthly must be 12 fractions between 0 and 1")
        m = m * (1 - loss)
    return [round(float(x), 1) for x in m]


if __name__ == "__main__":
    for kw in (2, 3, 5):
        m = monthly_kwh(kw)
        print(kw, "kW:", round(sum(m)), "kWh a year,", round(sum(m) / kw), "kWh per kW")
        print("  monthly:", m)
