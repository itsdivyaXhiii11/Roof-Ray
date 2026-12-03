"""Phase 5 | Owner: Person B
Payback and cash flow.
"""


def payback_years(net_cost, savings_y1, gross_cost, deg, growth, om_pct,
                  inv_year, inv_pct, horizon=25):
    """Years to pay back. Returns 26.0 if not within the horizon."""
    cum = -net_cost
    for y in range(1, horizon + 1):
        s = savings_y1 * ((1 - deg) ** (y - 1)) * ((1 + growth) ** (y - 1))
        cost = om_pct * gross_cost + (inv_pct * gross_cost if y == inv_year else 0.0)
        flow = s - cost
        if cum + flow >= 0 and flow > 0:
            return (y - 1) + (-cum) / flow  # fractional year
        cum += flow
    return 26.0
