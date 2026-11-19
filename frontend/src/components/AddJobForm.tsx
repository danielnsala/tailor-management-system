
import { useState } from "react";
import type { FormEvent } from "react";

import type { Job, JobType } from "../api/orders";
import { addJob } from "../api/jobs";

type AddJobFormProps = {
  orderId: number;
  token: string;
  onAdded: (job: Job) => void;
};

function AddJobForm({
  orderId,
  token,
  onAdded,
}: AddJobFormProps) {
  const [jobType, setJobType] =
    useState<JobType>("ALTERATION");

  const [garmentType, setGarmentType] = useState("");
  const [price, setPrice] = useState("");
  const [details, setDetails] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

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
      const newJob = await addJob(
        orderId,
        {
          job_type: jobType,
          garment_type: garmentType.trim(),
          price: price.trim(),
          details: details.trim(),
        },
        token
      );

      onAdded(newJob);

      setJobType("ALTERATION");
      setGarmentType("");
      setPrice("");
      setDetails("");

      setSuccess("Job added successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to add job."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="add-job-form"
    >
      <h4>Add Job to Order #{orderId}</h4>

      <label>
        Job Type
        <select
          value={jobType}
          onChange={(event) =>
            setJobType(event.target.value as JobType)
          }
        >
          <option value="ALTERATION">
            Alteration
          </option>
          <option value="CUSTOM_SEWING">
            Custom Sewing
          </option>
        </select>
      </label>

      <label>
        Garment Type
        <input
          type="text"
          required
          value={garmentType}
          onChange={(event) =>
            setGarmentType(event.target.value)
          }
          placeholder="e.g. Trousers"
        />
      </label>

      <label>
        Price ($)
        <input
          type="number"
          min="0"
          step="0.01"
          required
          value={price}
          onChange={(event) =>
            setPrice(event.target.value)
          }
        />
      </label>

      <label>
        Job Details
        <textarea
          required
          value={details}
          onChange={(event) =>
            setDetails(event.target.value)
          }
          placeholder="Describe the tailoring work"
        />
      </label>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <button type="submit" disabled={loading}>
        {loading ? "Adding..." : "Add Job"}
      </button>
    </form>
  );
}

export default AddJobForm;
