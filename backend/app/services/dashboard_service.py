
from decimal import Decimal

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.order import Order
from app.models.job import Job
from app.models.payment import Payment
from app.models.enums import OrderStatus

from app.schemas.dashboard import (
    DashboardStatsResponse,
    OrderStatusBreakdown,
)


class DashboardService:
    def __init__(self, db_session: Session):
        self.db_session = db_session

    def get_dashboard_stats(self) -> DashboardStatsResponse:

        # 1. Total customers
        total_customers = self.db_session.scalar(
            select(func.count(Customer.id))
        ) or 0

        # 2. Count orders by status
        status_rows = self.db_session.execute(
            select(
                Order.status,
                func.count(Order.id),
            ).group_by(Order.status)
        ).all()

        status_counts = dict(status_rows)

        received = status_counts.get(
            OrderStatus.RECEIVED, 0
        )

        in_progress = status_counts.get(
            OrderStatus.IN_PROGRESS, 0
        )

        ready = status_counts.get(
            OrderStatus.READY, 0
        )

        completed = status_counts.get(
            OrderStatus.COMPLETED, 0
        )

        cancelled = status_counts.get(
            OrderStatus.CANCELLED, 0
        )

        active_orders = received + in_progress + ready

        # 3. Pending jobs
        pending_jobs = self.db_session.scalar(
            select(func.count(Job.id))
            .join(Order, Job.order_id == Order.id)
            .where(
                Order.status.in_([
                    OrderStatus.RECEIVED,
                    OrderStatus.IN_PROGRESS,
                ])
            )
        ) or 0

        # 4. Completed jobs
        completed_jobs = self.db_session.scalar(
            select(func.count(Job.id))
            .join(Order, Job.order_id == Order.id)
            .where(
                Order.status == OrderStatus.COMPLETED
            )
        ) or 0

        # 5. Total recorded payments
        total_payments = self.db_session.scalar(
            select(
                func.coalesce(
                    func.sum(Payment.amount), 0
                )
            )
        )

        # 6. Calculate job totals per order
        job_totals = (
            select(
                Job.order_id,
                func.sum(Job.price).label("total"),
            )
            .group_by(Job.order_id)
            .subquery()
        )

        # 7. Calculate payment totals per order
        payment_totals = (
            select(
                Payment.order_id,
                func.sum(Payment.amount).label("total"),
            )
            .group_by(Payment.order_id)
            .subquery()
        )

        # 8. Calculate outstanding balances
        outstanding_balance = self.db_session.scalar(
            select(
                func.coalesce(
                    func.sum(
                        func.greatest(
                            func.coalesce(
                                job_totals.c.total, 0
                            )
                            - func.coalesce(
                                payment_totals.c.total, 0
                            ),
                            0,
                        )
                    ),
                    0,
                )
            )
            .select_from(Order)
            .outerjoin(
                job_totals,
                Order.id == job_totals.c.order_id,
            )
            .outerjoin(
                payment_totals,
                Order.id == payment_totals.c.order_id,
            )
            .where(
                Order.status != OrderStatus.CANCELLED
            )
        )

        return DashboardStatsResponse(
            total_customers=total_customers,
            active_orders=active_orders,
            pending_jobs=pending_jobs,
            completed_jobs=completed_jobs,
            total_payments=Decimal(total_payments),
            outstanding_balance=Decimal(
                outstanding_balance
            ),
            order_status_breakdown=OrderStatusBreakdown(
                received=received,
                in_progress=in_progress,
                ready=ready,
                completed=completed,
                cancelled=cancelled,
            ),
        )
