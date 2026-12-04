
const API_BASE_URL = "http://127.0.0.1:8000";

export type OrderStatusBreakdown = {
  received: number;
  in_progress: number;
  ready: number;
  completed: number;
  cancelled: number;
};

export type DashboardStats = {
  total_customers: number;
  active_orders: number;
  pending_jobs: number;
  completed_jobs: number;
  total_payments: string;
  outstanding_balance: string;
  order_status_breakdown: OrderStatusBreakdown;
};

export async function getDashboardStats(
  token: string,
  signal?: AbortSignal
): Promise<DashboardStats> {
  const response = await fetch(
    `${API_BASE_URL}/dashboard/stats`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    }
  );

  if (!response.ok) {
    if (
      response.status === 401 ||
      response.status === 403
    ) {
      throw new Error(
        "Session expired or access denied."
      );
    }

    throw new Error(
      `Unable to load dashboard (${response.status}).`
    );
  }

  return response.json();
}
