from functools import lru_cache

import requests
from pvlib.iotools import get_pvgis_tmy


# Kept independent of Streamlit so the same functions can be used by the
# FastAPI service without pulling in the Streamlit runtime.
@lru_cache(maxsize=64)
def live_tmy(lat: float, lon: float):
    df, *_ = get_pvgis_tmy(round(lat, 2), round(lon, 2), map_variables=True)
    df.index = df.index.map(lambda t: t.replace(year=2023))
    return df


@lru_cache(maxsize=64)
def geocode(name: str):
    r = requests.get("https://geocoding-api.open-meteo.com/v1/search",
                     params={"name": name, "count": 5, "country_code": "IN"}, timeout=10)
    return r.json().get("results", [])
