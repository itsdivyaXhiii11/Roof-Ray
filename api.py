"""Local HTTP adapter for the existing solar simulation pipeline."""

from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field

from engine.pipeline import simulate
from input_rules import build_simulation_input

app = FastAPI(title="Roofray estimator API")


class EstimateRequest(BaseModel):
    city: Literal["Bengaluru", "Mysuru"]
    winter_bill: float = Field(ge=0, le=100000)
    summer_bill: float = Field(ge=0, le=100000)
    shade: Literal["None", "Light", "Moderate", "Heavy"]


@app.post("/api/estimate")
def estimate(request: EstimateRequest):
    simulation_input = build_simulation_input(
        request.city,
        request.winter_bill,
        request.summer_bill,
        request.shade,
    )
    return simulate(simulation_input)
