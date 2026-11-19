
import { useState } from "react";
import type { FormEvent } from "react";

import type { Job, JobType } from "../api/orders";
import { updateJob, deleteJob } from "../api/jobs";

type JobItemProps = {
  job: Job;
  orderId: number;
  token: string;
  onUpdated: (job: Job) => void;
  onDeleted: (jobId: number) => void;
};

function JobItem({
  job,
  orderId,
  token,
  onUpdated,
  onDeleted,
}: JobItemProps) {
  const [editing, setEditing] = useState(false);
  const [jobType, setJobType] = useState<JobType>(
    job.job_type
  );
  const [garmentType, setGarmentType] = useState(
    job.garment_type
  );
  const [price, setPrice] = useState(job.price);
  const [details, setDetails] = useState(job.details);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function resetForm() {
    setJobType(job.job_type);
    setGarmentType(job.garment_type);
    setPrice(job.price);
    setDetails(job.details);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");

    if (
      !garmentType.trim() ||
      !details.trim() ||
      !/^\d+(\.\d{1,2})?$/.test(price.trim())
    ) {
      setError("Please enter valid job details and price.");
      return;
    }

    setLoading(true);

    try {
      const updatedJob = await updateJob(
        orderId,
        job.id,
        {
          job_type: jobType,
          garment_type: garmentType.trim(),
          price: price.trim(),
          details: details.trim(),
        },
        token
      );

      onUpdated(updatedJob);
      setEditing(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update job."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (loading) return;

    const confirmed = window.confirm(
      `Delete the ${job.garment_type} job?`
    );

    if (!confirmed) return;

    setError("");
    setLoading(true);

    try {
      await deleteJob(orderId, job.id, token);
      onDeleted(job.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete job."
      );
    } finally {
      setLoading(false);
    }
  }

  if (editing) {
    return (
      <form className="order-job" onSubmit={handleSave}>
        <h5>Edit Job #{job.id}</h5>

        <label>
          Job Type
          <select
            value={jobType}
            onChange={(event) =>
              setJobType(event.target.value as JobType)
            }
          >
            <option value="ALTERATION">Alteration</option>
            <option value="CUSTOM_SEWING">
              Custom Sewing
            </option>
          </select>
        </label>

        <label>
          Garment Type
          <input
            value={garmentType}
            required
            onChange={(event) =>
              setGarmentType(event.target.value)
            }
          />
        </label>

        <label>
          Price ($)
          <input
            type="number"
            min="0"
            step="0.01"
            value={price}
            required
            onChange={(event) => setPrice(event.target.value)}
          />
        </label>

        <label>
          Details
          <textarea
            value={details}
            required
            onChange={(event) => setDetails(event.target.value)}
          />
        </label>

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save Changes"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            resetForm();
            setError("");
            setEditing(false);
          }}
        >
          Cancel
        </button>
      </form>
    );
  }

  return (
    <div className="order-job">
      <p>
        <strong>
          {job.job_type === "ALTERATION"
            ? "Alteration"
            : "Custom Sewing"}
        </strong>
        {" — "}
        {job.garment_type}
      </p>

      <p>Price: ${job.price}</p>
      <p>Details: {job.details}</p>

      {error && <p role="alert">{error}</p>}

      <button
        type="button"
        disabled={loading}
        onClick={() => {
          resetForm();
          setError("");
          setEditing(true);
        }}
      >
        Edit
      </button>

      <button
        type="button"
        disabled={loading}
        onClick={handleDelete}
      >
        {loading ? "Working..." : "Delete"}
      </button>
    </div>
  );
}

export default JobItem;
