
import { useState } from "react";
import type { FormEvent } from "react";

import { createOrder } from "../api/orders";
import type {
  JobCreate,
  JobType,
  Order,
} from "../api/orders";

type OrderFormProps = {
  customerId: number;
  token: string;
  onCreated: (order: Order) => void;
};

type JobInput = JobCreate & {
  clientId: number;
};

function OrderForm({
  customerId,
  token,
  onCreated,
}: OrderFormProps) {
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");

  const [jobs, setJobs] = useState<JobInput[]>([
    {
      clientId: 0,
      job_type: "ALTERATION",
      garment_type: "",
      price: "",
      details: "",
    },
  ]);

  const [nextJobId, setNextJobId] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function addJob() {
    setJobs((previous) => [
      ...previous,
      {
        clientId: nextJobId,
        job_type: "ALTERATION",
        garment_type: "",
        price: "",
        details: "",
      },
    ]);

    setNextJobId((previous) => previous + 1);
  }

  function removeJob(clientId: number) {
    setJobs((previous) =>
      previous.filter((job) => job.clientId !== clientId)
    );
  }

  function updateJob(
    clientId: number,
    field: keyof JobCreate,
    value: string
  ) {
    setJobs((previous) =>
      previous.map((job) =>
        job.clientId === clientId
          ? { ...job, [field]: value }
          : job
      )
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    setSuccess("");

    if (!dueDate) {
      setError("Please choose a due date.");
      return;
    }

    const cleanedJobs: JobCreate[] = jobs.map((job) => ({
      job_type: job.job_type,
      garment_type: job.garment_type.trim(),
      price: job.price.trim(),
      details: job.details.trim(),
    }));

    const invalidJob = cleanedJobs.some(
      (job) =>
        !job.garment_type ||
        !job.details ||
        !job.price ||
        !/^\d+(\.\d{1,2})?$/.test(job.price)
    );

    if (invalidJob) {
      setError(
        "Every job needs a garment, details, and a valid nonnegative price with at most two decimal places."
      );
      return;
    }

    setLoading(true);

    try {
      const newOrder = await createOrder(
        customerId,
        {
          due_date: dueDate,
          notes: notes.trim() || null,
          jobs: cleanedJobs,
        },
        token
      );

      onCreated(newOrder);

      setDueDate("");
      setNotes("");
      setJobs([
        {
          clientId: 0,
          job_type: "ALTERATION",
          garment_type: "",
          price: "",
          details: "",
        },
      ]);
      setNextJobId(1);

      setSuccess("Order created successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create order."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="order-form">
      <h3>Create New Order</h3>

      <label>
        Due date
        <input
          type="date"
          required
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />
      </label>

      <label>
        Order notes (optional)
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Special instructions for this order"
        />
      </label>

      <h4>Jobs</h4>

      {jobs.map((job, index) => (
        <div className="order-job-row" key={job.clientId}>
          <h4>Job {index + 1}</h4>

          <label>
            Job type
            <select
              value={job.job_type}
              onChange={(event) =>
                updateJob(
                  job.clientId,
                  "job_type",
                  event.target.value as JobType
                )
              }
            >
              <option value="ALTERATION">Alteration</option>
              <option value="CUSTOM_SEWING">Custom Sewing</option>
            </select>
          </label>

          <label>
            Garment type
            <input
              type="text"
              placeholder="e.g. Trousers"
              required
              value={job.garment_type}
              onChange={(event) =>
                updateJob(
                  job.clientId,
                  "garment_type",
                  event.target.value
                )
              }
            />
          </label>

          <label>
            Price ($)
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={job.price}
              onChange={(event) =>
                updateJob(
                  job.clientId,
                  "price",
                  event.target.value
                )
              }
            />
          </label>

          <label>
            Job details
            <textarea
              placeholder="Describe the work required"
              required
              value={job.details}
              onChange={(event) =>
                updateJob(
                  job.clientId,
                  "details",
                  event.target.value
                )
              }
            />
          </label>

          <button
            type="button"
            disabled={jobs.length === 1 || loading}
            onClick={() => removeJob(job.clientId)}
          >
            Remove Job
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addJob}
        disabled={loading}
      >
        + Add Job
      </button>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <button type="submit" disabled={loading}>
        {loading ? "Saving Order..." : "Create Order"}
      </button>
    </form>
  );
}

export default OrderForm;
