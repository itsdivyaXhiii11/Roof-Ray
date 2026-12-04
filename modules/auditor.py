"""Phase 7 | Owner: Person A
Quote auditor: compare an installer's price and claims with our model's range.
"""
from engine.finance import payback_years

WITHIN, OPTIMISTIC, OUTSIDE = 'Within range', 'Optimistic', 'Outside the range our model supports'
TOLERANCE = 0.10  # assumption: a claim up to 10% beyond the range is "Optimistic"

CHECKLIST = {
    'structure': 'mounting structure',
    'net_meter': 'net-meter fees and DISCOM charges',
    'gst': 'GST',
    'warranty': 'warranty on panels, inverter and workmanship',
    'maintenance': 'maintenance',
    'subsidy_filing': 'who files the subsidy application',
}


def _grade(excess):
    """excess = how far the claim is beyond the favourable end, as a fraction."""
    if excess <= 0:
        return WITHIN
    return OPTIMISTIC if excess <= TOLERANCE else OUTSIDE


def audit(quote, savings, subsidy, annual_kwh, annual_consumption, cfg, roof_m2=None, m2_per_kw=10):
    """quote: kw, price (before subsidy), claimed_savings, claimed_payback, includes (list).
    savings: model {'p10','p50','p90'} for the quoted kW. Zero or missing claims are skipped.
    """
    d, band = cfg['defaults'], cfg['costs']['per_kw']
    kw, price = quote['kw'], quote['price']
    per_kw = price / kw
    net = max(price - subsidy, 0.0)

    def payback(s):
        return payback_years(net, s, price, d['degradation'], d['tariff_growth'],
                             d['om_pct_of_cost'], d['inverter_replacement_year'],
                             d['inverter_replacement_pct'])

    fast, slow = payback(savings['p90']), payback(savings['p10'])
    checks, questions, grades = [], [], []

    price_ok = band['low'] <= per_kw <= band['high']
    checks.append(('Price per kW', 'Rs {:,.0f} (benchmark Rs {:,.0f} to {:,.0f}, illustrative)'.format(
        per_kw, band['low'], band['high']), 'ok' if price_ok else 'check'))
    if per_kw > band['high']:
        questions.append('What explains a price per kW above the benchmark band?')
    elif per_kw < band['low']:
        questions.append('The price is below the benchmark band. Which components and brands are included?')

    claim = quote.get('claimed_savings') or 0
    if claim > 0:
        g = _grade(claim / savings['p90'] - 1 if savings['p90'] > 0 else 1.0)
        grades.append(g)
        checks.append(('Claimed yearly savings', 'Rs {:,.0f} claimed; model Rs {:,.0f} to {:,.0f}'.format(
            claim, savings['p10'], savings['p90']), g))
        if g != WITHIN:
            questions.append('What generation, tariff and usage assumptions give your savings figure?')

    claim = quote.get('claimed_payback') or 0
    if claim > 0:
        g = _grade(1 - claim / fast)
        grades.append(g)
        text = '>25' if fast > 25 else '{:.1f} to {}'.format(
            fast, '>25' if slow > 25 else '{:.1f}'.format(slow))
        checks.append(('Claimed payback', '{} years claimed; model at this price {} years'.format(claim, text), g))
        if g != WITHIN:
            questions.append('Does your payback include maintenance, panel wear and inverter replacement?')

    if annual_consumption > 0:
        ratio = annual_kwh / annual_consumption
        checks.append(('Sizing', 'generates about {:.0f}% of yearly use'.format(100 * ratio),
                       'ok' if ratio <= 1.1 else 'check'))
        if ratio > 1.1:
            questions.append('Why this size, when leftover units may earn nothing at year end?')
    if roof_m2 is not None and kw * m2_per_kw > roof_m2:
        checks.append(('Roof area', 'needs about {:.0f} m2, {} m2 entered'.format(kw * m2_per_kw, roof_m2), 'check'))
        questions.append('How will this size fit on the available shade-free roof?')

    missing = [v for k, v in CHECKLIST.items() if k not in quote.get('includes', [])]
    checks.append(('Completeness', '{} of {} items stated'.format(len(CHECKLIST) - len(missing), len(CHECKLIST)),
                   'check' if missing else 'ok'))
    questions += ['Please confirm in writing: ' + m + '.' for m in missing]

    order = [WITHIN, OPTIMISTIC, OUTSIDE]
    verdict = max(grades, key=order.index) if grades else 'No claims to check'
    return {'verdict': verdict, 'checks': checks, 'questions': questions}
