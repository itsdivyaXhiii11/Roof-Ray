"""Phase 11 | Solar sharing (peer-to-peer) simulation.

This is a planning calculator, not a marketplace. It matches a household's
monthly solar surplus with nearby buyers, applies an agreed price, a platform
fee and network losses, and compares the result with exporting the same units
to the DISCOM.

Terms used:
- matched kWh: units the seller commits from that month's surplus.
- delivered kWh: matched units after network losses, used for settlement.
- export credit: what the DISCOM would pay for exported units.
- retail tariff: what a buyer would otherwise pay the DISCOM.
- balanced price: the price that splits the gain equally between both sides.
"""

MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun",
          "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
N_MONTHS = 12


def _series(values):
    """Return 12 non-negative floats, padding or trimming the input."""
    if values is None:
        return [0.0] * N_MONTHS
    try:
        vals = [max(float(v), 0.0) for v in values][:N_MONTHS]
    except (TypeError, ValueError):
        vals = [0.0] * N_MONTHS
    return vals + [0.0] * (N_MONTHS - len(vals))


def _fraction(value):
    return min(max(float(value or 0.0), 0.0), 1.0)


def balanced_price(export_credit, retail):
    """Price midway between the export credit and the buyer's retail tariff."""
    return (max(float(export_credit or 0.0), 0.0)
            + max(float(retail or 0.0), 0.0)) / 2


def _allocate(shared_kwh, uses):
    """Split one month's matched units in proportion to each buyer's demand."""
    total = sum(uses)
    if total <= 0:
        return [0.0] * len(uses)
    return [shared_kwh * use / total for use in uses]


def simulate(own_units, generation, neighbours, price, export_credit, retail,
             platform_fee_pct=0.0, loss_pct=0.0):
    """Simulate one year of monthly peer-to-peer sharing.

    own_units, generation: 12 monthly kWh values (Jan to Dec).
    neighbours: list of dicts with "name" and "monthly_use" (kWh/month).
    price: agreed sharing price in rupees per delivered kWh.
    export_credit: DISCOM export credit in rupees per kWh.
    retail: buyer's alternative retail tariff in rupees per kWh.
    platform_fee_pct, loss_pct: fractions (0.02 = 2%).
    """
    own = _series(own_units)
    gen = _series(generation)
    price = max(float(price or 0.0), 0.0)
    export_credit = max(float(export_credit or 0.0), 0.0)
    retail = max(float(retail or 0.0), 0.0)
    fee = _fraction(platform_fee_pct)
    loss = _fraction(loss_pct)
    balanced = balanced_price(export_credit, retail)

    customers = []
    for idx, item in enumerate(neighbours or []):
        if hasattr(item, "model_dump"):
            item = item.model_dump()
        use = max(float(item.get("monthly_use", item.get("use", 0)) or 0.0), 0.0)
        customers.append({
            "name": str(item.get("name") or f"Neighbour {idx + 1}"),
            "monthly_use": use,
        })
    uses = [c["monthly_use"] for c in customers]

    surplus = [max(g - u, 0.0) for g, u in zip(gen, own)]
    demand = [sum(uses)] * N_MONTHS
    matched = [min(s, d) for s, d in zip(surplus, demand)]
    delivered = [m * (1 - loss) for m in matched]

    monthly = []
    buyer_rows = [{
        "name": c["name"],
        "monthly_use": c["monthly_use"],
        "received_kwh": 0.0,
        "paid": 0.0,
        "saving": 0.0,
    } for c in customers]

    for m in range(N_MONTHS):
        income = delivered[m] * price * (1 - fee)
        export_value = matched[m] * export_credit
        buyer_saving = delivered[m] * (retail - price)
        monthly.append({
            "month": MONTHS[m],
            "surplus_kwh": surplus[m],
            "demand_kwh": demand[m],
            "matched_kwh": matched[m],
            "delivered_kwh": delivered[m],
            "seller_income": income,
            "export_value": export_value,
            "seller_gain": income - export_value,
            "buyer_saving": buyer_saving,
        })
        for row, share in zip(buyer_rows, _allocate(matched[m], uses)):
            received = share * (1 - loss)
            row["received_kwh"] += received
            row["paid"] += received * price
            row["saving"] += received * (retail - price)

    total_matched = sum(matched)
    for row in buyer_rows:
        row["share_pct"] = (row["received_kwh"] / (total_matched * (1 - loss)) * 100
                            if total_matched > 0 else 0.0)

    totals = {
        "surplus_kwh": sum(surplus),
        "demand_kwh": sum(demand),
        "matched_kwh": total_matched,
        "delivered_kwh": sum(delivered),
        "seller_income": sum(r["seller_income"] for r in monthly),
        "export_value": sum(r["export_value"] for r in monthly),
        "seller_gain": sum(r["seller_gain"] for r in monthly),
        "buyer_saving": sum(r["buyer_saving"] for r in monthly),
        "platform_fee": sum(r["delivered_kwh"] for r in monthly) * price * fee,
        "utilisation_pct": (total_matched / sum(surplus) * 100
                            if sum(surplus) > 0 else 0.0),
        "demand_covered_pct": (sum(delivered) / sum(demand) * 100
                               if sum(demand) > 0 else 0.0),
    }

    flags = []
    if totals["surplus_kwh"] <= 0:
        flags.append({"kind": "warn",
                      "text": "No surplus at this system size and own consumption. "
                              "Sharing only starts once generation exceeds your own use."})
    if totals["demand_kwh"] <= 0:
        flags.append({"kind": "warn",
                      "text": "Add at least one neighbour with monthly demand to match."})
    if totals["demand_kwh"] > 0 and totals["utilisation_pct"] < 50:
        flags.append({"kind": "info",
                      "text": f"Neighbour demand absorbs only {totals['utilisation_pct']:.0f}% "
                              f"of your surplus. The rest is exported for ₹{export_credit:.2f}/unit."})
    if price > retail + 1e-9:
        flags.append({"kind": "warn",
                      "text": f"₹{price:.2f}/unit is above the buyer's retail tariff "
                              f"(₹{retail:.2f}). They would pay less by buying from the DISCOM."})
    if price < export_credit - 1e-9:
        flags.append({"kind": "warn",
                      "text": f"₹{price:.2f}/unit is below your export credit "
                              f"(₹{export_credit:.2f}). You earn less than exporting to the grid."})
    if fee > 0.10:
        flags.append({"kind": "info",
                      "text": f"The platform fee is {fee * 100:.1f}%; check what the platform "
                              "provides for it (metering, settlement, disputes)."})
    if loss > 0.05:
        flags.append({"kind": "info",
                      "text": f"Network loss of {loss * 100:.0f}% is high for a local "
                              "settlement and makes the delivered price less attractive."})
    if totals["demand_kwh"] > 0 and totals["demand_covered_pct"] < 50:
        flags.append({"kind": "info",
                      "text": f"Sharing meets {totals['demand_covered_pct']:.0f}% of neighbours' "
                              "demand. More surplus or more buyers would cover more."})

    if totals["surplus_kwh"] <= 0:
        verdict, kind = "No surplus to share yet.", "warn"
    elif totals["demand_kwh"] <= 0:
        verdict, kind = "Add a buyer to see a sharing settlement.", "info"
    elif price > retail + 1e-9:
        verdict, kind = "Price is above the buyer's retail tariff.", "warn"
    elif price < export_credit - 1e-9:
        verdict, kind = "Price is below your export credit; exporting is better.", "warn"
    else:
        verdict, kind = ("Workable price: both sides gain compared with the grid. "
                         "Confirm the local scheme before relying on it."), "ok"

    return {
        "months": list(MONTHS),
        "band": {
            "floor": export_credit,
            "balanced": balanced,
            "ceiling": retail,
            "price": price,
        },
        "totals": totals,
        "monthly": monthly,
        "neighbours": buyer_rows,
        "verdict": verdict,
        "verdict_kind": kind,
        "flags": flags,
    }
