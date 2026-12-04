# Shared function contract
Lists of 12 are Jan to Dec. Units: kW, kWh, rupees. Shading loss is a fraction (0.12 = 12%).
`t` is one city's block of tariffs.yaml.

| Function | File | Returns |
|---|---|---|
| load_config() | settings.py | dict: tariffs, subsidy, costs, defaults |
| monthly_kwh(kw, city, shading_loss_monthly=None) | engine/generation.py | 12 floats |
| bill_amount(kwh, t) | engine/tariff.py | rupees |
| kwh_from_bill(amount, t) | engine/tariff.py | kWh |
| monthly_savings(consumption, generation, t) | engine/tariff.py | dict |
| subsidy(kw, s) | engine/tariff.py | rupees |
| simulate(inp) | engine/pipeline.py | results dict |
