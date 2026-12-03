"""Phase 9 | Owner: Person B
Streamlit app. Run from the project root: streamlit run app.py
"""
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from engine.pipeline import USE_MOCK, simulate

st.set_page_config(page_title='ROOFRAY', layout='wide')
st.warning('Estimate only. Not financial advice and not a quote. Assumptions are '
           'listed at the bottom; verify with your DISCOM and installers.')
st.title('ROOFRAY: Rooftop Solar Estimator')
st.caption('Generation, savings and payback as ranges, not one optimistic number.')
if USE_MOCK:
    st.error('Demo mode: these results use placeholder data, not real calculations.')

SHADE = {'None': 0.0, 'Light': 0.05, 'Moderate': 0.12, 'Heavy': 0.25}
MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
X_CASE = dict(city='Bengaluru', winter=1500, summer=3000, shade='Moderate')


def load_x():
    st.session_state.update(X_CASE)


for k, v in X_CASE.items():
    st.session_state.setdefault(k, v)

with st.sidebar:
    st.header('Inputs')
    st.button('Run X case', on_click=load_x)
    st.selectbox('City', ['Bengaluru', 'Mysuru'], key='city')
    st.number_input('Winter monthly bill (Rs)', min_value=0, max_value=100000,
                    step=100, key='winter')
    st.number_input('Summer monthly bill (Rs)', min_value=0, max_value=100000,
                    step=100, key='summer')
    st.selectbox('Shading (approximate flat loss)', list(SHADE), key='shade')
    st.caption('Photo-based shading analysis is a later phase.')


@st.cache_data(show_spinner='Running 500 scenarios per size...')
def run(city, winter, summer, shade):
    mid = (winter + summer) / 2
    bills = [winter, winter, summer, summer, summer, summer,
             mid, mid, mid, mid, winter, winter]
    return simulate({'city': city, 'monthly_bills': bills,
                     'shading_loss_monthly': [SHADE[shade]] * 12, 'sizes_kw': [2, 3, 5]})


res = run(st.session_state.city, st.session_state.winter,
          st.session_state.summer, st.session_state.shade)


def years(v):
    return '>25' if v > 25 else '{:.1f}'.format(v)


rows = []
for r in res['sizes']:
    s, p = r['savings'], r['payback']
    rows.append({
        'System': '{} kW'.format(r['kw']),
        'Annual generation (kWh)': '{:,.0f}'.format(r['annual_kwh']),
        'Cost after subsidy (Rs)': '{:,.0f}'.format(r['net_cost']),
        'Savings per year (Rs)': '{:,.0f} to {:,.0f}'.format(s['p10'], s['p90']),
        'Payback (years)': '{} to {} (typical {})'.format(
            years(p['p10']), years(p['p90']), years(p['p50'])),
        'Chance of payback within 6 years': '{:.0f}%'.format(100 * r['prob_payback_6']),
    })
st.subheader('Results for 2, 3 and 5 kW')
st.dataframe(pd.DataFrame(rows), hide_index=True)

size = st.radio('Show details for', [r['kw'] for r in res['sizes']], index=1,
                horizontal=True, format_func=lambda k: '{} kW'.format(k))
r = next(x for x in res['sizes'] if x['kw'] == size)

c1, c2 = st.columns(2)
with c1:
    fig = px.histogram(x=[min(v, 26) for v in r['payback_samples']], nbins=26,
                       labels={'x': 'Payback (years)'}, title='Payback across 500 scenarios')
    for k in ('p10', 'p50', 'p90'):
        fig.add_vline(x=min(r['payback'][k], 26), line_dash='dash')
    st.plotly_chart(fig)
with c2:
    fig2 = go.Figure()
    fig2.add_bar(x=MONTHS, y=res['consumption_kwh'], name='Consumption')
    fig2.add_bar(x=MONTHS, y=r['monthly_kwh'], name='Solar generation')
    fig2.update_layout(barmode='group', title='Monthly consumption vs generation (kWh)')
    st.plotly_chart(fig2)

st.subheader('Assumptions')
st.dataframe(pd.DataFrame(res['assumptions']), hide_index=True)
st.caption('">25" means no payback within 25 years under these assumptions.')
