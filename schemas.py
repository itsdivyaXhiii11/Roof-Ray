"""Phase 2 | Owner: Person B
Shared input shapes.
"""
from typing import List

from pydantic import BaseModel


class UserInput(BaseModel):
    city: str = 'Bengaluru'
    monthly_bills: List[float]  # rupees, Jan to Dec
    shading_loss_monthly: List[float] = [0.0] * 12
    sizes_kw: List[float] = [2, 3, 5]
