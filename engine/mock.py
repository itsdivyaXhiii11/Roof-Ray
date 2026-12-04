"""Phase 2 | Owner: Person B
Stand-in for Person A's functions. Placeholder numbers only.
"""
BASE = [120, 125, 140, 140, 135, 105, 100, 105, 115, 120, 110, 110]  # kWh per kW


def load_config():
    t = {'slabs': [[None, 6.5]], 'fixed_charge': 0, 'tax_pct': 0, 'status': 'MOCK'}
    return {
        'tariffs': {'Bengaluru': t, 'Mysuru': t},
        'subsidy': {'first_2kw_per_kw': 30000, 'extra_per_kw': 18000, 'cap': 78000},
        'costs': {'per_kw': {'low': 55000, 'typical': 65000, 'high': 80000}},
        'defaults': {'tilt': 12, 'azimuth': 180, 'soiling': 0.03, 'wiring': 0.03,
                     'inverter_eff': 0.96, 'degradation': 0.006, 'tariff_growth': 0.03,
                     'om_pct_of_cost': 0.005, 'inverter_replacement_year': 12,
                     'inverter_replacement_pct': 0.10},
    }


class generation:
    @staticmethod
    def monthly_kwh(kw, city='Bengaluru', shading_loss_monthly=None):
        loss = shading_loss_monthly or [0.0] * 12
        return [kw * b * (1 - l) for b, l in zip(BASE, loss)]


class tariff:
    @staticmethod
    def bill_amount(kwh, t):
        return kwh * 6.5

    @staticmethod
    def kwh_from_bill(amount, t):
        return amount / 6.5

    @staticmethod
    def monthly_savings(consumption, generation, t):
        credit, before, after = 0.0, [], []
        for c, g in zip(consumption, generation):
            bal = g - c + credit
            net, credit = (0.0, bal) if bal >= 0 else (-bal, 0.0)
            before.append(c * 6.5)
            after.append(net * 6.5)
        sv = [b - a for b, a in zip(before, after)]
        return {'bill_before': before, 'bill_after': after,
                'savings': sv, 'annual_savings': sum(sv)}

    @staticmethod
    def subsidy(kw, s):
        total = (s['first_2kw_per_kw'] * min(kw, 2)
                 + s['extra_per_kw'] * min(max(kw - 2, 0), 1))
        return min(total, s['cap'])
