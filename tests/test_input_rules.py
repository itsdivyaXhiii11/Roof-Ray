from input_rules import build_simulation_input


def test_streamlit_and_api_share_existing_seasonal_bill_and_shade_rules():
    result = build_simulation_input("Bengaluru", 1500, 3000, "Moderate")

    assert result["monthly_bills"] == [
        1500, 1500, 3000, 3000, 3000, 3000,
        2250, 2250, 2250, 2250, 1500, 1500,
    ]
    assert result["shading_loss_monthly"] == [0.12] * 12
    assert result["sizes_kw"] == [2, 3, 5]
