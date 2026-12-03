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