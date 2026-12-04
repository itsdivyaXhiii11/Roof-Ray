"""Feature calculations that back the React tabs.

The Streamlit app computes these inline. Keeping them here lets the FastAPI
service return the same results without duplicating the formulas in JavaScript.
"""

from datetime import timedelta

import numpy as np
import pandas as pd
from pydantic import BaseModel, Field

from api.service import (GST, MONTHS, Inputs, generation_bundle, irr, payback,
                         saving, subsidy, units_for)
from modules.sharing import simulate as simulate_sharing
from modules.summary import build_summary


class Uncertainty(BaseModel):
    sun_sd: float = Field(0.06, ge=0, le=0.30)
    sh_max: float = Field(0.08, ge=0, le=0.30)
    growth_min: float = Field(0.0, ge=-0.10, le=0.25)
    growth_max: float = Field(0.07, ge=-0.10, le=0.25)
    deg_min: float = Field(0.003, ge=0, le=0.05)
    deg_max: float = Field(0.008, ge=0, le=0.05)
    cost_sd: float = Field(0.10, ge=0, le=0.50)
    inv_cost: float = Field(8000, ge=0, le=100000)
    inv_year: int = Field(11, ge=1, le=25)
    runs: int = Field(2000, ge=200, le=5000)


class RangeRequest(Inputs):
    uncertainty: Uncertainty = Field(default_factory=Uncertainty)


class SensitivityRequest(Inputs):
    size: float = Field(3.0, ge=0.5, le=50)


class BatteryRequest(Inputs):
    metering: str = "net"
    battery_cost: float = Field(30000, ge=0, le=100000)
    day_frac: float = Field(0.35, ge=0.05, le=0.95)
    eff: float = Field(0.90, ge=0.50, le=1.0)


class Quote(BaseModel):
    kw: float = Field(..., ge=0.1, le=100)
    price: float = Field(0, ge=0)
    claimed_gen: float = Field(0, ge=0)
    claimed_payback: float = Field(0, ge=0)


class QuoteRequest(RangeRequest):
    quotes: list[Quote] = Field(default_factory=list)


class CommercialRequest(Inputs):
    units: list[float] = Field(default_factory=lambda: [0.0] * 12)
    c_rate: float = Field(8.0, ge=0, le=50)
    c_credit: float = Field(3.0, ge=0, le=50)
    c_day: float = Field(0.70, ge=0.05, le=1.0)
    c_cost: float = Field(50000, ge=0, le=300000)
    c_area: float = Field(300, ge=1, le=10000)
    c_m2: float = Field(10, ge=1, le=50)
    c_growth: float = Field(0.03, ge=-0.10, le=0.25)


class SummaryRequest(RangeRequest):
    lang: str = "English"


class SharingNeighbour(BaseModel):
    name: str = "Neighbour"
    monthly_use: float = Field(150, ge=0, le=100000)


class SharingRequest(Inputs):
    own_units: list[float] = Field(default_factory=lambda: [0.0] * 12)
    neighbours: list[SharingNeighbour] = Field(default_factory=list)
    peer_price: float = Field(4.5, ge=0, le=100)
    export_credit: float = Field(2.0, ge=0, le=100)
    platform_fee_pct: float = Field(0.02, ge=0, le=0.50)
    loss_pct: float = Field(0.0, ge=0, le=0.30)


def _g1(i: Inputs):
    b = generation_bundle(i)
    return b["gen"] / i.kw, b["gen"], b["tilt"]


def _pct(a, q):
    arr = np.asarray(a, dtype=float)
    arr = arr[~np.isnan(arr)]
    if len(arr) == 0:
        return None
    return float(np.percentile(arr, q))


def _mc_range(i: Inputs, g1, k: float, u: Uncertainty):
    n = u.runs
    t = np.arange(25)
    rng = np.random.default_rng(7)
    f = rng.normal(1, u.sun_sd, n) * (1 - rng.uniform(0, u.sh_max, n))
    gr = rng.uniform(min(u.growth_min, u.growth_max), max(u.growth_min, u.growth_max), n)
    dg = rng.uniform(min(u.deg_min, u.deg_max), max(u.deg_min, u.deg_max), n)
    cf = rng.normal(1, u.cost_sd, n)

    credit, new = np.zeros(n), np.zeros(n)
    for m in range(12):
        use = units_for(i, m)
        g = np.asarray(g1)[m] * k * f
        new += np.maximum(use - g - credit, 0) * i.rate * GST + i.fixed * i.sload * GST
        credit = np.maximum(g + credit - use, 0)
    sv = sum(i.bills) - new
    flow = sv[:, None] * ((1 - dg)[:, None] ** t) * ((1 + gr)[:, None] ** t)
    flow[:, u.inv_year - 1] -= u.inv_cost * k
    nc = k * i.cost_kw * cf - subsidy(k)
    cum = np.cumsum(flow, axis=1) - nc[:, None]
    hit = cum >= 0
    pb = np.where(hit.any(1), hit.argmax(1) + 1, np.nan)
    return sv, nc, pb, cum


def _range_row(i, g1, k, u):
    sv, nc, pb, cum = _mc_range(i, g1, k, u)
    return {
        "kw": k,
        "savings_p10": _pct(sv, 10), "savings_p50": _pct(sv, 50), "savings_p90": _pct(sv, 90),
        "cost_p10": _pct(nc, 10), "cost_p50": _pct(nc, 50), "cost_p90": _pct(nc, 90),
        "payback_p10": _pct(pb, 10), "payback_p50": _pct(pb, 50), "payback_p90": _pct(pb, 90),
        "within6_pct": float(np.nansum(pb <= 6) / u.runs * 100),
        "loss_25y_pct": float((cum[:, -1] < 0).mean() * 100),
        "net_25y_p10": _pct(cum[:, -1], 10), "net_25y_p50": _pct(cum[:, -1], 50),
        "net_25y_p90": _pct(cum[:, -1], 90),
    }


def ranges(req: RangeRequest):
    g1, gen, _ = _g1(req)
    u = req.uncertainty
    sizes = sorted(set([2, 3, 4, 5, req.kw]))
    rows = [_range_row(req, g1, k, u) for k in sizes]
    selected = next(r for r in rows if r["kw"] == req.kw)
    _, _, _, cum = _mc_range(req, g1, req.kw, u)
    yrs = list(range(1, 26))
    med = {r["kw"]: r["net_25y_p50"] for r in rows}
    vals = [v for v in med.values() if v is not None]
    top = max(vals) if vals else 0
    good = [k for k, v in med.items() if v is not None and v >= 0.9 * top]
    return {
        "runs": u.runs,
        "selected": selected,
        "sizes": rows,
        "good_sizes": good,
        "fan_series": {
            "years": yrs,
            "p10": [float(x) for x in np.percentile(cum, 10, axis=0)],
            "p50": [float(x) for x in np.percentile(cum, 50, axis=0)],
            "p90": [float(x) for x in np.percentile(cum, 90, axis=0)],
        },
        "generation_kwh": float(gen.sum()),
    }


def sensitivity(req: SensitivityRequest):
    g1, gen, _ = _g1(req)

    def pb_det(f=1.0, growth=0.03, deg=0.005, costf=1.0, rate_f=1.0):
        s = saving(req, g1, req.size, f) * rate_f
        nc = req.size * req.cost_kw * costf - subsidy(req.size)
        cum = np.cumsum(s * (1 - deg) ** np.arange(25) * (1 + growth) ** np.arange(25))
        return float(np.argmax(cum >= nc) + 1) if cum[-1] >= nc else 26.0

    base = pb_det()
    tests = {
        "Sunlight / model error (±8%)": (pb_det(f=1.08), pb_det(f=0.92)),
        "Extra shading (0 to 10%)": (pb_det(f=1.0), pb_det(f=0.90)),
        "Tariff growth (0 to 7%/yr)": (pb_det(growth=0.07), pb_det(growth=0.0)),
        "Degradation (0.3 to 0.8%/yr)": (pb_det(deg=0.003), pb_det(deg=0.008)),
        "Installed cost (±15%)": (pb_det(costf=0.85), pb_det(costf=1.15)),
        "Tariff rate (±10%)": (pb_det(rate_f=1.10), pb_det(rate_f=0.90)),
    }
    rows = []
    for name, (good, bad) in tests.items():
        rows.append({"driver": name, "good": good, "bad": bad,
                     "swing": abs(bad - good)})
    rows.sort(key=lambda r: r["swing"])
    return {"kw": req.size, "base_payback": base, "rows": rows}


def shading(req: Inputs):
    b = generation_bundle(req)
    tmy, mask, poa = b["tmy"], b["mask"], b["poa"]
    local = tmy.index + timedelta(hours=5.5)
    hm = pd.DataFrame({"m": tmy.index.month, "h": local.hour, "s": mask}).pivot_table(
        index="h", columns="m", values="s", aggfunc="mean")
    hm = hm.reindex(index=range(5, 20), columns=range(1, 13)).fillna(0)
    loss = ((poa * mask).groupby(poa.index.month).sum()
            / poa.groupby(poa.index.month).sum() * 0.8 * 100)
    loss = loss.reindex(range(1, 13)).fillna(0)
    return {
        "months": MONTHS,
        "hours": [int(h) for h in hm.index],
        "heatmap": [[float(v) for v in row] for row in hm.values],
        "monthly_loss_pct": [float(v) for v in loss.values],
        "avg_loss_pct": float(loss.mean()),
        "tilt_used": b["tilt"],
    }


def battery(req: BatteryRequest):
    b = generation_bundle(req)
    gen = b["gen"]

    def battery_saving(cap):
        if cap == 0 or req.metering.startswith("net"):
            return 0.0
        total = 0.0
        for m in range(12):
            days = 30.4
            g = gen[m] / days
            load = (req.bills[m] / (req.rate * GST) / days) if req.rate else 0
            surplus = max(g - load * req.day_frac, 0)
            shifted = min(surplus, cap * 0.9) * req.eff
            shifted = min(shifted, load * (1 - req.day_frac))
            total += shifted * req.rate * GST * days
        return total

    rows = []
    for cap in [0, 5, 10]:
        extra = battery_saving(cap)
        cost = cap * req.battery_cost
        pb = cost / extra if extra > 0 else None
        rows.append({"kwh": cap, "extra_cost": cost, "extra_saving": extra,
                     "payback": pb, "pays_back_10y": bool(pb and pb <= 10)})
    verdict = ("Battery does not pay back under these assumptions."
               if all(not r["pays_back_10y"] for r in rows[1:])
               else "Battery may pay back only under these settings. Check the metering rule with your DISCOM.")
    return {"rows": rows, "verdict": verdict}


def quotes(req: QuoteRequest):
    g1, gen, _ = _g1(req)
    u = req.uncertainty
    rg = np.random.default_rng(11)
    fy = rg.normal(1, u.sun_sd, u.runs) * (1 - rg.uniform(0, u.sh_max, u.runs))
    ylo, ymd, yhi = np.percentile(g1.sum() * fy, [10, 50, 90])

    rows, all_flags = [], []
    for idx, q in enumerate(req.quotes):
        if q.price <= 0:
            continue
        _, nc, pb, cum = _mc_range(req, g1, q.kw, u)
        own = (cum + nc[:, None]) - (q.price - subsidy(q.kw))
        hit = own >= 0
        pbq = np.where(hit.any(1), hit.argmax(1) + 1, np.nan)
        ok = pbq[~np.isnan(pbq)]
        p10, p50, p90 = (np.percentile(ok, [10, 50, 90]) if len(ok) else (None, None, None))
        per_kw = q.price / q.kw
        flags = []
        if q.claimed_gen and q.claimed_gen > yhi:
            flags.append(f"Claims {q.claimed_gen:,.0f} kWh/kW/yr; your range is {ylo:,.0f} to {yhi:,.0f}. Ask for the simulation behind it.")
        if q.claimed_payback and len(ok) and q.claimed_payback < p10:
            flags.append(f"Claimed payback {q.claimed_payback:.1f} yrs is faster than 90% of your scenarios (P10 = {p10:.1f}).")
        if per_kw > req.cost_kw * (1 + 1.28 * u.cost_sd + 0.15):
            flags.append(f"₹{per_kw:,.0f}/kW is well above your cost input (₹{req.cost_kw:,.0f}/kW).")
        if per_kw < req.cost_kw * 0.7:
            flags.append("Price is unusually low. Ask about panel brand, inverter warranty and net-meter paperwork.")
        if len(ok) < 0.5 * u.runs:
            flags.append("Pays back within 25 years in under half of the scenarios.")
        rows.append({
            "quote": idx + 1, "kw": q.kw, "per_kw": per_kw, "net_cost": q.price - subsidy(q.kw),
            "payback_p10": None if p10 is None else float(p10),
            "payback_p50": None if p50 is None else float(p50),
            "payback_p90": None if p90 is None else float(p90),
            "within6_pct": float(np.nansum(pbq <= 6) / u.runs * 100),
            "verdict": "Check claims" if flags else "Within range",
            "flags": flags,
        })
        all_flags.extend([{"quote": idx + 1, "text": f} for f in flags])
    return {
        "generation_p10": float(ylo), "generation_p50": float(ymd), "generation_p90": float(yhi),
        "rows": rows, "flags": all_flags,
    }


def commercial(req: CommercialRequest):
    g1, gen, _ = _g1(req)
    units = list(req.units)[:12] + [0.0] * max(0, 12 - len(req.units))
    max_kw = req.c_area / req.c_m2
    cands = sorted({s for s in [5, 10, 25, 50, 100, 250] if s <= max_kw} | {round(max_kw, 1)})
    rows = []
    for ck in cands:
        sav = used = tot = 0.0
        for m in range(12):
            g = g1[m] * ck
            self_u = min(g, units[m] * req.c_day)
            sav += self_u * req.c_rate + (g - self_u) * req.c_credit
            used += self_u
            tot += g
        nc = ck * req.c_cost
        cf = [-nc] + [sav * (1 - 0.005) ** t * (1 + req.c_growth) ** t for t in range(25)]
        rows.append({
            "kw": ck, "cost": nc, "savings": sav,
            "self_use_pct": (used / tot * 100) if tot else 0,
            "payback": payback(cf), "irr_pct": irr(cf) * 100,
            "net_25y": sum(cf),
            "cash": [float(x) for x in np.cumsum(cf)],
        })
    best = max(rows, key=lambda r: r["net_25y"])["kw"] if rows else None
    return {"max_kw": max_kw, "rows": rows, "best_kw": best}


def sharing(req: SharingRequest):
    b = generation_bundle(req)
    own = list(req.own_units)[:12] + [0.0] * max(0, 12 - len(req.own_units))
    if sum(own) <= 0:
        own = [units_for(req, m) for m in range(12)]
    return simulate_sharing(
        own_units=own, generation=b["gen"], neighbours=req.neighbours,
        price=req.peer_price, export_credit=req.export_credit,
        retail=req.rate * GST, platform_fee_pct=req.platform_fee_pct,
        loss_pct=req.loss_pct,
    )


def summary(req: SummaryRequest):
    r = ranges(req)
    sel = r["selected"]
    if sel["savings_p10"] is None or sel["cost_p50"] is None:
        return {"language": req.lang, "text": "Not enough data for a summary."}
    text = build_summary(
        req.lang, kw=req.kw, place=req.name, gen=r["generation_kwh"],
        savings_p10=sel["savings_p10"], savings_p90=sel["savings_p90"],
        cost_median=sel["cost_p50"], payback_p10=sel["payback_p10"],
        payback_p50=sel["payback_p50"], payback_p90=sel["payback_p90"],
        within6_pct=round(sel["within6_pct"]),
    )
    return {"language": req.lang, "text": text}
