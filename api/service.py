import math
from functools import lru_cache

import numpy as np
import pvlib
import requests
from fpdf import FPDF
from pydantic import BaseModel, Field

from engine.live_data import live_tmy

MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
SHADE_LOSS = 0.8
DEG = 0.005
GST = 1.09


def subsidy(kw):
    return 30000 * min(kw, 2) + 18000 * max(0, min(kw, 3) - 2)


class Obstacle(BaseModel):
    h: float
    dist: float
    az: float
    wd: float


def _default_obs():
    return [Obstacle(h=2.0, dist=3.0, az=90, wd=40),
            Obstacle(h=8.0, dist=10.0, az=200, wd=90)]


class Inputs(BaseModel):
    name: str = "Location"
    admin1: str = ""
    lat: float
    lon: float
    kw: float = 3.0
    cost_kw: float = 65000
    tilt: float | None = None
    azim: float = 180
    loss: float = 10
    use_obs: bool = True
    obstacles: list[Obstacle] = Field(default_factory=_default_obs)
    shade: float = 0
    rate: float = 5.8
    fixed: float = 150
    sload: float = 3.0
    bills: list[float] = Field(default_factory=lambda: [2000.0] * 12)
    growth: float = 0.03
    disc: float = 0.08


def clean(o):
    if isinstance(o, dict):
        return {str(k): clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [clean(v) for v in o]
    if isinstance(o, np.ndarray):
        return clean(o.tolist())
    if isinstance(o, np.integer):
        return int(o)
    if isinstance(o, (np.floating, float)):
        f = float(o)
        return None if (math.isnan(f) or math.isinf(f)) else f
    return o


def generation_bundle(i: Inputs):
    """Everything the shading view and the estimate need from one TMY request."""
    tmy = live_tmy(i.lat, i.lon)
    tilt = i.tilt if i.tilt is not None else min(40, int(abs(i.lat)))
    loc = pvlib.location.Location(i.lat, i.lon)
    sp = loc.get_solarposition(tmy.index)
    poa = pvlib.irradiance.get_total_irradiance(
        tilt, i.azim, sp["apparent_zenith"], sp["azimuth"],
        tmy["dni"], tmy["ghi"], tmy["dhi"])["poa_global"].fillna(0)
    tcell = pvlib.temperature.pvsyst_cell(poa, tmy["temp_air"], tmy["wind_speed"])
    dc = pvlib.pvsystem.pvwatts_dc(poa, tcell, i.kw * 1000, -0.004)
    mask = np.zeros(len(sp))
    if i.use_obs:
        el = sp["apparent_elevation"].values
        saz = sp["azimuth"].values
        for o in i.obstacles:
            if o.h <= 0:
                continue
            blk = np.degrees(np.arctan(o.h / o.dist))
            dd = (saz - o.az + 180) % 360 - 180
            mask = np.maximum(mask, ((np.abs(dd) <= o.wd / 2) & (el > 0) & (el < blk)).astype(float))
    ac = (dc / 1000) * (1 - i.loss / 100) * (1 - i.shade / 100) * 0.96 * (1 - SHADE_LOSS * mask)
    gen = ac.groupby(ac.index.month).sum().reindex(range(1, 13)).fillna(0).values
    return {"gen": gen, "tilt": tilt, "tmy": tmy, "poa": poa, "mask": mask, "solar": sp}


def generation(i: Inputs):
    """Monthly kWh for i.kw (array of 12) and the tilt actually used."""
    b = generation_bundle(i)
    return b["gen"], b["tilt"]


def units_for(i, idx):
    return max(i.bills[idx] - i.fixed * i.sload * GST, 0) / (i.rate * GST)


def saving(i, g1, k, f=1.0):
    credit, new = 0.0, 0.0
    for m in range(12):
        u = units_for(i, m)
        g = g1[m] * k * f
        new += max(u - g - credit, 0) * i.rate * GST + i.fixed * i.sload * GST
        credit = max(g + credit - u, 0)
    return sum(i.bills) - new


def irr(cf):
    lo, hi = -0.9, 1.0
    mid = 0.0
    for _ in range(80):
        mid = (lo + hi) / 2
        v = sum(c / (1 + mid) ** t for t, c in enumerate(cf))
        lo, hi = (mid, hi) if v > 0 else (lo, mid)
    return mid


def payback(cf, r=0.0):
    cum = 0.0
    for t, c in enumerate(cf):
        cum += c / (1 + r) ** t
        if t > 0 and cum >= 0:
            return t
    return None


def compare_sizes(i, g1):
    out = []
    for k in [2, 3, 4, 5]:
        s = saving(i, g1, k)
        nc = k * i.cost_kw - subsidy(k)
        cf = [-nc] + [s * (1 - DEG) ** t * (1 + i.growth) ** t for t in range(25)]
        out.append({"kw": k, "cost_after_subsidy": round(nc), "year1_saving": round(s),
                    "payback": payback(cf), "discounted_payback": payback(cf, i.disc),
                    "irr_pct": round(irr(cf) * 100, 1), "net_25y": round(sum(cf))})
    return out


def estimate(i: Inputs):
    gen, tilt = generation(i)
    g1 = gen / i.kw
    rows, credit = [], 0.0
    for m in range(12):
        u = units_for(i, m)
        net = max(u - gen[m] - credit, 0)
        credit = max(gen[m] + credit - u, 0)
        new_bill = net * i.rate * GST + i.fixed * i.sload * GST
        rows.append({"month": MONTHS[m], "used_kwh": round(u), "solar_kwh": round(gen[m]),
                     "bill_with_solar": round(new_bill), "bill_now": i.bills[m]})
    save = sum(r["bill_now"] - r["bill_with_solar"] for r in rows)
    cost = i.kw * i.cost_kw
    net_cost = cost - subsidy(i.kw)
    sizes = compare_sizes(i, g1)
    return {
        "tilt_used": tilt,
        "generation_kwh": float(gen.sum()),
        "generation_per_kw": float(gen.sum() / i.kw),
        "savings_per_year": save,
        "cost_after_subsidy": net_cost,
        "payback_years": (net_cost / save) if save > 0 else None,
        "monthly": rows,
        "cash_25y": [-net_cost + save * y for y in range(26)],
        "sizes": sizes,
        "best_size_kw": max(sizes, key=lambda r: r["net_25y"])["kw"],
        "g1_per_kw": g1.tolist(),
    }


def montecarlo(i: Inputs, g1, sizes=(2, 3, 5), n=1000):
    rng = np.random.default_rng(42)
    gf = rng.normal(1.0, 0.06, n)
    sh_err = rng.uniform(0.0, 0.08, n)
    gr = rng.uniform(0.0, 0.07, n)
    dg = rng.uniform(0.003, 0.008, n)
    cf_ = rng.normal(1.0, 0.10, n)
    t = np.arange(25)
    rows, boxes = [], {}
    for k in sizes:
        pb, net = [], []
        for j in range(n):
            s = saving(i, g1, k, gf[j] * (1 - sh_err[j]))
            nc = k * i.cost_kw * cf_[j] - subsidy(k)
            cum = np.cumsum(s * (1 - dg[j]) ** t * (1 + gr[j]) ** t)
            pb.append(np.argmax(cum >= nc) + 1 if cum[-1] >= nc else np.nan)
            net.append(cum[-1] - nc)
        pb = np.array(pb, dtype=float)
        net = np.array(net)
        ok = ~np.isnan(pb)
        q = np.nanpercentile(pb, [10, 50, 90]) if ok.any() else [np.nan] * 3
        rows.append({"kw": k, "payback_p10": q[0], "payback_p50": q[1], "payback_p90": q[2],
                     "pays_back_25y_pct": round(ok.mean() * 100),
                     "within_6y_pct": round(np.nansum(pb <= 6) / n * 100),
                     "net_p10": round(np.percentile(net, 10)),
                     "net_p50": round(np.percentile(net, 50)),
                     "net_p90": round(np.percentile(net, 90))})
        p = np.percentile(net, [0, 25, 50, 75, 100])
        boxes[str(k)] = {"min": p[0], "q1": p[1], "median": p[2], "q3": p[3], "max": p[4],
                         "mean": float(net.mean())}
    return {"runs": n, "rows": rows, "boxes": boxes}


@lru_cache(maxsize=64)
def _pvgis(lat, lon, tilt, azim, loss):
    r = requests.get("https://re.jrc.ec.europa.eu/api/v5_3/PVcalc", params={
        "lat": round(lat, 2), "lon": round(lon, 2), "peakpower": 1, "loss": loss,
        "angle": tilt, "aspect": azim - 180, "outputformat": "json"}, timeout=30)
    r.raise_for_status()
    o = r.json()["outputs"]
    return o["totals"]["fixed"]["E_y"], tuple(m["E_m"] for m in o["monthly"]["fixed"])


def validation(i: Inputs, g1, tilt):
    pv_y, pv_m = _pvgis(i.lat, i.lon, tilt, i.azim, 14)
    mine = float(np.sum(g1))
    return {"model_kwh_per_kw": mine, "pvgis_kwh_per_kw": pv_y,
            "diff_pct": (mine / pv_y - 1) * 100,
            "monthly": [{"month": MONTHS[m], "model": float(g1[m]), "pvgis": pv_m[m]} for m in range(12)]}


def build_pdf(i: Inputs, est, mc_rows, place_admin=""):
    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(True, 15)
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "Roof-Ray: Rooftop Solar Estimate", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.multi_cell(0, 5, f"Location: {i.name}, {i.admin1} ({i.lat:.2f}, {i.lon:.2f})\n"
                         f"Selected system: {i.kw} kW | Tilt {est['tilt_used']} deg | Azimuth {i.azim} deg | Losses {i.loss}% | Shading {i.shade}%\n"
                         f"Tariff: Rs {i.rate}/unit, fixed Rs {i.fixed}/kW/month | Cost: Rs {i.cost_kw:,.0f}/kW")
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Selected system result", ln=True)
    pdf.set_font("Helvetica", "", 10)
    if est["savings_per_year"] > 0:
        pdf.multi_cell(0, 5, f"Generation: {est['generation_kwh']:,.0f} kWh/yr | Savings: Rs {est['savings_per_year']:,.0f}/yr\n"
                             f"Cost after subsidy: Rs {est['cost_after_subsidy']:,.0f} | Simple payback: {est['payback_years']:.1f} yrs")
    else:
        pdf.multi_cell(0, 5, "Savings are zero under these inputs.")
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Size comparison (25 years)", ln=True)
    pdf.set_font("Helvetica", "", 9)
    for r in est["sizes"]:
        pdf.cell(0, 5, f"{r['kw']} kW | cost Rs {r['cost_after_subsidy']:,} | saving Rs {r['year1_saving']:,}/yr | "
                       f"payback {r['payback']} yrs | IRR {r['irr_pct']}% | 25-yr net Rs {r['net_25y']:,}", ln=True)
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Monte Carlo ranges (1,000 runs)", ln=True)
    pdf.set_font("Helvetica", "", 9)
    for r in mc_rows:
        pdf.cell(0, 5, f"{r['kw']} kW | payback P10/P50/P90: {r['payback_p10']:.1f} / {r['payback_p50']:.1f} / {r['payback_p90']:.1f} yrs | "
                       f"within 6 yrs: {r['within_6y_pct']}%", ln=True)
    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Assumptions", ln=True)
    pdf.set_font("Helvetica", "", 9)
    pdf.multi_cell(0, 5, "Sunlight: PVGIS typical year. Subsidy: central PM Surya Ghar amounts. Tariff, cost, losses and bills are user "
                         "inputs. Units are back-calculated from bills. Year-end surplus counts as zero. Degradation 0.5%/yr, tariff "
                         "growth and discount rate as set in the app. Shading is a flat approximation.")
    pdf.ln(3)
    pdf.set_font("Helvetica", "I", 9)
    pdf.multi_cell(0, 5, "This is an estimate, not a quote and not financial advice. Verify tariffs and subsidy on official sources.")
    return bytes(pdf.output())
