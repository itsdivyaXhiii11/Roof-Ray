"""Phase 5 | Owner: Person B
P10/P50/P90 ranges.
"""
import numpy as np


def pct(a):
    p = np.percentile(a, [10, 50, 90])
    return {'p10': float(p[0]), 'p50': float(p[1]), 'p90': float(p[2])}


def run(kw, consumption, gen, t, cfg, gross, sub, tariff, finance, n=500, seed=42):
    """Return savings and payback ranges. kw is kept for the shared signature."""
    rng = np.random.default_rng(seed)
    d = cfg['defaults']
    sav, pay = [], []
    for _ in range(n):
        irr = rng.triangular(0.90, 1.0, 1.08)  # sunlight and shading error
        deg = rng.uniform(0.004, 0.008)
        growth = max(rng.normal(d['tariff_growth'], 0.015), 0.0)
        cost = gross * rng.uniform(0.90, 1.10)
        s1 = tariff.monthly_savings(consumption, [g * irr for g in gen], t)['annual_savings']
        net = max(cost - sub, 0.0)
        pay.append(finance.payback_years(net, s1, cost, deg, growth, d['om_pct_of_cost'],
                                         d['inverter_replacement_year'],
                                         d['inverter_replacement_pct']))
        sav.append(s1)
    pay = np.array(pay)
    return {'savings': pct(sav), 'payback': pct(pay),
            'prob_payback_6': float(np.mean(pay <= 6)),
            'prob_never': float(np.mean(pay > 25)),
            'payback_samples': pay.tolist()}
