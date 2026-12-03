"""Phase 2 tests | Owner: Person B"""
from engine.pipeline import simulate

INPUT = {'city': 'Bengaluru', 'monthly_bills': [2000] * 12,
         'shading_loss_monthly': [0.1] * 12, 'sizes_kw': [2, 3, 5]}


def test_three_sizes_with_ordered_ranges():
    r = simulate(INPUT)
    assert [s['kw'] for s in r['sizes']] == [2, 3, 5]
    for s in r['sizes']:
        for key in ('savings', 'payback'):
            assert s[key]['p10'] <= s[key]['p50'] <= s[key]['p90']


def test_results_repeat():
    assert simulate(INPUT) == simulate(INPUT)
