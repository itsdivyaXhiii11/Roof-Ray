"""Phase 1 | Owner: Person A
Run once: download PVGIS typical-year data into data/.

    python fetch_data.py              # PVGIS, synthetic fallback if it fails
    python fetch_data.py --fallback   # synthetic only (no internet)

data/tmy_source.txt records which source each city file came from.
"""
import os
import sys

import numpy as np
import pandas as pd
import pvlib

# lat, lon, altitude in m
CITIES = {"Bengaluru": (12.97, 77.59, 920), "Mysuru": (12.30, 76.64, 770)}
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
COLUMNS = ["ghi", "dni", "dhi", "temp_air", "wind_speed"]


def fetch_pvgis(lat, lon):
    res = pvlib.iotools.get_pvgis_tmy(lat, lon, map_variables=True)
    tmy = res[0]  # first item is the data table in all pvlib versions
    if len(tmy) != 8760 or not set(COLUMNS) <= set(tmy.columns):
        raise ValueError("unexpected PVGIS response")
    return tmy


def make_fallback(lat, lon, alt):
    """SYNTHETIC year: clear sky scaled by an assumed monthly cloud factor."""
    times = pd.date_range("2019-01-01", "2019-12-31 23:00", freq="h", tz="UTC")
    loc = pvlib.location.Location(lat, lon, altitude=alt)
    cs = loc.get_clearsky(times)
    clear = [0.80, 0.82, 0.80, 0.75, 0.70, 0.50, 0.45, 0.48, 0.55, 0.60, 0.70, 0.78]
    f = pd.Series(times.month, index=times).map(lambda m: clear[m - 1])
    tmy = pd.DataFrame(
        {"ghi": cs["ghi"] * f, "dni": cs["dni"] * f, "dhi": cs["dhi"] * f},
        index=times,
    )
    tmy["temp_air"] = 24 + 4 * np.sin((times.dayofyear - 80) / 365 * 2 * np.pi)
    tmy["wind_speed"] = 2.0
    return tmy


def main(force_fallback=False):
    """Save data/tmy_bengaluru.csv and data/tmy_mysuru.csv."""
    os.makedirs(DATA_DIR, exist_ok=True)
    sources = []
    for name, (lat, lon, alt) in CITIES.items():
        source = "PVGIS TMY"
        try:
            if force_fallback:
                raise RuntimeError("fallback requested")
            tmy = fetch_pvgis(lat, lon)
        except Exception as e:
            print(name, "using SYNTHETIC fallback:", e)
            source = "SYNTHETIC fallback (assumption)"
            tmy = make_fallback(lat, lon, alt)
        tmy.to_csv(os.path.join(DATA_DIR, "tmy_" + name.lower() + ".csv"))
        sources.append(name + ": " + source)
        print(name, len(tmy), "rows,", source)
        print(tmy[COLUMNS].describe().loc[["mean", "max"]])
    with open(os.path.join(DATA_DIR, "tmy_source.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(sources) + "\n")


if __name__ == "__main__":
    main(force_fallback="--fallback" in sys.argv)
