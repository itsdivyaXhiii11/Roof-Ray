import streamlit as st, pandas as pd, numpy as np, pvlib
from engine.live_data import live_tmy, geocode

st.set_page_config(page_title="Roof-Ray", page_icon="☀️", layout="wide")
st.title("☀️ Roof-Ray: live rooftop solar estimate")
st.warning("Independent estimate, not a quote and not financial advice. Tariff, cost and loss figures are editable assumptions; verify them with official sources.")

for _k, _v in st.session_state.pop("pending", {}).items():
    st.session_state[_k] = _v

MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
SUBSIDY = lambda kw: 30000*min(kw,2) + 18000*max(0,min(kw,3)-2)

with st.sidebar:
    st.header("Location")
    q = st.text_input("Search any place in India", "Bengaluru", key="q_place")
    places = geocode(q)
    if not places:
        st.error("No match"); st.stop()
    p = st.selectbox("Match", places, format_func=lambda x: f"{x['name']}, {x.get('admin1','')}")
    st.header("System")
    kw = st.slider("Size (kW)", 1.0, 10.0, 3.0, 0.5, key="kw_sl")
    cost_kw = st.number_input("Cost ₹/kW", 30000, 120000, 65000, 1000)
    tilt = st.slider("Tilt°", 0, 40, min(40, int(abs(p["latitude"]))))
    azim = st.slider("Azimuth° (180 = south)", 90, 270, 180)
    loss = st.slider("Other losses %", 0, 30, 10)
    st.header("Obstacles")
    use_obs = st.checkbox("Use obstacle shading", True)
    obs = []
    for n, d0 in [("Water tank", (2.0, 3.0, 90, 40)), ("Neighbour building", (8.0, 10.0, 200, 90))]:
        with st.expander(n):
            h = st.number_input("Height above panels (m)", 0.0, 50.0, d0[0], 0.5, key=n+"h")
            dist = st.number_input("Distance from panels (m)", 0.5, 100.0, d0[1], 0.5, key=n+"d")
            az = st.slider("Direction (compass °, 90=E, 180=S, 270=W)", 0, 359, d0[2], key=n+"a")
            wd = st.slider("Angular width (°)", 5, 180, d0[3], key=n+"w")
            obs.append((h, dist, az, wd))
    shade = st.slider("Other shading % (dust, trees)", 0, 40, 0)
    st.header("Tariff")
    rate = st.number_input("₹/unit", 0.0, 30.0, 5.8, 0.1, key="rate_in")
    fixed = st.number_input("Fixed ₹/kW/month", 0.0, 500.0, 150.0, 10.0)
    sload = st.number_input("Sanctioned load (kW)", 0.5, 20.0, 3.0, 0.5)
    st.header("Monthly bills (₹)")
    bills = [st.number_input(m, 0, 100000, 2000, 100, key=m) for m in MONTHS]

tmy = live_tmy(p["latitude"], p["longitude"])
loc = pvlib.location.Location(p["latitude"], p["longitude"])
sp = loc.get_solarposition(tmy.index)
poa = pvlib.irradiance.get_total_irradiance(
    tilt, azim, sp["apparent_zenith"], sp["azimuth"],
    tmy["dni"], tmy["ghi"], tmy["dhi"])["poa_global"].fillna(0)
tcell = pvlib.temperature.pvsyst_cell(poa, tmy["temp_air"], tmy["wind_speed"])
dc = pvlib.pvsystem.pvwatts_dc(poa, tcell, kw*1000, -0.004)
mask = np.zeros(len(sp))
if use_obs:
    el = sp["apparent_elevation"].values; saz = sp["azimuth"].values
    for h, dist, az, wd in obs:
        if h <= 0: continue
        blk = np.degrees(np.arctan(h / dist))
        dd = (saz - az + 180) % 360 - 180
        mask = np.maximum(mask, ((np.abs(dd) <= wd/2) & (el > 0) & (el < blk)).astype(float))
SHADE_LOSS = 0.8   # share of output lost while an obstacle blocks the sun (diffuse light remains)
ac = (dc/1000) * (1 - loss/100) * (1 - shade/100) * 0.96 * (1 - SHADE_LOSS*mask)
gen = ac.groupby(ac.index.month).sum()           # kWh per month

rows, credit = [], 0.0
for i, m in enumerate(MONTHS, 1):
    units = max(bills[i-1] - fixed*sload*1.09, 0) / (rate*1.09)   # approx units from bill
    net = max(units - gen[i] - credit, 0)
    credit = max(gen[i] + credit - units, 0)
    new_bill = net*rate*1.09 + fixed*sload*1.09
    rows.append((m, round(units), round(gen[i]), round(new_bill), bills[i-1]))
df = pd.DataFrame(rows, columns=["Month","Used kWh","Solar kWh","Bill with solar ₹","Bill now ₹"]).set_index("Month")

save = (df["Bill now ₹"] - df["Bill with solar ₹"]).sum()
cost = kw*cost_kw; net_cost = cost - SUBSIDY(kw)
hero = st.container()
c1,c2,c3,c4 = st.columns(4)
c1.metric("Generation/yr", f"{gen.sum():,.0f} kWh", f"{gen.sum()/kw:,.0f} kWh/kW")
c2.metric("Savings/yr", f"₹{save:,.0f}")
c3.metric("Cost after subsidy", f"₹{net_cost:,.0f}")
c4.metric("Payback", f"{net_cost/save:.1f} yrs" if save > 0 else "n/a")

a, b = st.columns(2)
a.subheader("Solar vs usage (kWh)"); a.bar_chart(df[["Used kWh","Solar kWh"]])
b.subheader("Bill before vs after (₹)"); b.bar_chart(df[["Bill now ₹","Bill with solar ₹"]])

yrs = np.arange(0, 26)
cash = -net_cost + save*np.cumsum(np.r_[0, (1-0.005)**np.arange(24)*1.03**np.arange(1, 25)*0+1])*1.0
st.subheader("25-year cumulative cash (₹)")
st.line_chart(pd.Series(-net_cost + save*yrs, index=yrs))
st.caption(f"Data: PVGIS typical year for {p['name']} ({p['latitude']:.2f}, {p['longitude']:.2f}). Tariff, cost and losses are your inputs; the central subsidy follows PM Surya Ghar amounts.")
st.dataframe(df)
st.divider(); st.header("Compare sizes (25 years)")
growth = st.slider("Tariff growth %/yr", 0, 10, 3) / 100
disc = st.slider("Discount rate %", 0, 15, 8) / 100
deg = 0.005
g1 = gen / kw

def sim(k):
    credit, new = 0.0, 0.0
    for i in range(1, 13):
        u = max(bills[i-1] - fixed*sload*1.09, 0) / (rate * 1.09)
        g = g1[i] * k
        new += max(u - g - credit, 0) * rate * 1.09 + fixed*sload*1.09
        credit = max(g + credit - u, 0)
    return sum(bills) - new

def irr(cf):
    lo, hi = -0.9, 1.0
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

out = []
for k in [2, 3, 4, 5]:
    s, nc = sim(k), k * cost_kw - SUBSIDY(k)
    cf = [-nc] + [s * (1 - deg) ** t * (1 + growth) ** t for t in range(25)]
    out.append({"kW": k, "Cost after subsidy ₹": round(nc), "Year-1 saving ₹": round(s),
                "Payback (yrs)": payback(cf), "Discounted payback": payback(cf, disc),
                "IRR %": round(irr(cf) * 100, 1), "25-yr net ₹": round(sum(cf))})
res = pd.DataFrame(out).set_index("kW")
st.dataframe(res)
st.success(f"Best 25-year return: {res['25-yr net ₹'].idxmax()} kW")
st.bar_chart(res["25-yr net ₹"])

import requests

@st.cache_data(ttl=86400, show_spinner="Cross-checking with PVGIS PVcalc…")
def pvgis_yield(lat, lon, tilt, azim, loss):
    r = requests.get("https://re.jrc.ec.europa.eu/api/v5_3/PVcalc", params={
        "lat": round(lat, 2), "lon": round(lon, 2), "peakpower": 1, "loss": loss,
        "angle": tilt, "aspect": azim - 180, "outputformat": "json"}, timeout=30)
    r.raise_for_status()
    o = r.json()["outputs"]
    return o["totals"]["fixed"]["E_y"], [m["E_m"] for m in o["monthly"]["fixed"]]

st.divider(); st.header("Validation against PVGIS (live)")
try:
    pv_y, pv_m = pvgis_yield(p["latitude"], p["longitude"], tilt, azim, 14)
    mine = g1.sum()
    d = (mine / pv_y - 1) * 100
    v1, v2, v3 = st.columns(3)
    v1.metric("Your model", f"{mine:,.0f} kWh/kW/yr")
    v2.metric("PVGIS PVcalc (14% loss)", f"{pv_y:,.0f} kWh/kW/yr")
    v3.metric("Difference", f"{d:+.1f}%")
    st.line_chart(pd.DataFrame({"Model": g1.values, "PVGIS": pv_m}, index=MONTHS))
    st.caption("PVcalc uses its own radiation database and a fixed 14% loss, so a gap of a few percent is normal. Move the 'Other losses' slider until the difference is near zero for this place.")
except Exception as e:
    st.warning(f"PVGIS cross-check unavailable: {e}")

import plotly.graph_objects as go
st.divider(); st.header("Uncertainty: Monte Carlo (1,000 runs)")
N = 1000
rng = np.random.default_rng(42)
gf = rng.normal(1.0, 0.06, N)            # sunlight / model error
sh_err = rng.uniform(0.0, 0.08, N)       # extra shading error
gr = rng.uniform(0.0, 0.07, N)           # tariff growth per year
dg = rng.uniform(0.003, 0.008, N)        # panel degradation per year
cf_ = rng.normal(1.0, 0.10, N)           # installed cost variation

def sim_g(k, f):
    credit, new = 0.0, 0.0
    for i in range(1, 13):
        u = max(bills[i-1] - fixed*sload*1.09, 0) / (rate * 1.09)
        g = g1[i] * k * f
        new += max(u - g - credit, 0) * rate * 1.09 + fixed*sload*1.09
        credit = max(g + credit - u, 0)
    return sum(bills) - new

def run(k):
    pb, net, t = [], [], np.arange(25)
    for j in range(N):
        s = sim_g(k, gf[j] * (1 - sh_err[j]))
        nc = k * cost_kw * cf_[j] - SUBSIDY(k)
        cum = np.cumsum(s * (1 - dg[j]) ** t * (1 + gr[j]) ** t)
        pb.append(np.argmax(cum >= nc) + 1 if cum[-1] >= nc else np.nan)
        net.append(cum[-1] - nc)
    return np.array(pb), np.array(net)

rows, nets = [], {}
for k in [2, 3, 5]:
    pb, net = run(k)
    ok = ~np.isnan(pb)
    q = np.nanpercentile(pb, [10, 50, 90]) if ok.any() else [np.nan] * 3
    rows.append({"kW": k, "Payback P10": q[0], "P50": q[1], "P90": q[2],
                 "Pays back in 25y %": round(ok.mean() * 100),
                 "Within 6y %": round(np.nansum(pb <= 6) / N * 100),
                 "Net gain P10 ₹": round(np.percentile(net, 10)),
                 "Net gain P50 ₹": round(np.percentile(net, 50)),
                 "Net gain P90 ₹": round(np.percentile(net, 90))})
    nets[k] = net
st.dataframe(pd.DataFrame(rows).set_index("kW"))

fig = go.Figure()
for k, net in nets.items():
    fig.add_trace(go.Box(y=net, name=f"{k} kW", boxmean=True))
fig.update_layout(title="25-year net gain distribution (₹)", yaxis_title="₹", height=420)
st.plotly_chart(fig, width='stretch')
st.caption("Varies sunlight (±6%), extra shading error (0-8%), tariff growth (0-7%/yr), degradation (0.3-0.8%/yr) and cost (±10%). Ranges are assumptions, not forecasts.")

from fpdf import FPDF
st.divider(); st.header("Download report")

def build_pdf():
    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(True, 15)
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "Roof-Ray: Rooftop Solar Estimate", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.multi_cell(0, 5, f"Location: {p['name']}, {p.get('admin1','')} ({p['latitude']:.2f}, {p['longitude']:.2f})\n"
                         f"Selected system: {kw} kW | Tilt {tilt} deg | Azimuth {azim} deg | Losses {loss}% | Shading {shade}%\n"
                         f"Tariff: Rs {rate}/unit, fixed Rs {fixed}/kW/month | Cost: Rs {cost_kw:,}/kW")
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Selected system result", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.multi_cell(0, 5, f"Generation: {gen.sum():,.0f} kWh/yr | Savings: Rs {save:,.0f}/yr\n"
                         f"Cost after subsidy: Rs {net_cost:,.0f} | Simple payback: {net_cost/save:.1f} yrs" if save > 0
                   else "Savings are zero under these inputs.")
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Size comparison (25 years)", ln=True)
    pdf.set_font("Helvetica", "", 9)
    for k_, r_ in res.iterrows():
        pdf.cell(0, 5, f"{k_} kW | cost Rs {r_['Cost after subsidy ₹']:,} | saving Rs {r_['Year-1 saving ₹']:,}/yr | "
                       f"payback {r_['Payback (yrs)']} yrs | IRR {r_['IRR %']}% | 25-yr net Rs {r_['25-yr net ₹']:,}".encode("latin-1", "replace").decode("latin-1"), ln=True)
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12); pdf.cell(0, 8, "Monte Carlo ranges (1,000 runs)", ln=True)
    pdf.set_font("Helvetica", "", 9)
    for r_ in rows:
        pdf.cell(0, 5, f"{r_['kW']} kW | payback P10/P50/P90: {r_['Payback P10']:.1f} / {r_['P50']:.1f} / {r_['P90']:.1f} yrs | "
                       f"within 6 yrs: {r_['Within 6y %']}%", ln=True)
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

st.download_button("Download PDF report", build_pdf(), "roofray_report.pdf", "application/pdf")

st.divider(); st.header("What matters most (payback sensitivity)")
tk = st.selectbox("System size (kW)", [2, 3, 4, 5], index=1, key="tk")

def pb_det(f=1.0, growth=0.03, deg=0.005, costf=1.0, rate_f=1.0):
    s = sim_g(tk, f) * rate_f
    nc = tk * cost_kw * costf - SUBSIDY(tk)
    cum = np.cumsum(s * (1 - deg) ** np.arange(25) * (1 + growth) ** np.arange(25))
    return float(np.argmax(cum >= nc) + 1) if cum[-1] >= nc else 26.0

base = pb_det()
tests = {
    "Sunlight / model error (±8%)": (pb_det(f=1.08), pb_det(f=0.92)),
    "Extra shading (0 to 10%)":     (pb_det(f=1.0), pb_det(f=0.90)),
    "Tariff growth (0 to 7%/yr)":   (pb_det(growth=0.07), pb_det(growth=0.0)),
    "Degradation (0.3 to 0.8%/yr)": (pb_det(deg=0.003), pb_det(deg=0.008)),
    "Installed cost (±15%)":        (pb_det(costf=0.85), pb_det(costf=1.15)),
    "Tariff rate (±10%)":           (pb_det(rate_f=1.10), pb_det(rate_f=0.90)),
}
tor = pd.DataFrame(tests, index=["good", "bad"]).T
tor["swing"] = (tor["bad"] - tor["good"]).abs()
tor = tor.sort_values("swing")
fig2 = go.Figure()
fig2.add_trace(go.Bar(y=tor.index, x=tor["good"] - base, base=base, orientation="h", name="Favourable", marker_color="#2e7d32"))
fig2.add_trace(go.Bar(y=tor.index, x=tor["bad"] - base, base=base, orientation="h", name="Unfavourable", marker_color="#c62828"))
fig2.update_layout(barmode="overlay", height=380, xaxis_title="Payback (years)",
                   title=f"{tk} kW: base payback {base:.1f} yrs")
st.plotly_chart(fig2, use_container_width=True)
st.caption("Each bar changes one assumption while the others stay at base. 26 means no payback within 25 years.")

st.divider(); st.header("Obstacle shading")
loc_idx = tmy.index + pd.Timedelta(hours=5.5)
hm = pd.DataFrame({"m": tmy.index.month, "h": loc_idx.hour, "s": mask}).pivot_table(
    index="h", columns="m", values="s", aggfunc="mean").loc[5:19]
fig3 = go.Figure(go.Heatmap(z=hm.values, x=MONTHS[:hm.shape[1]], y=hm.index, colorscale="Reds", colorbar_title="Shaded"))
fig3.update_layout(height=380, yaxis_title="Hour (IST)", title="Share of time panels are shaded")
st.plotly_chart(fig3, width="stretch")
loss_m = (poa * mask).groupby(poa.index.month).sum() / poa.groupby(poa.index.month).sum() * SHADE_LOSS * 100
st.dataframe(pd.DataFrame({"Shading loss %": loss_m.round(1).values}, index=MONTHS).T)
st.caption(f"Average yearly shading loss: {loss_m.mean():.1f}%. We compute when the sun is behind each obstacle, hour by hour. Obstacle sizes are manual inputs; while shaded, panels lose 80% of output (assumption). The PVGIS validation above includes this shading, so untick 'Use obstacle shading' to compare like with like.")

st.divider(); st.header("Battery verdict")
bm = st.radio("Metering rule", ["Net metering (exports credited)", "No credit for exports"], horizontal=True)
bc1, bc2, bc3 = st.columns(3)
b_cost = bc1.number_input("Battery cost ₹/kWh (installed)", 10000, 80000, 30000, 1000)
day_frac = bc2.slider("Share of usage in daytime %", 10, 70, 35) / 100
eff = bc3.slider("Round-trip efficiency %", 70, 98, 90) / 100

def battery_saving(cap):
    if cap == 0 or bm.startswith("Net"):
        # credits already offset evening use at 1:1, so a battery only adds losses
        return 0.0
    tot = 0.0
    for i in range(1, 13):
        days = 30.4
        G = gen[i] / days
        L = bills[i-1] / (rate * 1.09) / days
        surplus = max(G - L * day_frac, 0)
        shifted = min(surplus, cap * 0.9) * eff           # 90% usable depth
        shifted = min(shifted, L * (1 - day_frac))        # only evening load can use it
        tot += shifted * rate * 1.09 * days
    return tot

brow = []
for cap in [0, 5, 10]:
    extra = battery_saving(cap)
    cst = cap * b_cost
    pb_ = cst / extra if extra > 0 else None
    life = min(25, 10)  # battery replaced around year 10
    brow.append({"Battery kWh": cap, "Extra cost ₹": cst, "Extra savings ₹/yr": round(extra),
                 "Payback (yrs)": round(pb_, 1) if pb_ else "never",
                 "Pays back in 10-yr life": bool(pb_ and pb_ <= life)})
bdf = pd.DataFrame(brow).set_index("Battery kWh")
st.dataframe(bdf)
if all(r["Payback (yrs)"] == "never" or not r["Pays back in 10-yr life"] for r in brow[1:]):
    st.error("Battery does not pay back under these assumptions.")
else:
    st.warning("Battery may pay back only under the settings above. Check the metering rule with your DISCOM.")
st.caption("Assumed daytime/evening load split, 90% usable depth, ~10-year battery life. Backup power during outages is a benefit not counted here.")

with hero:
    st.header("Results as ranges (P10 to P90)")
    with st.expander("Uncertainty assumptions (editable)", expanded=False):
        u1, u2, u3 = st.columns(3)
        sun_sd = u1.slider("Sunlight / model error ±%", 0, 15, 6) / 100
        sh_max = u1.slider("Extra shading error up to %", 0, 20, 8) / 100
        g_rng = tuple(x / 100 for x in u2.slider("Tariff growth %/yr", 0, 12, (0, 7)))
        d_rng = tuple(x / 100 for x in u2.slider("Degradation %/yr", 0.0, 2.0, (0.3, 0.8), 0.1))
        cost_sd = u3.slider("Installed cost error ±%", 0, 30, 10) / 100
        inv_cost = u3.number_input("Inverter replacement ₹/kW", 0, 30000, 8000, 500)
        inv_year = u3.slider("Inverter replaced in year", 8, 15, 11)
    NR = 2000

    def mc_range(k):
        rg = np.random.default_rng(7)
        f = rg.normal(1, sun_sd, NR) * (1 - rg.uniform(0, sh_max, NR))
        gr = rg.uniform(*g_rng, NR); dg = rg.uniform(*d_rng, NR); cfac = rg.normal(1, cost_sd, NR)
        credit, new = np.zeros(NR), np.zeros(NR)
        for i in range(1, 13):
            u = max(bills[i-1] - fixed*sload*1.09, 0) / (rate * 1.09)
            g = g1[i] * k * f
            new += np.maximum(u - g - credit, 0) * rate * 1.09 + fixed*sload*1.09
            credit = np.maximum(g + credit - u, 0)
        sv = sum(bills) - new
        t = np.arange(25)
        flow = sv[:, None] * ((1 - dg)[:, None] ** t) * ((1 + gr)[:, None] ** t)
        flow[:, inv_year - 1] -= inv_cost * k
        nc = k * cost_kw * cfac - SUBSIDY(k)
        cum = np.cumsum(flow, axis=1) - nc[:, None]
        hit = cum >= 0
        pb = np.where(hit.any(1), hit.argmax(1) + 1, np.nan)
        return sv, nc, pb, cum

    def rng3(x, fmt):
        x = x[~np.isnan(x)]
        if len(x) == 0: return "never"
        lo, md, hi = np.percentile(x, [10, 50, 90])
        return f"{fmt(lo)} to {fmt(hi)} (typical {fmt(md)})"

    R = {k_: mc_range(k_) for k_ in [2, 3, 4, 5]}
    if kw not in R: R[kw] = mc_range(kw)
    sv, nc, pb, cum = R[kw]
    h1, h2, h3, h4 = st.columns(4)
    h1.metric(f"Savings/yr, {kw} kW", rng3(sv, lambda v: f"₹{v:,.0f}").split(" (")[0])
    h2.metric("Cost after subsidy", rng3(nc, lambda v: f"₹{v/1000:,.0f}k").split(" (")[0])
    h3.metric("Payback", rng3(pb, lambda v: f"{v:.1f}").split(" (")[0] + " yrs")
    h4.metric("Pays back within 6 yrs", f"{np.nansum(pb <= 6) / NR * 100:.0f}% of runs")

    tab = []
    for k_, (sv_, nc_, pb_, cum_) in R.items():
        tab.append({"kW": k_, "Savings/yr": rng3(sv_, lambda v: f"₹{v:,.0f}"),
                    "Payback (yrs)": rng3(pb_, lambda v: f"{v:.1f}"),
                    "25-yr net gain": rng3(cum_[:, -1], lambda v: f"₹{v/1000:,.0f}k"),
                    "Within 6 yrs": f"{np.nansum(pb_ <= 6) / NR * 100:.0f}%",
                    "Loss in 25 yrs": f"{(cum_[:, -1] < 0).mean() * 100:.0f}%"})
    st.dataframe(pd.DataFrame(tab).set_index("kW"), width="stretch")

    med = {k_: np.median(v[3][:, -1]) for k_, v in R.items()}
    top = max(med.values())
    good = [k_ for k_, m in med.items() if m >= 0.9 * top]
    st.success(f"Sizes within 10% of the best typical 25-year gain: {', '.join(str(x) for x in good)} kW. "
               f"Larger systems add cost faster than savings once your bill is mostly offset.")

    yrs = np.arange(1, 26)
    p10, p50, p90 = np.percentile(cum, [10, 50, 90], axis=0)
    fan = go.Figure()
    fan.add_trace(go.Scatter(x=yrs, y=p90, line=dict(width=0), showlegend=False))
    fan.add_trace(go.Scatter(x=yrs, y=p10, fill="tonexty", line=dict(width=0), name="P10 to P90 range"))
    fan.add_trace(go.Scatter(x=yrs, y=p50, name="Typical (P50)", line=dict(width=3)))
    fan.add_hline(y=0, line_dash="dot")
    fan.update_layout(height=380, title=f"{kw} kW: cumulative net cash by year (₹)", xaxis_title="Year")
    st.plotly_chart(fan, width="stretch")
    st.caption("2,000 runs vary sunlight, shading error, tariff growth, degradation and cost, and include an inverter replacement. A range is not a forecast.")

st.divider(); st.header("Quote auditor: claims vs your range")
st.caption("Enter the installer quotes you received. A price of 0 skips that quote.")
qcols = st.columns(3)
qrows, qflags = [], {}
rg_y = np.random.default_rng(11)
fy = rg_y.normal(1, sun_sd, NR) * (1 - rg_y.uniform(0, sh_max, NR))
ylo, ymd, yhi = np.percentile(g1.sum() * fy, [10, 50, 90])

for i, c in enumerate(qcols):
    with c:
        st.subheader(f"Quote {i+1}")
        qk = st.number_input("Size (kW)", 0.5, 20.0, [2.0, 3.0, 5.0][i], 0.5, key=f"qk{i}")
        qp = st.number_input("Price ₹ (before subsidy)", 0, 3000000, 0, 5000, key=f"qp{i}")
        qg = st.number_input("Claimed kWh/kW/year (0 = not given)", 0, 3000, 0, 50, key=f"qg{i}")
        qpb = st.number_input("Claimed payback yrs (0 = not given)", 0.0, 30.0, 0.0, 0.5, key=f"qpb{i}")
    if qp <= 0:
        continue
    sv_q, nc_q, pb_q, cum_q = mc_range(qk)
    flow_cum = cum_q + nc_q[:, None]                     # undo model cost
    own = flow_cum - (qp - SUBSIDY(qk))                  # use the quoted price
    hit = own >= 0
    pbq = np.where(hit.any(1), hit.argmax(1) + 1, np.nan)
    ok = pbq[~np.isnan(pbq)]
    p10, p50, p90 = np.percentile(ok, [10, 50, 90]) if len(ok) else (np.nan,) * 3
    per_kw = qp / qk
    flags = []
    if qg and qg > yhi:
        flags.append(f"Claims {qg} kWh/kW/yr; your range is {ylo:,.0f} to {yhi:,.0f}. Ask for the simulation behind it.")
    if qpb and len(ok) and qpb < p10:
        flags.append(f"Claimed payback {qpb} yrs is faster than 90% of your scenarios (P10 = {p10:.1f}).")
    if per_kw > cost_kw * (1 + 1.28 * cost_sd + 0.15):
        flags.append(f"₹{per_kw:,.0f}/kW is well above your cost input (₹{cost_kw:,}/kW).")
    if per_kw < cost_kw * 0.7:
        flags.append("Price is unusually low. Ask about panel brand, inverter warranty and net-meter paperwork.")
    if len(ok) < 0.5 * NR:
        flags.append("Pays back within 25 years in under half of the scenarios.")
    qflags[i] = flags
    qrows.append({"Quote": i + 1, "kW": qk, "₹/kW": round(per_kw),
                  "Net cost ₹": round(qp - SUBSIDY(qk)),
                  "Your payback range (yrs)": f"{p10:.1f} to {p90:.1f} (typical {p50:.1f})" if len(ok) else "never",
                  "Within 6 yrs": f"{np.nansum(pbq <= 6) / NR * 100:.0f}%",
                  "Verdict": "Check claims" if flags else "Within range"})

if qrows:
    st.dataframe(pd.DataFrame(qrows).set_index("Quote"), width="stretch")
    for i, fl in qflags.items():
        for f_ in fl:
            st.warning(f"Quote {i+1}: {f_}")
    st.markdown("**Ask every installer for:** the shading analysis, the generation simulation with its assumptions, panel and inverter warranty, who handles net-metering and subsidy paperwork, and the price if the sanctioned load must be raised.")
else:
    st.info("Enter a price for at least one quote to audit it.")

st.divider(); st.header("Consumption tracking")
up = st.file_uploader("Upload readings CSV (columns: date, units), or edit the table below", type="csv")
base_units = [max(bills[i] - fixed*sload*1.09, 0) / (rate * 1.09) for i in range(12)]
if up:
    d = pd.read_csv(up)
    d.columns = [c.strip().lower() for c in d.columns]
    d["date"] = pd.to_datetime(d["date"], dayfirst=True)
    units = d.groupby(d["date"].dt.month)["units"].sum().reindex(range(1, 13)).fillna(0).values
else:
    ed = st.data_editor(pd.DataFrame({"Month": MONTHS, "Units kWh": np.round(base_units)}),
                        hide_index=True, key="cons")
    units = ed["Units kWh"].values.astype(float)

solar_m = gen.reindex(range(1, 13)).values
summer = units[2:6].mean(); other = np.r_[units[:2], units[6:]].mean()
m1, m2, m3, m4 = st.columns(4)
m1.metric("Yearly use", f"{units.sum():,.0f} kWh")
m2.metric("Average per day", f"{units.sum()/365:,.1f} kWh")
m3.metric("Peak month", MONTHS[int(units.argmax())], f"{units.max():,.0f} kWh")
m4.metric("Summer vs other months", f"{summer/other:.2f}x" if other else "n/a")

cov = np.minimum(solar_m, units).sum() / units.sum() * 100 if units.sum() else 0
st.metric(f"Share of use met by {kw} kW solar (monthly basis)", f"{cov:.0f}%")
tr = go.Figure()
tr.add_trace(go.Bar(x=MONTHS, y=units, name="Consumption kWh"))
tr.add_trace(go.Scatter(x=MONTHS, y=solar_m, name="Solar kWh", line=dict(width=3)))
tr.update_layout(height=360, title="Consumption vs solar by month")
st.plotly_chart(tr, width="stretch")
est = units * rate * 1.09 + fixed * sload * 1.09
st.dataframe(pd.DataFrame({"Units kWh": units.round(), "Solar kWh": solar_m.round(),
                           "Estimated bill ₹": est.round()}, index=MONTHS).T)
if other and summer / other > 1.4:
    st.info("Summer use is much higher than other months, which is typical of cooling load. Solar output also peaks in these months, which helps.")

st.divider(); st.header("Battery backup estimate")
st.caption("Which appliances must run during a power cut? Edit watts and hours.")
APPL = pd.DataFrame({
    "Appliance": ["LED lights (8)", "Ceiling fans (3)", "Fridge", "WiFi router", "TV", "Laptop", "Water pump", "AC (1.5 ton)"],
    "Watts": [80, 225, 150, 15, 100, 60, 750, 1500],
    "Run on backup": [True, True, True, True, False, True, False, False]})
ae = st.data_editor(APPL, hide_index=True, key="appl", num_rows="dynamic")
sel = ae[ae["Run on backup"] == True]
load_w = float(sel["Watts"].sum())
bk1, bk2, bk3 = st.columns(3)
dod = bk1.slider("Usable battery depth %", 50, 100, 90) / 100
inv_eff = bk2.slider("Inverter efficiency %", 80, 98, 92) / 100
need_h = bk3.slider("Backup hours needed", 1, 24, 4)
bk_cost = st.number_input("Battery cost ₹/kWh (installed)", 10000, 80000, 30000, 1000, key="bkc")

if load_w <= 0:
    st.info("Tick at least one appliance.")
else:
    brows = []
    for cap in [2.5, 5, 10, 15]:
        hrs = cap * 1000 * dod * inv_eff / load_w
        brows.append({"Battery kWh": cap, "Backup hours": round(hrs, 1),
                      "Meets need": "Yes" if hrs >= need_h else "No", "Cost ₹": round(cap * bk_cost)})
    st.metric("Backup load", f"{load_w:,.0f} W")
    st.dataframe(pd.DataFrame(brows).set_index("Battery kWh"))
    req = load_w * need_h / (1000 * dod * inv_eff)
    st.success(f"For {need_h} hours you need about {req:.1f} kWh usable, roughly ₹{req * bk_cost:,.0f} installed.")
    peak = sel["Watts"].max()
    st.caption(f"Check the inverter rating too: it must handle the combined peak load, and motors (pump, AC, fridge) draw 3 to 6 times their rated watts when starting. A plain grid-tied solar system shuts down during a power cut, so backup needs a hybrid inverter with a battery. Largest single load: {peak:,.0f} W.")
    if "AC (1.5 ton)" in sel["Appliance"].values:
        st.warning("Running an AC on backup needs a very large battery and inverter. Most homes back up lights, fans, fridge and router only.")
    sol_day = float(gen.mean()) / 30.4 if len(gen) else 0
    st.caption(f"Typical solar output is about {sol_day:,.1f} kWh/day for {kw} kW, so a cloudy day can leave the battery partly charged.")

st.divider(); st.header("Excess solar sharing (simulation)")
surplus = np.maximum(solar_m - units, 0)
st.metric("Yearly surplus after your own use", f"{surplus.sum():,.0f} kWh")
if surplus.sum() <= 0:
    st.info("No surplus at this size and consumption. Try a larger system or lower consumption.")
else:
    nb = st.data_editor(pd.DataFrame({"Neighbour": ["Home A", "Home B", "Shop C"],
                                      "Monthly use kWh": [150.0, 250.0, 400.0]}),
                        hide_index=True, num_rows="dynamic", key="nb")
    s1, s2 = st.columns(2)
    peer = s1.number_input("Sharing price ₹/unit", 0.0, 30.0, 4.5, 0.1)
    exp_credit = s2.number_input("What you would get for exports otherwise ₹/unit", 0.0, 30.0, 2.0, 0.1)
    retail = rate * 1.09
    dem = nb["Monthly use kWh"].values.astype(float)
    tot_dem = dem.sum()
    if tot_dem <= 0:
        st.info("Enter neighbour usage.")
    else:
        shared_m = np.minimum(surplus, tot_dem)
        share_i = (shared_m.sum() * dem / tot_dem)
        owner_gain = shared_m.sum() * (peer - exp_credit)
        nb_save = share_i * (retail - peer)
        r1, r2, r3 = st.columns(3)
        r1.metric("Units shared per year", f"{shared_m.sum():,.0f} kWh")
        r2.metric("Your extra income vs exports", f"₹{owner_gain:,.0f}/yr")
        r3.metric("Neighbours' total saving", f"₹{nb_save.sum():,.0f}/yr")
        st.dataframe(pd.DataFrame({"Neighbour": nb["Neighbour"], "Units received kWh": share_i.round(),
                                   "Saving ₹/yr": nb_save.round()}).set_index("Neighbour"))
        sf = go.Figure()
        sf.add_trace(go.Bar(x=MONTHS, y=surplus, name="Your surplus kWh"))
        sf.add_trace(go.Scatter(x=MONTHS, y=np.full(12, tot_dem), name="Neighbour demand kWh", line=dict(width=3)))
        sf.update_layout(height=340, title="Surplus vs neighbour demand by month")
        st.plotly_chart(sf, width="stretch")
        if peer >= retail:
            st.warning("Sharing price is at or above the retail tariff, so neighbours save nothing.")
        if peer <= exp_credit:
            st.warning("Sharing price is at or below your export credit, so you gain nothing.")
    st.caption("Simulation only. Selling or sharing power between households is allowed only under specific schemes (group or virtual net metering, in some states and housing societies). Check your DISCOM's rules before relying on this.")

st.divider(); st.header("Commercial mode (shops, offices, small industry)")
st.caption("Uses the monthly consumption table above, so edit that table to your business's units. The residential subsidy is not applied.")
cm1, cm2, cm3 = st.columns(3)
c_rate = cm1.number_input("Energy rate ₹/kWh (incl. duty)", 0.0, 30.0, 8.0, 0.1, key="c_rate")
c_credit = cm1.number_input("Export credit ₹/kWh", 0.0, 30.0, 3.0, 0.1, key="c_credit")
c_day = cm2.slider("Share of use in solar hours %", 10, 100, 70, key="c_day") / 100
c_cost = cm2.number_input("Installed cost ₹/kW", 20000, 100000, 50000, 1000, key="c_cost")
c_area = cm3.number_input("Usable roof area m²", 10.0, 5000.0, 300.0, 10.0, key="c_area")
c_m2 = cm3.number_input("Roof area per kW (m²)", 6.0, 20.0, 10.0, 0.5, key="c_m2")
c_gr = st.slider("Tariff growth %/yr", 0, 10, 3, key="c_gr") / 100

max_kw = c_area / c_m2
cands = sorted({s for s in [5, 10, 25, 50, 100, 250] if s <= max_kw} | {round(max_kw, 1)})
if units.sum() <= 0:
    st.info("Enter monthly consumption in the table above.")
else:
    crow, ccf = [], {}
    for ck in cands:
        sav = used = tot = 0.0
        for i in range(1, 13):
            g = g1[i] * ck
            self_u = min(g, units[i-1] * c_day)
            sav += self_u * c_rate + (g - self_u) * c_credit
            used += self_u; tot += g
        nc = ck * c_cost
        cf = [-nc] + [sav * (1 - 0.005) ** t * (1 + c_gr) ** t for t in range(25)]
        ccf[ck] = cf
        crow.append({"kW": ck, "Cost ₹": round(nc), "Savings ₹/yr": round(sav),
                     "Self-use %": round(used / tot * 100) if tot else 0,
                     "Payback (yrs)": payback(cf), "IRR %": round(irr(cf) * 100, 1),
                     "25-yr net ₹": round(sum(cf))})
    cdf = pd.DataFrame(crow).set_index("kW")
    st.dataframe(cdf, width="stretch")
    best = cdf["25-yr net ₹"].idxmax()
    st.success(f"Best 25-year gain: {best} kW (roof fits up to {max_kw:,.0f} kW).")
    cfg = go.Figure()
    for ck, cf in ccf.items():
        cfg.add_trace(go.Scatter(x=list(range(26)), y=np.cumsum(cf), name=f"{ck} kW"))
    cfg.add_hline(y=0, line_dash="dot")
    cfg.update_layout(height=360, title="Cumulative cash by year (₹)", xaxis_title="Year")
    st.plotly_chart(cfg, width="stretch")
    st.caption("Larger systems export more, and exports earn the lower credit, so returns flatten once solar exceeds your daytime use. Demand charges are not reduced here, because solar cannot be relied on to cut peak demand. Tax benefits such as depreciation, and any state or open-access rules, are not modelled. Confirm them with your CA and DISCOM.")

from datetime import datetime, timedelta
st.divider(); st.header("Complaint register and tracking")
CATS = ["Low generation", "Inverter fault", "Net-meter delay", "Subsidy not received", "Billing error", "Installation defect", "Other"]
STAT = ["Open", "In progress", "Resolved", "Closed"]
SLA = {"Low generation": 7, "Inverter fault": 3, "Net-meter delay": 30, "Subsidy not received": 45,
       "Billing error": 15, "Installation defect": 10, "Other": 15}
COLS = ["ID", "Created", "Category", "Against", "Description", "Status", "Due", "Notes"]
if "cmp" not in st.session_state:
    st.session_state.cmp = pd.DataFrame(columns=COLS)

upc = st.file_uploader("Load saved complaints (CSV)", type="csv", key="cmpup")
if upc is not None and st.button("Load file"):
    ld = pd.read_csv(upc)
    if set(COLS) <= set(ld.columns):
        st.session_state.cmp = ld[COLS].astype(str)
        st.rerun()
    else:
        st.error("CSV is missing columns: " + ", ".join(sorted(set(COLS) - set(ld.columns))))

with st.form("cmpform", clear_on_submit=True):
    f1, f2 = st.columns(2)
    cat = f1.selectbox("Category", CATS)
    agn = f2.selectbox("Against", ["Installer", "DISCOM (BESCOM etc.)", "Subsidy portal", "Inverter maker", "Other"])
    desc = st.text_area("What happened?")
    if st.form_submit_button("Register complaint"):
        if not desc.strip():
            st.error("Describe the problem first.")
        else:
            now = datetime.now()
            cid = f"RR-{now:%y%m%d}-{len(st.session_state.cmp) + 1:03d}"
            row = {"ID": cid, "Created": f"{now:%Y-%m-%d}", "Category": cat, "Against": agn,
                   "Description": desc.strip(), "Status": "Open",
                   "Due": f"{(now + timedelta(days=SLA[cat])):%Y-%m-%d}", "Notes": ""}
            st.session_state.cmp = pd.concat([st.session_state.cmp, pd.DataFrame([row])], ignore_index=True)
            st.success(f"Registered {cid}. Keep this ID for follow-ups.")

cdf_ = st.session_state.cmp
if len(cdf_):
    flt = st.multiselect("Show status", STAT, default=["Open", "In progress"])
    view = cdf_[cdf_["Status"].isin(flt)]
    ed_ = st.data_editor(view, hide_index=True, key="cmped", disabled=["ID", "Created", "Category", "Against", "Description", "Due"],
                         column_config={"Status": st.column_config.SelectboxColumn(options=STAT)})
    if st.button("Save changes"):
        st.session_state.cmp.loc[view.index, ["Status", "Notes"]] = ed_[["Status", "Notes"]].values
        st.rerun()
    today = datetime.now().strftime("%Y-%m-%d")
    over = cdf_[(cdf_["Status"].isin(["Open", "In progress"])) & (cdf_["Due"] < today)]
    k1, k2, k3 = st.columns(3)
    k1.metric("Total", len(cdf_))
    k2.metric("Unresolved", int(cdf_["Status"].isin(["Open", "In progress"]).sum()))
    k3.metric("Past target date", len(over))
    if len(over):
        st.warning("Past the target date: " + ", ".join(over["ID"]) + ". Escalate in writing and keep copies.")
    st.download_button("Download complaints CSV", cdf_.to_csv(index=False), "complaints.csv", "text/csv")
else:
    st.info("No complaints registered yet.")
st.caption("Demo tracker: it stores complaints only in this browser session, so download the CSV to keep them. Target dates are our assumptions, not legal deadlines. File the real complaint with your DISCOM's consumer grievance channel, the installer, or the subsidy portal, and escalate to the consumer forum or ombudsman if unresolved.")

import re, io
import speech_recognition as sr
st.divider(); st.header("Voice input")
VLANG = {"English (India)": "en-IN", "Hindi": "hi-IN", "Kannada": "kn-IN", "Tamil": "ta-IN", "Telugu": "te-IN", "Marathi": "mr-IN", "Bengali": "bn-IN", "Gujarati": "gu-IN", "Malayalam": "ml-IN", "Punjabi": "pa-IN"}
vl = st.selectbox("Language", list(VLANG), key="vlang")
LANG = VLANG[vl]
st.caption('Try: "my monthly bill is 2500 rupees, tariff 6 rupees per unit, 3 kilowatt, Mumbai" or "summer bill 4000 winter bill 2000".')
@st.cache_resource(show_spinner="Loading speech model (first time only, about a minute)...")
def whisper_model():
    from faster_whisper import WhisperModel
    return WhisperModel("small", device="cpu", compute_type="int8")   # use "base" if memory is tight

WL = {"en-IN": "en", "hi-IN": "hi", "kn-IN": "kn", "ta-IN": "ta", "te-IN": "te",
      "mr-IN": "mr", "bn-IN": "bn", "gu-IN": "gu", "ml-IN": "ml", "pa-IN": "pa"}
HINT = "Bill 3000 rupees. Tariff 6 rupees per unit. 4 kilowatt solar. Bengaluru, Mysuru, Mumbai, Pune, Delhi, Chennai, Hyderabad."

def transcribe(raw, lang):
    segs, _ = whisper_model().transcribe(io.BytesIO(raw), language=WL[lang], initial_prompt=HINT, beam_size=5)
    return " ".join(x.text for x in segs).strip()

audio = st.audio_input("Record")
if audio is not None and st.session_state.get("last_audio") != (hash(audio.getvalue()), LANG):
    st.session_state["last_audio"] = (hash(audio.getvalue()), LANG)
    try:
        rec = sr.Recognizer()
        with sr.AudioFile(io.BytesIO(audio.getvalue())) as src:
            clip = rec.record(src)
        try:
            st.session_state["vt_box"] = transcribe(audio.getvalue(), LANG)
        except Exception as we:
            st.caption(f"Whisper unavailable ({we}); using Google instead.")
            st.session_state["vt_box"] = rec.recognize_google(clip, language=LANG)
    except sr.UnknownValueError:
        st.warning("Could not understand the audio. Speak closer to the mic and try again.")
    except Exception as e:
        st.error(f"Transcription failed (needs internet): {e}")

vt = st.text_area("Transcript (edit if needed)", key="vt_box")

import unicodedata
def ascii_digits(t):
    return "".join(str(unicodedata.digit(c)) if c.isdigit() and not c.isascii() else c for c in t)

NW = dict(zero=0, one=1, two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, eleven=11,
          twelve=12, thirteen=13, fourteen=14, fifteen=15, sixteen=16, seventeen=17, eighteen=18, nineteen=19,
          twenty=20, thirty=30, forty=40, fifty=50, sixty=60, seventy=70, eighty=80, ninety=90)
def words_to_digits(t):
    out, cur, tot, act = [], 0, 0, False
    for w in t.split():
        wc = w.strip(".,")
        if wc in NW: cur += NW[wc]; act = True
        elif wc == "hundred" and act: cur = max(cur, 1) * 100
        elif wc in ("thousand", "lakh", "lakhs") and act:
            tot += max(cur, 1) * (1000 if wc == "thousand" else 100000); cur = 0
        elif wc == "and" and act: continue
        else:
            if act: out.append(str(tot + cur)); cur = tot = 0; act = False
            out.append(w)
    if act: out.append(str(tot + cur))
    return " ".join(out)

def parse_voice(t):
    t = words_to_digits(ascii_digits(t).lower().replace(",", ""))
    out, found = {}, []
    num = r"(\d+(?:\.\d+)?)"
    m = re.search(r"summer[^\d]{0,25}" + num, t)
    w = re.search(r"winter[^\d]{0,25}" + num, t)
    b = re.search(r"(?:bill|बिल|ಬಿಲ್|பில்|బిల్లు|బిల్|বিল|બિલ|ബിൽ|ਬਿੱਲ)[^\d]{0,25}" + num, t)
    if m or w:
        for i, mo in enumerate(MONTHS):
            val = (m if i in (2, 3, 4, 5) else w)
            if val: out[mo] = int(float(val.group(1)))
        found.append("summer/winter bills")
    elif b:
        for mo in MONTHS: out[mo] = int(float(b.group(1)))
        found.append("monthly bill")
    r = re.search(r"(?:tariff|rate|rupees? per unit|दर|ದರ|கட்டணம்|రేటు|ధర|দর|દર|നിരക്ക്|ਦਰ)[^\d]{0,15}" + num, t) or re.search(num + r"\s*(?:rupees?|rs)\s*(?:per|a|/)\s*unit", t)
    if r: out["rate_in"] = min(30.0, float(r.group(1))); found.append("tariff")
    k = re.search(num + r"\s*(?:kw|kilowatts?|kilo watts?|किलोवाट|किलोवॅट|ಕಿಲೋವ್ಯಾಟ್|கிலோவாட்|కిలోవాట్|কিলোওয়াট|કિલોવોટ|കിലോവാട്ട്|ਕਿਲੋਵਾਟ)", t)
    if k: out["kw_sl"] = float(min(10.0, max(1.0, round(float(k.group(1)) * 2) / 2))); found.append("size")
    c = re.search(r"(?:in|city|at|location)\s+([a-z ]{3,25})$", t.strip()) or re.search(r"(?:in|city|at)\s+([a-z]{3,20})\b", t)
    if c: out["q_place"] = c.group(1).strip().title(); found.append("place")
    return out, found

if vt.strip():
    st.caption("Parser sees: " + words_to_digits(ascii_digits(vt).lower().replace(",", "")))
    got, found = parse_voice(vt)
    if got:
        st.info("Understood: " + ", ".join(found) + ". Check the values, then apply.")
        st.json({k: v for k, v in got.items() if k not in MONTHS} | ({"monthly bills": [got[m] for m in MONTHS if m in got]} if any(m in got for m in MONTHS) else {}))
        def _apply_voice(g):
            for k_, v_ in g.items():
                st.session_state[k_] = v_
        st.button("Apply to the sidebar", on_click=_apply_voice, args=(got,))
        st.caption("After clicking, open the sidebar (arrow at top left) to see the new values.")
    else:
        st.warning("No bill, tariff, size or place found in the text. Say numbers as digits where possible.")
st.caption("Audio is sent to Google's free speech service for transcription, so avoid reading out personal details. Recognition can be wrong, so always check the values before applying.")


st.divider(); st.header("Plain-language summary")
LT = {
 "English": {"main": "For a {kw} kW system in {place}: expected generation is about {gen} units a year. Yearly saving is likely between ₹{a} and ₹{b}. Cost after subsidy is about ₹{c}.",
   "pb": "Payback is likely between {q1} and {q3} years (typical {q2}). In {w}% of scenarios it pays back within 6 years.",
   "nopb": "Under these inputs the system does not pay back within 25 years.",
   "disc": "This is an estimate, not a quote or financial advice."},
 "हिन्दी": {"main": "{place} में {kw} किलोवाट सिस्टम से साल भर में लगभग {gen} यूनिट बिजली बनने का अनुमान है। सालाना बचत ₹{a} से ₹{b} के बीच रहने की संभावना है। सब्सिडी के बाद लागत लगभग ₹{c} होगी।",
   "pb": "लागत वापस आने में {q1} से {q3} साल लग सकते हैं (सामान्यतः {q2} साल)। {w}% परिदृश्यों में 6 साल के भीतर लागत वापस आ जाती है।",
   "nopb": "इन इनपुट के साथ 25 साल में लागत वापस नहीं आती।",
   "disc": "यह केवल एक अनुमान है, कोटेशन या वित्तीय सलाह नहीं।"},
 "ಕನ್ನಡ": {"main": "{place}ನಲ್ಲಿ {kw} ಕಿಲೋವ್ಯಾಟ್ ವ್ಯವಸ್ಥೆಯಿಂದ ವರ್ಷಕ್ಕೆ ಸುಮಾರು {gen} ಯೂನಿಟ್ ವಿದ್ಯುತ್ ಉತ್ಪಾದನೆಯಾಗುವ ನಿರೀಕ್ಷೆಯಿದೆ. ವಾರ್ಷಿಕ ಉಳಿತಾಯ ₹{a} ರಿಂದ ₹{b} ನಡುವೆ ಇರುವ ಸಾಧ್ಯತೆ ಇದೆ. ಸಬ್ಸಿಡಿ ನಂತರದ ವೆಚ್ಚ ಸುಮಾರು ₹{c}.",
   "pb": "ಹೂಡಿಕೆ ಮರಳಿ ಬರಲು {q1} ರಿಂದ {q3} ವರ್ಷ ಬೇಕಾಗಬಹುದು (ಸಾಮಾನ್ಯವಾಗಿ {q2} ವರ್ಷ). {w}% ಸನ್ನಿವೇಶಗಳಲ್ಲಿ 6 ವರ್ಷಗಳೊಳಗೆ ಹೂಡಿಕೆ ಮರಳುತ್ತದೆ.",
   "nopb": "ಈ ಇನ್‌ಪುಟ್‌ಗಳೊಂದಿಗೆ 25 ವರ್ಷಗಳಲ್ಲಿ ಹೂಡಿಕೆ ಮರಳುವುದಿಲ್ಲ.",
   "disc": "ಇದು ಕೇವಲ ಅಂದಾಜು, ಕೊಟೇಶನ್ ಅಥವಾ ಹಣಕಾಸು ಸಲಹೆ ಅಲ್ಲ."},
 "தமிழ்": {"main": "{place}-இல் {kw} கிலோவாட் அமைப்பால் ஆண்டுக்கு சுமார் {gen} யூனிட் மின்சாரம் உற்பத்தியாகும் என எதிர்பார்க்கப்படுகிறது. ஆண்டு சேமிப்பு ₹{a} முதல் ₹{b} வரை இருக்கலாம். மானியத்திற்குப் பிறகான செலவு சுமார் ₹{c}.",
   "pb": "முதலீடு திரும்ப {q1} முதல் {q3} ஆண்டுகள் ஆகலாம் (பொதுவாக {q2} ஆண்டுகள்). {w}% சூழ்நிலைகளில் 6 ஆண்டுகளுக்குள் முதலீடு திரும்பும்.",
   "nopb": "இந்த உள்ளீடுகளுடன் 25 ஆண்டுகளில் முதலீடு திரும்பாது.",
   "disc": "இது ஒரு மதிப்பீடு மட்டுமே, விலைப்புள்ளி அல்லது நிதி ஆலோசனை அல்ல."},
 "తెలుగు": {"main": "{place}లో {kw} కిలోవాట్ వ్యవస్థ ద్వారా సంవత్సరానికి సుమారు {gen} యూనిట్ల విద్యుత్ ఉత్పత్తి అవుతుందని అంచనా. వార్షిక పొదుపు ₹{a} నుండి ₹{b} మధ్య ఉండే అవకాశం ఉంది. సబ్సిడీ తర్వాత ఖర్చు సుమారు ₹{c}.",
   "pb": "పెట్టుబడి తిరిగి రావడానికి {q1} నుండి {q3} సంవత్సరాలు పట్టవచ్చు (సాధారణంగా {q2} సంవత్సరాలు). {w}% పరిస్థితుల్లో 6 సంవత్సరాల్లోపు పెట్టుబడి తిరిగి వస్తుంది.",
   "nopb": "ఈ ఇన్‌పుట్‌లతో 25 సంవత్సరాల్లో పెట్టుబడి తిరిగి రాదు.",
   "disc": "ఇది కేవలం అంచనా మాత్రమే, కొటేషన్ లేదా ఆర్థిక సలహా కాదు."},
 "मराठी": {"main": "{place} येथे {kw} किलोवॅट प्रणालीतून वर्षाला सुमारे {gen} युनिट वीज निर्मिती होण्याचा अंदाज आहे. वार्षिक बचत ₹{a} ते ₹{b} दरम्यान असण्याची शक्यता आहे. अनुदानानंतर खर्च सुमारे ₹{c} असेल.",
   "pb": "गुंतवणूक परत मिळण्यास {q1} ते {q3} वर्षे लागू शकतात (सर्वसाधारणपणे {q2} वर्षे). {w}% परिस्थितींमध्ये 6 वर्षांत गुंतवणूक परत मिळते.",
   "nopb": "या माहितीनुसार 25 वर्षांत गुंतवणूक परत मिळत नाही.",
   "disc": "हा केवळ अंदाज आहे, कोटेशन किंवा आर्थिक सल्ला नाही."},
 "বাংলা": {"main": "{place}-এ {kw} কিলোওয়াট সিস্টেম থেকে বছরে প্রায় {gen} ইউনিট বিদ্যুৎ উৎপাদনের অনুমান করা হচ্ছে। বার্ষিক সাশ্রয় ₹{a} থেকে ₹{b}-এর মধ্যে হতে পারে। ভর্তুকির পর খরচ প্রায় ₹{c}।",
   "pb": "খরচ ফেরত পেতে {q1} থেকে {q3} বছর লাগতে পারে (সাধারণত {q2} বছর)। {w}% পরিস্থিতিতে 6 বছরের মধ্যে খরচ ফেরত আসে।",
   "nopb": "এই তথ্য অনুযায়ী 25 বছরেও খরচ ফেরত আসে না।",
   "disc": "এটি শুধুই একটি অনুমান, কোটেশন বা আর্থিক পরামর্শ নয়।"},
 "ગુજરાતી": {"main": "{place}માં {kw} કિલોવોટ સિસ્ટમથી વર્ષે લગભગ {gen} યુનિટ વીજળી ઉત્પન્ન થવાનો અંદાજ છે. વાર્ષિક બચત ₹{a} થી ₹{b} વચ્ચે રહેવાની શક્યતા છે. સબસિડી પછીનો ખર્ચ લગભગ ₹{c} થશે.",
   "pb": "રોકાણ પાછું મળતાં {q1} થી {q3} વર્ષ લાગી શકે છે (સામાન્ય રીતે {q2} વર્ષ). {w}% પરિસ્થિતિઓમાં 6 વર્ષમાં રોકાણ પાછું મળે છે.",
   "nopb": "આ ઇનપુટ સાથે 25 વર્ષમાં રોકાણ પાછું મળતું નથી.",
   "disc": "આ માત્ર અંદાજ છે, ક્વોટેશન કે નાણાકીય સલાહ નથી."},
 "മലയാളം": {"main": "{place}-ൽ {kw} കിലോവാട്ട് സിസ്റ്റത്തിൽ നിന്ന് വർഷം ഏകദേശം {gen} യൂണിറ്റ് വൈദ്യുതി ഉത്പാദിപ്പിക്കപ്പെടുമെന്ന് കണക്കാക്കുന്നു. വാർഷിക ലാഭം ₹{a} മുതൽ ₹{b} വരെയാകാൻ സാധ്യതയുണ്ട്. സബ്സിഡിക്ക് ശേഷമുള്ള ചെലവ് ഏകദേശം ₹{c}.",
   "pb": "മുടക്കുമുതൽ തിരികെ ലഭിക്കാൻ {q1} മുതൽ {q3} വർഷം വരെ എടുത്തേക്കാം (സാധാരണ {q2} വർഷം). {w}% സാഹചര്യങ്ങളിൽ 6 വർഷത്തിനുള്ളിൽ മുടക്കുമുതൽ തിരികെ ലഭിക്കും.",
   "nopb": "ഈ ഇൻപുട്ടുകളോടെ 25 വർഷത്തിനുള്ളിൽ മുടക്കുമുതൽ തിരികെ ലഭിക്കില്ല.",
   "disc": "ഇത് ഒരു ഏകദേശ കണക്ക് മാത്രമാണ്, ക്വട്ടേഷനോ സാമ്പത്തിക ഉപദേശമോ അല്ല."},
 "ਪੰਜਾਬੀ": {"main": "{place} ਵਿੱਚ {kw} ਕਿਲੋਵਾਟ ਸਿਸਟਮ ਤੋਂ ਸਾਲ ਵਿੱਚ ਲਗਭਗ {gen} ਯੂਨਿਟ ਬਿਜਲੀ ਬਣਨ ਦਾ ਅੰਦਾਜ਼ਾ ਹੈ। ਸਾਲਾਨਾ ਬੱਚਤ ₹{a} ਤੋਂ ₹{b} ਵਿਚਕਾਰ ਹੋਣ ਦੀ ਸੰਭਾਵਨਾ ਹੈ। ਸਬਸਿਡੀ ਤੋਂ ਬਾਅਦ ਖਰਚਾ ਲਗਭਗ ₹{c} ਹੋਵੇਗਾ।",
   "pb": "ਲਾਗਤ ਵਾਪਸ ਆਉਣ ਵਿੱਚ {q1} ਤੋਂ {q3} ਸਾਲ ਲੱਗ ਸਕਦੇ ਹਨ (ਆਮ ਤੌਰ 'ਤੇ {q2} ਸਾਲ)। {w}% ਹਾਲਾਤਾਂ ਵਿੱਚ 6 ਸਾਲਾਂ ਦੇ ਅੰਦਰ ਲਾਗਤ ਵਾਪਸ ਆ ਜਾਂਦੀ ਹੈ।",
   "nopb": "ਇਨ੍ਹਾਂ ਇਨਪੁੱਟਾਂ ਨਾਲ 25 ਸਾਲਾਂ ਵਿੱਚ ਲਾਗਤ ਵਾਪਸ ਨਹੀਂ ਆਉਂਦੀ।",
   "disc": "ਇਹ ਸਿਰਫ਼ ਇੱਕ ਅੰਦਾਜ਼ਾ ਹੈ, ਕੋਟੇਸ਼ਨ ਜਾਂ ਵਿੱਤੀ ਸਲਾਹ ਨਹੀਂ।"},
}
sl = st.selectbox("Language", list(LT), key="sumlang")
_sv, _nc, _pb, _cum = R[kw]
_ok = _pb[~np.isnan(_pb)]
_a, _b = np.percentile(_sv, [10, 90])
T = LT[sl]
txt = T["main"].format(kw=kw, place=p["name"], gen=f"{gen.sum():,.0f}",
                       a=f"{_a:,.0f}", b=f"{_b:,.0f}", c=f"{np.median(_nc):,.0f}")
if len(_ok):
    _q1, _q2, _q3 = np.percentile(_ok, [10, 50, 90])
    txt += " " + T["pb"].format(q1=f"{_q1:.1f}", q2=f"{_q2:.1f}", q3=f"{_q3:.1f}",
                                w=int(round(np.nansum(_pb <= 6) / NR * 100)))
else:
    txt += " " + T["nopb"]
txt += " " + T["disc"]
st.success(txt)
st.download_button("Download summary (txt)", txt, "roofray_summary.txt", "text/plain")
st.caption("Fixed templates filled with the engine's numbers, so no figures are invented. Only this summary is translated. Have a native speaker check each language before the demo.")
