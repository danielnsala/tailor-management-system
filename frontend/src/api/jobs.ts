
import type { Job, JobCreate } from "./orders";

const API_BASE_URL = "http://127.0.0.1:8000";

export type JobUpdate = Partial<JobCreate>;

function jobsUrl(orderId: number) {
  return `${API_BASE_URL}/orders/${orderId}/jobs`;
}

async function readApiError(response: Response): Promise<Error> {
  const data = await response.json().catch(() => null);

  if (typeof data?.detail === "string") {
    return new Error(data.detail);
  }

  return new Error(`Request failed (${response.status}).`);
}

export async function addJob(
  orderId: number,
  job: JobCreate,
  token: string
): Promise<Job> {
  const response = await fetch(`${jobsUrl(orderId)}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(job),
  });

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

export async function updateJob(
  orderId: number,
  jobId: number,
  updates: JobUpdate,
  token: string
): Promise<Job> {
  const response = await fetch(
    `${jobsUrl(orderId)}/${jobId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

export async function deleteJob(
  orderId: number,
  jobId: number,
  token: string
): Promise<void> {
  const response = await fetch(
    `${jobsUrl(orderId)}/${jobId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }
}
