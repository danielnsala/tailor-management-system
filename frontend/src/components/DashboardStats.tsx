
import { useEffect, useState } from "react";

import { getDashboardStats } from "../api/dashboard";
import type { DashboardStats as DashboardData } from "../api/dashboard";

type DashboardStatsProps = {
  token: string;
  refreshKey: number;
};

const currencyFormatter = new Intl.NumberFormat(
  "en-US",
  {
    style: "currency",
    currency: "USD",
  }
);

function DashboardStats({
  token,
  refreshKey,
}: DashboardStatsProps) {
  const [stats, setStats] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [manualRefresh, setManualRefresh] =
    useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStats() {
      setLoading(true);
      setError("");

      try {
        const data = await getDashboardStats(
          token,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setStats(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadStats();

    return () => controller.abort();
  }, [token, refreshKey, manualRefresh]);

  const cards = stats
    ? [
        {
          title: "Total Customers",
          value: stats.total_customers,
        },
        {
          title: "Active Orders",
          value: stats.active_orders,
        },
        {
          title: "Pending Jobs",
          value: stats.pending_jobs,
        },
        {
          title: "Completed Jobs",
          value: stats.completed_jobs,
        },
        {
          title: "Total Payments",
          value: currencyFormatter.format(
            Number(stats.total_payments)
          ),
        },
        {
          title: "Outstanding Balance",
          value: currencyFormatter.format(
            Number(stats.outstanding_balance)
          ),
        },
      ]
    : [];

  const statusRows = stats
    ? [
        {
          label: "Received",
          count: stats.order_status_breakdown.received,
          color: "#64748b",
        },
        {
          label: "In Progress",
          count: stats.order_status_breakdown.in_progress,
          color: "#3b82f6",
        },
        {
          label: "Ready",
          count: stats.order_status_breakdown.ready,
          color: "#d97706",
        },
        {
          label: "Completed",
          count: stats.order_status_breakdown.completed,
          color: "#16a34a",
        },
        {
          label: "Cancelled",
          count: stats.order_status_breakdown.cancelled,
          color: "#dc2626",
        },
      ]
    : [];

  const totalOrders = statusRows.reduce(
    (total, row) => total + row.count,
    0
  );

  return (
    <section className="dashboard-overview">
      <div className="dashboard-overview-header">
        <h2>Business Overview</h2>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setManualRefresh((previous) => previous + 1)
          }
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading && !stats && (
        <p>Loading dashboard statistics...</p>
      )}

      {error && <p role="alert">{error}</p>}

      {error && stats && (
        <p>Showing last successfully loaded statistics.</p>
      )}

      {stats && (
        <>
          <div className="stats-grid">
            {cards.map((card) => (
              <article
                key={card.title}
                className="dashboard-stat-card"
              >
                <h3>{card.title}</h3>
                <p>{card.value}</p>
              </article>
            ))}
          </div>

          <div className="order-status-breakdown">
            <h3>Order Status Breakdown</h3>

            <p>Total Orders: {totalOrders}</p>

            {statusRows.map((row) => (
              <div
                key={row.label}
                className="order-status-row"
              >
                <span>{row.label}</span>

                <div className="order-status-track">
                  <div
                    className="order-status-fill"
                    style={{
                      width: `${
                        totalOrders > 0
                          ? (row.count / totalOrders) * 100
                          : 0
                      }%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>

                <strong>{row.count}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default DashboardStats;
