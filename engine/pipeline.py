"""Phase 2 | Owner: Person B
Connects all engine parts.
"""
import numpy as np

from engine import finance, montecarlo

USE_MOCK = False  # set to False when Person A's code is ready

if USE_MOCK:
    from engine.mock import generation, load_config, tariff
else:
    from engine import generation, tariff
    from settings import load_config


def build_assumptions(cfg, inp, t):
    d, s = cfg['defaults'], cfg['subsidy']
    slabs = '; '.join(
        (('all units' if len(t['slabs']) == 1 else 'above that') if u is None else 'up to ' + str(u) + ' kWh') + ': Rs ' + str(r)
        for u, r in t['slabs'])
    sunlight = ('MOCK placeholder numbers' if USE_MOCK
                else 'Hourly typical year, cached in data/')
    rows = [
        ('Tariff slabs', slabs + '; fixed charge Rs ' + str(t['fixed_charge']),
         t.get('status', 'verify')),
        ('Sunlight data', sunlight, 'MOCK' if USE_MOCK else 'verify source'),
        ('Panel tilt and direction', str(d['tilt']) + ' degrees, facing south', 'default'),
        ('Losses', 'inverter efficiency ' + str(d['inverter_eff']) + ', soiling '
         + str(d['soiling']) + ', wiring ' + str(d['wiring']) + ', other '
         + str(d.get('other_losses', 0)) + ' (calibrated to PVGIS)', 'default'),
        ('Shading', 'up to ' + str(round(100 * max(inp['shading_loss_monthly'])))
         + '% loss (approximate)', 'user choice'),
        ('Net metering', 'monthly netting with banking; leftover credit worth zero',
         'assumption'),
        ('Subsidy', 'Rs ' + str(s['first_2kw_per_kw']) + ' per kW up to 2 kW, cap Rs '
         + str(s['cap']), 'verify on official portal'),
        ('System cost', 'Rs ' + str(cfg['costs']['per_kw']['typical'])
         + ' per kW, plus or minus 10%', 'ILLUSTRATIVE'),
        ('Long term', 'degradation 0.4-0.8%/yr, tariff growth about 3%/yr, inverter '
         'replaced in year ' + str(d['inverter_replacement_year']), 'assumption'),
        ('Uncertainty', '500 random scenarios; ranges are P10 to P90', 'method'),
        ('Disclaimer', 'Estimate only. Not financial advice. Not a quote.', 'always'),
    ]
    return [{'Assumption': a, 'Value': v, 'Status': st} for a, v, st in rows]


def simulate(inp):
    """Take a plain dict, return the results dict."""
    cfg = load_config()
    t = cfg['tariffs'][inp['city']]
    consumption = [tariff.kwh_from_bill(b, t) for b in inp['monthly_bills']]
    out = {'consumption_kwh': consumption, 'sizes': []}
    for kw in inp['sizes_kw']:
        gen = generation.monthly_kwh(kw, inp['city'], inp['shading_loss_monthly'])
        gross = kw * cfg['costs']['per_kw']['typical']
        sub = tariff.subsidy(kw, cfg['subsidy'])
        mc = montecarlo.run(kw, consumption, gen, t, cfg, gross, sub, tariff, finance)
        out['sizes'].append({'kw': kw, 'monthly_kwh': gen,
                             'annual_kwh': float(np.sum(gen)), 'gross_cost': gross,
                             'subsidy': sub, 'net_cost': max(gross - sub, 0.0), **mc})
    out['assumptions'] = build_assumptions(cfg, inp, t)
    return out
