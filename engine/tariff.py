"""Phase 4 | Owner: Person A
Tiered tariff, net metering, subsidy.

Assumptions (show these in the app):
- Monthly net metering with banking: surplus units carry to the next month.
- Leftover credit at year end is worth zero (conservative).
- The fixed charge is always paid, even in a zero-import month.
- Whole-month netting, so no hourly load shape is needed.
"""


def bill_amount(kwh, t):
    """Rupees for one month."""
    energy, prev = 0.0, 0.0
    for upto, rate in t["slabs"]:
        top = float("inf") if upto is None else upto
        used = max(min(kwh, top) - prev, 0.0)
        energy += used * rate
        prev = top
    return (energy + t["fixed_charge"]) * (1 + t["tax_pct"] / 100.0)


def kwh_from_bill(amount, t):
    """kWh for one month."""
    if amount <= bill_amount(0, t):
        return 0.0
    lo, hi = 0.0, 5000.0
    while bill_amount(hi, t) < amount:  # very large bills
        hi *= 2
    for _ in range(60):  # bisection, because the bill rises with kWh
        mid = (lo + hi) / 2
        if bill_amount(mid, t) < amount:
            lo = mid
        else:
            hi = mid
    return round((lo + hi) / 2, 1)


def monthly_savings(consumption, generation, t):
    """Return bill_before, bill_after, savings, annual_savings, unused_credit_kwh."""
    if len(consumption) != 12 or len(generation) != 12:
        raise ValueError("consumption and generation must each have 12 values")
    credit = 0.0
    before, after = [], []
    for c, g in zip(consumption, generation):
        balance = g - c + credit  # surplus units carry forward (banking)
        if balance >= 0:
            net_import, credit = 0.0, balance
        else:
            net_import, credit = -balance, 0.0
        before.append(bill_amount(c, t))
        after.append(bill_amount(net_import, t))
    savings = [b - a for b, a in zip(before, after)]
    return {"bill_before": before, "bill_after": after, "savings": savings,
            "annual_savings": sum(savings), "unused_credit_kwh": credit}


def subsidy(kw, s):
    """Subsidy in rupees."""
    total = (s["first_2kw_per_kw"] * min(kw, 2)
             + s["extra_per_kw"] * min(max(kw - 2, 0), 1))
    return min(total, s["cap"])
