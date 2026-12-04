
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  createPayment,
  getPayments,
} from "../api/payments";

import type {
  Payment,
  PaymentMethod,
} from "../api/payments";

import {
  getOrderFinancialSummary,
} from "../api/orders";

import type {
  OrderFinancialSummary,
} from "../api/orders";

type PaymentManagerProps = {
  customerId: number;
  orderId: number;
  token: string;
  refreshKey?: number;
  onPaymentCreated: () => void;
};

function PaymentManager({
  customerId,
  orderId,
  token,
  refreshKey = 0,
  onPaymentCreated,
}: PaymentManagerProps) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] =
    useState<OrderFinancialSummary | null>(null);

  const [amount, setAmount] = useState("");
  const [method, setMethod] =
    useState<PaymentMethod>("CASH");
  const [paymentDate, setPaymentDate] = useState(
    () => new Date().toLocaleDateString("en-CA")
  );
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadPayments() {
      setLoading(true);
      setError("");
      setPayments([]);
      setSummary(null);

      try {
        const [paymentData, summaryData] =
          await Promise.all([
            getPayments(orderId, token),
            getOrderFinancialSummary(
              customerId,
              orderId,
              token
            ),
          ]);

        if (cancelled) return;

        setPayments(paymentData);
        setSummary(summaryData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load payments."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPayments();

    return () => {
      cancelled = true;
    };
  }, [customerId, orderId, token, refreshKey]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (saving || loading || !summary) return;

    setFormError("");
    setSuccess("");

    const value = amount.trim();

    if (
      !/^\d+(\.\d{1,2})?$/.test(value) ||
      Number(value) <= 0 ||
      Number(value) > 99999999.99
    ) {
      setFormError("Enter a valid positive amount.");
      return;
    }

    // Client-side check for immediate feedback.
    // The backend enforces the actual financial rule.
    if (Number(value) > Number(summary.balance)) {
      setFormError(
        `Payment exceeds the remaining balance of $${summary.balance}.`
      );
      return;
    }

    if (!paymentDate) {
      setFormError("Select a payment date.");
      return;
    }

    setSaving(true);

    try {
      const newPayment = await createPayment(
        orderId,
        {
          amount: value,
          payment_method: method,
          payment_date: paymentDate,
          notes: notes.trim() || null,
        },
        token
      );
      onPaymentCreated();

      // Refresh financial data from the backend.
      const [updatedPayments, updatedSummary] =
        await Promise.all([
          getPayments(orderId, token),
          getOrderFinancialSummary(
            customerId,
            orderId,
            token
          ),
        ]);

      setPayments(updatedPayments);
      setSummary(updatedSummary);

      setAmount("");
      setNotes("");
      setSuccess(
        `Payment #${newPayment.id} recorded successfully!`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Failed to record payment."
      );
    } finally {
      setSaving(false);
    }
  }

  function money(value: string) {
    return Number(value).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
  }

  if (loading) {
    return <p>Loading payment information...</p>;
  }

  if (error || !summary) {
    return (
      <p role="alert">
        {error || "Payment information unavailable."}
      </p>
    );
  }

  return (
    <section className="payment-manager">
      <h4>Payments — Order #{orderId}</h4>

      <div className="payment-summary">
        <p>
          <strong>Order Total:</strong>{" "}
          {money(summary.total_price)}
        </p>

        <p>
          <strong>Amount Paid:</strong>{" "}
          {money(summary.amount_paid)}
        </p>

        <p>
          <strong>Balance Due:</strong>{" "}
          {money(summary.balance)}
        </p>
      </div>

      <h5>Record Payment</h5>

      {Number(summary.balance) <= 0 ? (
        <p>This order is fully paid.</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <label>
            Amount ($)
            <input
              type="number"
              min="0.01"
              step="0.01"
              max={summary.balance}
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              required
            />
          </label>

          <label>
            Payment Method
            <select
              value={method}
              onChange={(event) =>
                setMethod(
                  event.target.value as PaymentMethod
                )
              }
            >
              <option value="CASH">Cash</option>
              <option value="ZELLE">Zelle</option>
            </select>
          </label>

          <label>
            Payment Date
            <input
              type="date"
              value={paymentDate}
              onChange={(event) =>
                setPaymentDate(event.target.value)
              }
              required
            />
          </label>

          <label>
            Notes (optional)
            <textarea
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="e.g. Deposit received"
            />
          </label>

          {formError && (
            <p role="alert">{formError}</p>
          )}

          {success && (
            <p role="status">{success}</p>
          )}

          <button type="submit" disabled={saving}>
            {saving ? "Recording..." : "Record Payment"}
          </button>
        </form>
      )}

      <h5>Payment History</h5>

      {payments.length === 0 ? (
        <p>No payments recorded yet.</p>
      ) : (
        <ul>
          {payments.map((payment) => (
            <li key={payment.id}>
              <strong>{money(payment.amount)}</strong>
              {" — "}
              {payment.payment_method}
              {" — "}
              {payment.payment_date}

              {payment.notes && (
                <p>{payment.notes}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default PaymentManager;
