"""Phase 7 tests | Owner: Person A"""
from modules.auditor import CHECKLIST, OUTSIDE, WITHIN, audit
from settings import load_config

cfg = load_config()
SAVINGS = {'p10': 22000, 'p50': 23000, 'p90': 24000}


def run(**changes):
    quote = {'kw': 3, 'price': 3 * cfg['costs']['per_kw']['typical'],
             'claimed_savings': 23000, 'claimed_payback': 6, 'includes': list(CHECKLIST)}
    quote.update(changes)
    return audit(quote, SAVINGS, 78000, 4000, 4300, cfg)


def test_benchmark_quote_passes():
    r = run()
    assert r['verdict'] == WITHIN
    assert r['questions'] == []


def test_savings_claim_above_p90_is_flagged():
    r = run(claimed_savings=40000)
    assert r['verdict'] == OUTSIDE
    assert r['questions']


def test_unrealistic_payback_is_flagged():
    assert run(claimed_payback=2)['verdict'] == OUTSIDE


def test_missing_items_become_questions():
    assert len(run(includes=[])['questions']) == len(CHECKLIST)
