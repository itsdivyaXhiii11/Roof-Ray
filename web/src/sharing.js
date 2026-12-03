/**
 * Solar sharing simulation (client-side mirror of modules/sharing.py).
 *
 * Matches monthly surplus with neighbour demand, applies losses and a
 * platform fee, and compares with exporting to the grid.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const N = 12;

function series(values) {
  const v = (values || []).slice(0, N).map((x) => Math.max(+x || 0, 0));
  while (v.length < N) v.push(0);
  return v;
}

function clamp01(v) {
  return Math.min(Math.max(+v || 0, 0), 1);
}

function allocate(sharedKwh, uses) {
  const total = uses.reduce((a, b) => a + b, 0);
  if (total <= 0) return uses.map(() => 0);
  return uses.map((u) => sharedKwh * u / total);
}

export function balancedPrice(exportCredit, retail) {
  return (Math.max(+exportCredit || 0, 0) + Math.max(+retail || 0, 0)) / 2;
}

export function simulateSharing(ownUnits, generation, neighbours, price,
                                exportCredit, retail,
                                platformFeePct = 0, lossPct = 0) {
  const own = series(ownUnits);
  const gen = series(generation);
  price = Math.max(+price || 0, 0);
  exportCredit = Math.max(+exportCredit || 0, 0);
  retail = Math.max(+retail || 0, 0);
  const fee = clamp01(platformFeePct);
  const loss = clamp01(lossPct);
  const balanced = balancedPrice(exportCredit, retail);

  const customers = (neighbours || []).map((n, i) => ({
    name: n.name || `Neighbour ${i + 1}`,
    monthlyUse: Math.max(+n.monthly_use || +n.use || 0, 0),
  }));
  const uses = customers.map((c) => c.monthlyUse);

  const surplus = gen.map((g, i) => Math.max(g - own[i], 0));
  const demand = uses.reduce((a, b) => a + b, 0);
  const demandSeries = Array(N).fill(demand);
  const matched = surplus.map((s) => Math.min(s, demand));
  const delivered = matched.map((m) => m * (1 - loss));

  const monthly = [];
  const buyerRows = customers.map((c) => ({
    name: c.name,
    monthly_use: c.monthlyUse,
    received_kwh: 0,
    paid: 0,
    saving: 0,
  }));

  for (let m = 0; m < N; m++) {
    const income = delivered[m] * price * (1 - fee);
    const exportValue = matched[m] * exportCredit;
    const buyerSaving = delivered[m] * (retail - price);
    monthly.push({
      month: MONTHS[m],
      surplus_kwh: surplus[m],
      demand_kwh: demandSeries[m],
      matched_kwh: matched[m],
      delivered_kwh: delivered[m],
      seller_income: income,
      export_value: exportValue,
      seller_gain: income - exportValue,
      buyer_saving: buyerSaving,
    });
    const shares = allocate(matched[m], uses);
    buyerRows.forEach((row, i) => {
      const received = shares[i] * (1 - loss);
      row.received_kwh += received;
      row.paid += received * price;
      row.saving += received * (retail - price);
    });
  }

  const totalMatched = matched.reduce((a, b) => a + b, 0);
  const totalDelivered = delivered.reduce((a, b) => a + b, 0);
  buyerRows.forEach((row) => {
    row.share_pct = totalMatched > 0
      ? (row.received_kwh / totalDelivered * 100) : 0;
  });

  const totals = {
    surplus_kwh: surplus.reduce((a, b) => a + b, 0),
    demand_kwh: demandSeries[0] * N,
    matched_kwh: totalMatched,
    delivered_kwh: totalDelivered,
    seller_income: monthly.reduce((a, m) => a + m.seller_income, 0),
    export_value: monthly.reduce((a, m) => a + m.export_value, 0),
    seller_gain: monthly.reduce((a, m) => a + m.seller_gain, 0),
    buyer_saving: monthly.reduce((a, m) => a + m.buyer_saving, 0),
    platform_fee: totalDelivered * price * fee,
    utilisation_pct: totals.surplus_kwh > 0 ? (totalMatched / surplus.reduce((a, b) => a + b, 0)) * 100 : 0,
    demand_covered_pct: demand > 0 ? (totalDelivered / (demand * N)) * 100 : 0,
  };
  // Fix utilisation_pct which references itself above
  const totalSurplus = surplus.reduce((a, b) => a + b, 0);
  totals.utilisation_pct = totalSurplus > 0 ? (totalMatched / totalSurplus) * 100 : 0;
  totals.demand_covered_pct = demand > 0 ? (totalDelivered / (demand * N)) * 100 : 0;

  const flags = [];
  if (totalSurplus <= 0) {
    flags.push({ kind: "warn", text: "No surplus at this system size and own consumption. Sharing only starts once generation exceeds your own use." });
  }
  if (demand <= 0) {
    flags.push({ kind: "warn", text: "Add at least one neighbour with monthly demand to match." });
  }
  if (demand > 0 && totals.utilisation_pct < 50) {
    flags.push({ kind: "info", text: `Neighbour demand absorbs only ${totals.utilisation_pct.toFixed(0)}% of your surplus. The rest is exported for ₹${exportCredit.toFixed(2)}/unit.` });
  }
  if (price > retail + 1e-9) {
    flags.push({ kind: "warn", text: `₹${price.toFixed(2)}/unit is above the buyer's retail tariff (₹${retail.toFixed(2)}). They would pay less by buying from the DISCOM.` });
  }
  if (price < exportCredit - 1e-9) {
    flags.push({ kind: "warn", text: `₹${price.toFixed(2)}/unit is below your export credit (₹${exportCredit.toFixed(2)}). You earn less than exporting to the grid.` });
  }
  if (fee > 0.10) {
    flags.push({ kind: "info", text: `The platform fee is ${(fee * 100).toFixed(1)}%; check what the platform provides for it (metering, settlement, disputes).` });
  }
  if (loss > 0.05) {
    flags.push({ kind: "info", text: `Network loss of ${(loss * 100).toFixed(0)}% is high for a local settlement and makes the delivered price less attractive.` });
  }

  let verdict, verdictKind;
  if (totalSurplus <= 0) {
    verdict = "No surplus to share yet.";
    verdictKind = "warn";
  } else if (demand <= 0) {
    verdict = "Add a buyer to see a sharing settlement.";
    verdictKind = "info";
  } else if (price > retail + 1e-9) {
    verdict = "Price is above the buyer's retail tariff.";
    verdictKind = "warn";
  } else if (price < exportCredit - 1e-9) {
    verdict = "Price is below your export credit; exporting is better.";
    verdictKind = "warn";
  } else {
    verdict = "Workable price: both sides gain compared with the grid. Confirm the local scheme before relying on it.";
    verdictKind = "ok";
  }

  return {
    months: MONTHS,
    band: { floor: exportCredit, balanced, ceiling: retail, price },
    totals,
    monthly,
    neighbours: buyerRows,
    verdict,
    verdict_kind: verdictKind,
    flags,
  };
}