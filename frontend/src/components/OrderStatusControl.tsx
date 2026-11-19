
import { useState } from "react";
import type { Order, OrderStatus } from "../api/orders";
import { updateOrderStatus } from "../api/orders";

type OrderStatusControlProps = {
  order: Order;
  customerId: number;
  token: string;
  onUpdated: (updatedOrder: Order) => void;
};

const statuses: OrderStatus[] = [
  "RECEIVED",
  "IN_PROGRESS",
  "READY",
  "COMPLETED",
  "CANCELLED",
];

function OrderStatusControl({
  order,
  customerId,
  token,
  onUpdated,
}: OrderStatusControlProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleStatusChange(
    newStatus: OrderStatus
  ) {
    if (newStatus === order.status || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const updatedOrder = await updateOrderStatus(
        customerId,
        order.id,
        newStatus,
        token
      );

      onUpdated(updatedOrder);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update order status."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="order-status-control">
      <label htmlFor={`order-status-${order.id}`}>
        <strong>Status:</strong>
      </label>

      <select
        id={`order-status-${order.id}`}
        value={order.status}
        disabled={loading}
        onChange={(event) =>
          handleStatusChange(
            event.target.value as OrderStatus
          )
        }
      >
        {statuses.map((status) => (
          <option key={status} value={status}>
            {status.replaceAll("_", " ")}
          </option>
        ))}
      </select>

      {loading && <span> Saving...</span>}

      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default OrderStatusControl;
