
import { useEffect, useState } from "react";

import type { Customer } from "../api/customers";
import type { Order } from "../api/orders";

import { getOrders } from "../api/orders";
import OrderForm from "./OrderForm";
import OrderStatusControl from "./OrderStatusControl";
import JobItem from "./JobItem";
import type { Job } from "../api/orders";
import AddJobForm from "./AddJobForm";
import { deleteOrder } from "../api/orders";
import PaymentManager from "./PaymentManager";

type OrderManagerProps = {
  customers: Customer[];
  token: string;
};

function OrderManager({
  customers,
  token,
}: OrderManagerProps) {
  const [selectedCustomerId, setSelectedCustomerId] =
    useState<number | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [financialRefresh, setFinancialRefresh] =
    useState<Record<number, number>>({});
  
  const [deletingOrderId, setDeletingOrderId] =
    useState<number | null>(null);
  
  const [expandedOrderId, setExpandedOrderId] =
  useState<number | null>(null);

  const [activeTab, setActiveTab] =
  useState<"jobs" | "payments" | "details">("jobs");

  const [deleteError, setDeleteError] = useState("");

  async function handleDeleteOrder(order: Order) {
    if (deletingOrderId !== null) return;

    const confirmed = window.confirm(
        `Delete Order #${order.id} and all its jobs?`
    );

    if (!confirmed) return;

    setDeleteError("");
    setDeletingOrderId(order.id);

    try {
        await deleteOrder(
        order.customer_id,
        order.id,
        token
        );

        setOrders((previous) =>
        previous.filter(
            (existingOrder) => existingOrder.id !== order.id
        )
        );
    } catch (err) {
        setDeleteError(
        err instanceof Error
            ? err.message
            : "Failed to delete order."
        );
    } finally {
        setDeletingOrderId(null);
    }
    }


  useEffect(() => {
    if (selectedCustomerId === null) {
      setOrders([]);
      return;
    }

    let cancelled = false;

    async function loadOrders(customerId: number) {
      setLoading(true);
      setError("");
      setOrders([]);

      try {
        const data = await getOrders(customerId, token);

        if (!cancelled) {
          setOrders(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load orders."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders(selectedCustomerId);

    return () => {
      cancelled = true;
    };
  }, [selectedCustomerId, token]);

  const selectedCustomer = customers.find(
    (customer) => customer.id === selectedCustomerId
  );

  function toggleOrder(orderId: number) {
  setExpandedOrderId((previous) =>
    previous === orderId ? null : orderId
  );

  setActiveTab("jobs");
}

  function handleOrderCreated(newOrder: Order) {
    setOrders((previous) => [newOrder, ...previous]);
  }

  function handleOrderUpdated(updatedOrder: Order) {
    setOrders((previous) =>
        previous.map((order) =>
        order.id === updatedOrder.id
            ? updatedOrder
            : order
        )
    );
  }

  
  function handleJobUpdated(
    orderId: number,
    updatedJob: Job
        ) {
    setOrders((previous) =>
        previous.map((order) =>
        order.id === orderId
            ? {
                ...order,
                jobs: order.jobs.map((job) =>
                job.id === updatedJob.id
                    ? updatedJob
                    : job
                ),
            }
            : order
        )
        );

        function refreshOrderFinancials(orderId: number) {
        setFinancialRefresh((previous) => ({
            ...previous,
            [orderId]: (previous[orderId] ?? 0) + 1,
        }));
        }

        refreshOrderFinancials(orderId);
    }

  function handleJobDeleted(
    orderId: number,
    jobId: number
    ) {
    setOrders((previous) =>
        previous.map((order) =>
        order.id === orderId
            ? {
                ...order,
                jobs: order.jobs.filter(
                (job) => job.id !== jobId
                ),
            }
            : order
        )
    );

    function refreshOrderFinancials(orderId: number) {
        setFinancialRefresh((previous) => ({
            ...previous,
            [orderId]: (previous[orderId] ?? 0) + 1,
        }));
        }

    refreshOrderFinancials(orderId);
    }

  function handleJobAdded(
    orderId: number,
    newJob: Job
    ) {
    setOrders((previous) =>
        previous.map((order) =>
        order.id === orderId
            ? {
                ...order,
                jobs: [...order.jobs, newJob],
            }
            : order
        )
    );

    function refreshOrderFinancials(orderId: number) {
        setFinancialRefresh((previous) => ({
            ...previous,
            [orderId]: (previous[orderId] ?? 0) + 1,
        }));
        }

    refreshOrderFinancials(orderId);
    }



  return (
    <section className="order-manager">
      <h2>Orders Management</h2>

      <label htmlFor="order-customer">
        Select Customer
      </label>

      <select
        id="order-customer"
        value={selectedCustomerId ?? ""}
        onChange={(event) => {
          const value = event.target.value;

          setSelectedCustomerId(
            value === "" ? null : Number(value)
          );

          setOrders([]);
          setError("");
        }}
      >
        <option value="">Choose a customer</option>

        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.first_name} {customer.last_name}
          </option>
        ))}
      </select>

      {selectedCustomer && (
        <>
          <h3>
            Orders for {selectedCustomer.first_name}{" "}
            {selectedCustomer.last_name}
          </h3>

          <OrderForm
            key={selectedCustomer.id}
            customerId={selectedCustomer.id}
            token={token}
            onCreated={handleOrderCreated}
          />

          <h3>Order History</h3>

          {loading && <p>Loading orders...</p>}

          {error && <p role="alert">{error}</p>}

          {!loading && !error && orders.length === 0 && (
            <p>No orders recorded yet.</p>
          )}

          
      {orders.map((order) => {
        const isExpanded = expandedOrderId === order.id;

        const orderTotal = order.jobs.reduce(
          (total, job) => total + Number(job.price),
          0
        );

        return (
          <div className="order-card" key={order.id}>
            <button
              type="button"
              className="order-card-header"
              aria-expanded={isExpanded}
              onClick={() => toggleOrder(order.id)}
            >
              <span>
                <strong>Order #{order.id}</strong>
                <small>
                  Due: {order.due_date} ·{" "}
                  {order.jobs.length} jobs
                </small>
              </span>

              <span>
                ${orderTotal.toFixed(2)}
                {" "}
                {isExpanded ? "▲" : "▼"}
              </span>
            </button>

            {isExpanded && (
              <div className="order-card-content">
                <nav className="order-tabs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("jobs")}
                    aria-pressed={activeTab === "jobs"}
                  >
                    Jobs
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("payments")}
                    aria-pressed={activeTab === "payments"}
                  >
                    Payments
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("details")}
                    aria-pressed={activeTab === "details"}
                  >
                    Details
                  </button>
                </nav>

                {activeTab === "jobs" && (
                  <div>
                    <h5>Jobs</h5>

                    {order.jobs.map((job) => (
                      <JobItem
                        key={job.id}
                        job={job}
                        orderId={order.id}
                        token={token}
                        onUpdated={(updatedJob) =>
                          handleJobUpdated(order.id, updatedJob)
                        }
                        onDeleted={(jobId) =>
                          handleJobDeleted(order.id, jobId)
                        }
                      />
                    ))}

                    <AddJobForm
                      orderId={order.id}
                      token={token}
                      onAdded={(newJob) =>
                        handleJobAdded(order.id, newJob)
                      }
                    />
                  </div>
                )}

                {activeTab === "payments" && (
                  <PaymentManager
                    customerId={order.customer_id}
                    orderId={order.id}
                    token={token}
                    refreshKey={
                      financialRefresh[order.id] ?? 0
                    }
                  />
                )}

                {activeTab === "details" && (
                  <div>
                    <OrderStatusControl
                      order={order}
                      customerId={order.customer_id}
                      token={token}
                      onUpdated={handleOrderUpdated}
                    />

                    <p>
                      <strong>Order date:</strong>{" "}
                      {order.order_date}
                    </p>

                    <p>
                      <strong>Due date:</strong>{" "}
                      {order.due_date}
                    </p>

                    {order.notes && (
                      <p>
                        <strong>Notes:</strong>{" "}
                        {order.notes}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={deletingOrderId !== null}
                      onClick={() => handleDeleteOrder(order)}
                    >
                      {deletingOrderId === order.id
                        ? "Deleting..."
                        : "Delete Order"}
                    </button>

                    {deleteError && (
                      <p role="alert">{deleteError}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

        </>
      )}
    </section>
  );
}

export default OrderManager;
