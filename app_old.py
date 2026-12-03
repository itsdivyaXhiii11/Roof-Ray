"""Phase 9 | Owner: Person B
Streamlit app. Run from the project root: streamlit run app.py
"""
import json
import os

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from engine.pipeline import USE_MOCK, load_config, simulate, tariff
from engine.shading import horizon_from_obstacles, shading_heatmap, shading_loss_monthly
from modules.auditor import CHECKLIST, OUTSIDE, WITHIN, audit

st.set_page_config(page_title='ROOFRAY', page_icon='☀️', layout='wide')

st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600&display=swap');
html, body, [data-testid="stMarkdownContainer"] {font-family: Poppins, sans-serif;}
h1, h2, h3 {font-family: 'Playfair Display', Georgia, serif !important; color: #012D1D;}
.hero {background: linear-gradient(120deg, #012D1D, #1B4332 65%, #376847); color: #fff;
       border-radius: 14px; padding: 28px 32px; margin-bottom: 18px;}
.hero h1 {color: #fff !important; margin: 0; padding: 0; font-size: 2.6rem;}
.hero p {margin: 8px 0 0; color: #DDEEE2;}
.verdict {background: #FFEEDE; border-left: 6px solid #D48C1C; border-radius: 8px;
          padding: 18px 22px; margin: 4px 0 18px; color: #2A1700; font-size: 1.05rem;}
.verdict b {font-size: 1.35rem;}
[data-testid="stMetric"] {background: #fff; border: 1px solid #C7DEEE; border-radius: 10px;
                          padding: 14px 16px;}
</style>
<div class="hero"><h1>☀️ ROOFRAY</h1>
<p>An independent rooftop solar check: what you could generate, save and wait for payback,
shown as ranges with every assumption in the open.</p></div>
""", unsafe_allow_html=True)

if USE_MOCK:
    st.error('Demo mode: these results use placeholder data, not real calculations.')

SHADE = {'None': 0.0, 'Light': 0.05, 'Moderate': 0.12, 'Heavy': 0.25}
MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
SIZES = [2, 3, 5]
M2_PER_KW = 10  # assumed roof area needed per kW
COLORS = {2: '#2C6B9E', 3: '#376847', 5: '#D48C1C'}
X_CASE = dict(city='Bengaluru', winter=1500, summer=3000, shade='Moderate', roof=90, method='Obstacles')


def load_x():
    st.session_state.update(X_CASE)


for k, v in X_CASE.items():
    st.session_state.setdefault(k, v)

with st.sidebar:
    st.header('Your home')
    st.button('Run X case', on_click=load_x, type='primary')
    st.selectbox('City', ['Bengaluru', 'Mysuru'], key='city')
    st.number_input('Winter monthly bill (₹)', min_value=0, max_value=100000,
                    step=100, key='winter')
    st.number_input('Summer monthly bill (₹)', min_value=0, max_value=100000,
                    step=100, key='summer')
    st.number_input('Shade-free roof area (m²)', min_value=0, max_value=1000,
                    step=5, key='roof')
    st.radio('Shading method', ['Obstacles', 'Quick estimate'], key='method')
    if st.session_state.method == 'Quick estimate':
        st.select_slider('Shading (approximate)', list(SHADE), key='shade')
    else:
        st.caption('Describe obstacles in the table on the main screen.')
    st.caption('Photo-based shading analysis is a later phase.')


@st.cache_data(show_spinner='Running 500 scenarios per size...')
def run(city, winter, summer, loss, sizes=tuple(SIZES)):
    mid = (winter + summer) / 2
    bills = [winter, winter, summer, summer, summer, summer,
             mid, mid, mid, mid, winter, winter]
    return simulate({'city': city, 'monthly_bills': bills,
                     'shading_loss_monthly': list(loss), 'sizes_kw': list(sizes)})


cfg = load_config()
D = cfg['defaults']
horizon = None
if st.session_state.method == 'Obstacles':
    with st.expander('Obstacles around your panels (illustrative X case, edit to match)', expanded=True):
        st.caption('Height is above the panels. Direction: 0 = north, 90 = east, 180 = south, '
                   '270 = west. Width is the angle the obstacle covers.')
        table = st.data_editor(pd.DataFrame([
            {'obstacle': 'Water tank', 'height_m': 1.5, 'distance_m': 3.0, 'azimuth_deg': 135, 'width_deg': 40},
            {'obstacle': 'Neighbouring building', 'height_m': 4.0, 'distance_m': 8.0, 'azimuth_deg': 240, 'width_deg': 60},
        ]), num_rows='dynamic', hide_index=True, key='obstacles')
    try:
        horizon = horizon_from_obstacles(table.dropna(
            subset=['height_m', 'distance_m', 'azimuth_deg', 'width_deg']).to_dict('records'))
    except ValueError as e:
        st.error(str(e))
        st.stop()
    loss = tuple(shading_loss_monthly(horizon, st.session_state.city))
else:
    loss = (SHADE[st.session_state.shade],) * 12
res = run(st.session_state.city, st.session_state.winter, st.session_state.summer, loss)
t = cfg['tariffs'][st.session_state.city]


def cash_flow(r, years=25):
    """Cumulative rupees by year, typical case (same rules as engine/finance.py)."""
    cum = [-r['net_cost']]
    for y in range(1, years + 1):
        saving = r['savings']['p50'] * ((1 - D['degradation']) * (1 + D['tariff_growth'])) ** (y - 1)
        cost = D['om_pct_of_cost'] * r['gross_cost']
        if y == D['inverter_replacement_year']:
            cost += D['inverter_replacement_pct'] * r['gross_cost']
        cum.append(cum[-1] + saving - cost)
    return cum


def rupees(v):
    return ('-' if v < 0 else '') + '₹{:,.0f}'.format(abs(v))


def years(v):
    return '>25' if v > 25 else '{:.1f}'.format(v)


def style(fig, title):
    fig.update_layout(title=title, template='plotly_white', paper_bgcolor='rgba(0,0,0,0)',
                      plot_bgcolor='rgba(0,0,0,0)', legend=dict(orientation='h', y=-0.2),
                      margin=dict(l=10, r=10, t=50, b=10), height=400)
    return fig


flows = {r['kw']: cash_flow(r) for r in res['sizes']}
fits = [r for r in res['sizes'] if r['kw'] * M2_PER_KW <= st.session_state.roof]
good = [r for r in fits if flows[r['kw']][-1] > 0]
best = max(good, key=lambda r: flows[r['kw']][-1]) if good else None

if best:
    st.markdown(
        '<div class="verdict"><b>Size worth considering: around {} kW</b><br>'
        'Typical payback about {} years (range {} to {}). Estimated net gain over 25 years: '
        '{}. Chosen as the largest typical 25-year gain among sizes that fit your roof.</div>'.format(
            best['kw'], years(best['payback']['p50']), years(best['payback']['p10']),
            years(best['payback']['p90']), rupees(flows[best['kw']][-1])),
        unsafe_allow_html=True)
elif not fits:
    st.warning('None of the compared sizes fits the roof area entered.')
else:
    st.warning('None of the sizes that fit shows a gain within 25 years for these inputs.')

st.subheader('Compare system sizes')
for col, r in zip(st.columns(len(res['sizes'])), res['sizes']):
    kw = r['kw']
    with col, st.container(border=True):
        tag = ' ⭐' if best and kw == best['kw'] else ''
        st.markdown('### {} kW{}'.format(kw, tag))
        st.metric('Savings per year (typical)', rupees(r['savings']['p50']))
        st.metric('Payback in years (typical)', years(r['payback']['p50']))
        st.metric('Net gain over 25 years', rupees(flows[kw][-1]))
        st.write('Cost after subsidy: **{}**'.format(rupees(r['net_cost'])))
        st.write('Generation: **{:,.0f} kWh a year**'.format(r['annual_kwh']))
        prob5 = sum(v <= 5 for v in r['payback_samples']) / len(r['payback_samples'])
        st.progress(prob5, text='{:.0f}% of scenarios pay back within 5 years'.format(100 * prob5))
        if kw * M2_PER_KW > st.session_state.roof:
            st.error('Needs about {} m² of roof.'.format(kw * M2_PER_KW))

size = st.radio('Explore a size', SIZES, index=SIZES.index(best['kw']) if best else 0,
                horizontal=True, format_func=lambda k: '{} kW'.format(k))
r = next(x for x in res['sizes'] if x['kw'] == size)
bill = tariff.monthly_savings(res['consumption_kwh'], r['monthly_kwh'], t)

tab1, tab5, tab2, tab3, tab4 = st.tabs(
    ['Your bill', 'Shading', '25-year money', 'Uncertainty', 'Assumptions'])

with tab1:
    a, b, c = st.columns(3)
    a.metric('Yearly bill today', rupees(sum(bill['bill_before'])))
    b.metric('Yearly bill with solar', rupees(sum(bill['bill_after'])))
    c.metric('Difference', rupees(bill['annual_savings']))
    left, right = st.columns(2)
    fig = go.Figure()
    fig.add_bar(x=MONTHS, y=bill['bill_before'], name='Today', marker_color='#C1C8C2')
    fig.add_bar(x=MONTHS, y=bill['bill_after'], name='With solar', marker_color='#1B4332')
    left.plotly_chart(style(fig, 'Monthly bill (₹)'))
    fig = go.Figure()
    fig.add_bar(x=MONTHS, y=res['consumption_kwh'], name='You use', marker_color='#2C6B9E')
    fig.add_scatter(x=MONTHS, y=r['monthly_kwh'], name='Solar makes',
                    line=dict(color='#D48C1C', width=4))
    right.plotly_chart(style(fig, 'Energy used and generated (kWh)'))
    st.caption('Bills here use the central generation estimate, so they can differ slightly '
               'from the typical savings above.')

with tab5:
    st.write('Estimated irradiance lost to shading: **{:.1f}%** on average across months '
             '(worst month {:.1f}%).'.format(100 * sum(loss) / 12, 100 * max(loss)))
    left, right = st.columns(2)
    fig = go.Figure(go.Bar(x=MONTHS, y=[100 * v for v in loss], marker_color='#D48C1C'))
    left.plotly_chart(style(fig, 'Shading loss by month (%)'))
    if horizon is not None:
        heat = shading_heatmap(horizon, st.session_state.city)
        fig = go.Figure(go.Heatmap(x=MONTHS, y=list(heat.index), z=(100 * heat).values,
                                   colorscale='YlOrBr', colorbar=dict(title='%')))
        fig.update_yaxes(title='Hour of day', autorange='reversed')
        right.plotly_chart(style(fig, 'When shade hits (% lost)'))
    else:
        right.info('Choose the Obstacles method to see the hour-by-month map.')

with tab2:
    fig = go.Figure()
    for kw, values in flows.items():
        fig.add_scatter(x=list(range(26)), y=values, name='{} kW'.format(kw),
                        line=dict(color=COLORS[kw], width=4 if kw == size else 2))
    fig.add_hline(y=0, line_dash='dash', line_color='#717973')
    st.plotly_chart(style(fig, 'Cumulative money position, typical case (₹ by year)'))
    st.caption('A line crossing zero is payback. The dip in year {} is the assumed inverter '
               'replacement.'.format(D['inverter_replacement_year']))

with tab3:
    fig = go.Figure()
    fig.add_histogram(x=[min(v, 26) for v in r['payback_samples']], marker_color=COLORS[size])
    fig.update_xaxes(title='Payback (years)')
    fig.update_yaxes(title='Scenarios out of 500')
    st.plotly_chart(style(fig, 'How payback varies for {} kW'.format(size)))
    st.write('Savings range: **{} to {}** a year. Payback range: **{} to {} years** '
             '(10th to 90th percentile).'.format(
                 rupees(r['savings']['p10']), rupees(r['savings']['p90']),
                 years(r['payback']['p10']), years(r['payback']['p90'])))

if horizon is not None:
    for row in res['assumptions']:
        if row['Assumption'] == 'Shading':
            row['Value'] = 'obstacle model, worst month {:.1f}%; partial-shade penalty {}'.format(
                100 * max(loss), D['partial_shade_penalty'])
            row['Status'] = 'approximate'
assumptions = pd.DataFrame(res['assumptions'] + [
    {'Assumption': 'Roof area', 'Value': str(M2_PER_KW) + ' m² per kW', 'Status': 'assumption'}])
with tab4:
    st.dataframe(assumptions, hide_index=True)

st.subheader('Check an installer quote')
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'x_case.json'),
          encoding='utf-8') as f:
    samples = json.load(f)['quotes']
i = st.selectbox('Start from', range(len(samples)), index=min(1, len(samples) - 1),
                 format_func=lambda n: '{} ({} kW, illustrative)'.format(
                     samples[n]['installer'], samples[n]['kw']))
q = samples[i]
c1, c2, c3, c4 = st.columns(4)
quote = {
    'kw': c1.number_input('Size (kW)', 1.0, 10.0, float(q['kw']), 0.5, key='qk%d' % i),
    'price': c2.number_input('Price before subsidy (₹)', 10000, 2000000, q['price'], 5000, key='qp%d' % i),
    'claimed_savings': c3.number_input('Claimed savings a year (₹)', 0, 500000, q['claimed_savings'], 1000, key='qs%d' % i),
    'claimed_payback': c4.number_input('Claimed payback (years)', 0.0, 30.0, float(q['claimed_payback']), 0.5, key='qy%d' % i),
}
quote['includes'] = st.multiselect('Stated in the quote', list(CHECKLIST), q['includes'],
                                   format_func=CHECKLIST.get, key='qi%d' % i)
m = run(st.session_state.city, st.session_state.winter, st.session_state.summer,
        loss, (quote['kw'],))['sizes'][0]
result = audit(quote, m['savings'], m['subsidy'], m['annual_kwh'], sum(res['consumption_kwh']),
               cfg, st.session_state.roof, M2_PER_KW)
show = {WITHIN: st.success, OUTSIDE: st.error}.get(result['verdict'], st.warning)
show('Verdict on the claims: **{}** (under these assumptions)'.format(result['verdict']))
st.dataframe(pd.DataFrame(result['checks'], columns=['Check', 'Finding', 'Result']), hide_index=True)
if result['questions']:
    st.markdown('**Questions to ask this installer**\n' + '\n'.join('- ' + x for x in result['questions']))

report = ['ROOFRAY estimate for ' + st.session_state.city,
          'Estimate only. Not financial advice. Not a quote.', '']
for x in res['sizes']:
    report.append('{} kW: cost after subsidy {}, savings {} to {} a year, payback {} to {} years'.format(
        x['kw'], rupees(x['net_cost']), rupees(x['savings']['p10']), rupees(x['savings']['p90']),
        years(x['payback']['p10']), years(x['payback']['p90'])))
report += ['', 'Quote check ({} kW at {}): {}'.format(
    quote['kw'], rupees(quote['price']), result['verdict'])] + ['- ' + x for x in result['questions']]
report += ['', 'Assumptions:'] + [
    '- {Assumption}: {Value} [{Status}]'.format(**row) for row in assumptions.to_dict('records')]
st.download_button('Download this estimate', '\n'.join(report), 'roofray_estimate.txt')
st.caption('Estimate only. Not financial advice and not a quote. Tariffs are from third-party '
           'summaries and costs are illustrative; verify with your DISCOM and installers.')
