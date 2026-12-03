import streamlit as st, pandas as pd, numpy as np, pvlib
from engine.live_data import live_tmy, geocode

st.set_page_config(page_title="Roof-Ray", page_icon="☀️", layout="wide")
st.title("☀️ Roof-Ray: live rooftop solar estimate")

MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
SUBSIDY = lambda kw: 30000*min(kw,2) + 18000*max(0,min(kw,3)-2)

with st.sidebar:
    st.header("Location")
    q = st.text_input("Search any place in India", "Bengaluru")
    places = geocode(q)
    if not places:
        st.error("No match"); st.stop()
    p = st.selectbox("Match", places, format_func=lambda x: f"{x['name']}, {x.get('admin1','')}")
    st.header("System")
    kw = st.slider("Size (kW)", 1.0, 10.0, 3.0, 0.5)
    cost_kw = st.number_input("Cost ₹/kW", 30000, 120000, 65000, 1000)
    tilt = st.slider("Tilt°", 0, 40, min(40, int(abs(p["latitude"]))))
    azim = st.slider("Azimuth° (180 = south)", 90, 270, 180)
    loss = st.slider("Other losses %", 0, 30, 10)
    shade = st.slider("Shading %", 0, 40, 5)
    st.header("Tariff")
    rate = st.number_input("₹/unit", 0.0, 30.0, 5.8, 0.1)
    fixed = st.number_input("Fixed ₹/kW/month", 0.0, 500.0, 150.0, 10.0)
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
ac = (dc/1000) * (1 - loss/100) * (1 - shade/100) * 0.96
gen = ac.groupby(ac.index.month).sum()           # kWh per month

rows, credit = [], 0.0
for i, m in enumerate(MONTHS, 1):
    units = max(bills[i-1] - fixed*kw*0, 0) / (rate*1.09)   # approx units from bill
    net = max(units - gen[i] - credit, 0)
    credit = max(gen[i] + credit - units, 0)
    new_bill = net*rate*1.09 + fixed*3*0
    rows.append((m, round(units), round(gen[i]), round(new_bill), bills[i-1]))
df = pd.DataFrame(rows, columns=["Month","Used kWh","Solar kWh","Bill with solar ₹","Bill now ₹"]).set_index("Month")

save = (df["Bill now ₹"] - df["Bill with solar ₹"]).sum()
cost = kw*cost_kw; net_cost = cost - SUBSIDY(kw)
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
        u = bills[i-1] / (rate * 1.09)
        g = g1[i] * k
        new += max(u - g - credit, 0) * rate * 1.09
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
        u = bills[i-1] / (rate * 1.09)
        g = g1[i] * k * f
        new += max(u - g - credit, 0) * rate * 1.09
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
st.plotly_chart(fig, use_container_width=True)
st.caption("Varies sunlight (±6%), extra shading error (0-8%), tariff growth (0-7%/yr), degradation (0.3-0.8%/yr) and cost (±10%). Ranges are assumptions, not forecasts.")
