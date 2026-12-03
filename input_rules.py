"""Shared UI input mapping for the Streamlit and React estimators."""

SHADE_LOSS = {
    "None": 0.0,
    "Light": 0.05,
    "Moderate": 0.12,
    "Heavy": 0.25,
}

SUPPORTED_CITIES = ("Bengaluru", "Mysuru")


def build_simulation_input(city, winter_bill, summer_bill, shade):
    midpoint = (winter_bill + summer_bill) / 2
    monthly_bills = [
        winter_bill, winter_bill, summer_bill, summer_bill,
        summer_bill, summer_bill, midpoint, midpoint, midpoint, midpoint,
        winter_bill, winter_bill,
    ]
    return {
        "city": city,
        "monthly_bills": monthly_bills,
        "shading_loss_monthly": [SHADE_LOSS[shade]] * 12,
        "sizes_kw": [2, 3, 5],
    }
