
const API_BASE_URL = "http://127.0.0.1:8000";

export type OrderStatus =
  | "RECEIVED"
  | "IN_PROGRESS"
  | "READY"
  | "COMPLETED"
  | "CANCELLED";

export type JobType = "CUSTOM_SEWING" | "ALTERATION";

export type JobCreate = {
  job_type: JobType;
  garment_type: string;
  price: string;
  details: string;
};

export type Job = JobCreate & {
  id: number;
};

export type OrderCreate = {
  due_date: string;
  notes: string | null;
  jobs: JobCreate[];
};

export type Order = {
  id: number;
  customer_id: number;
  order_date: string;
  due_date: string;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
  jobs: Job[];
};

function ordersUrl(customerId: number) {
  return `${API_BASE_URL}/customers/${customerId}/orders`;
}

async function readApiError(response: Response): Promise<Error> {
  const data = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    return new Error("Session expired or access denied.");
  }

  if (typeof data?.detail === "string") {
    return new Error(data.detail);
  }

  return new Error(`Request failed (${response.status}).`);
}

export async function getOrders(
  customerId: number,
  token: string
): Promise<Order[]> {
  const response = await fetch(
    `${ordersUrl(customerId)}/`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

export async function createOrder(
  customerId: number,
  data: OrderCreate,
  token: string
): Promise<Order> {
  const response = await fetch(
    `${ordersUrl(customerId)}/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

export async function updateOrderStatus(
  customerId: number,
  orderId: number,
  status: OrderStatus,
  token: string
): Promise<Order> {
  const response = await fetch(
    `${ordersUrl(customerId)}/${orderId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}


export async function deleteOrder(
  customerId: number,
  orderId: number,
  token: string
): Promise<void> {
  const response = await fetch(
    `${ordersUrl(customerId)}/${orderId}`,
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


export type OrderFinancialSummary = {
  order_id: number;
  total_price: string;
  amount_paid: string;
  balance: string;
};

export async function getOrderFinancialSummary(
  customerId: number,
  orderId: number,
  token: string
): Promise<OrderFinancialSummary> {
  const response = await fetch(
    `${ordersUrl(customerId)}/${orderId}/financial-summary`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}
