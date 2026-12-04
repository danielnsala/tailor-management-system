
from decimal import Decimal

from pydantic import BaseModel


class OrderStatusBreakdown(BaseModel):
    received: int
    in_progress: int
    ready: int
    completed: int
    cancelled: int


class DashboardStatsResponse(BaseModel):
    total_customers: int
    active_orders: int
    pending_jobs: int
    completed_jobs: int

    total_payments: Decimal
    outstanding_balance: Decimal

    order_status_breakdown: OrderStatusBreakdown
