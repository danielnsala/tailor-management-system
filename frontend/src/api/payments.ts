
export type PaymentMethod = "CASH" | "ZELLE";

export type Payment = {
  id: number;
  order_id: number;
  amount: string;
  payment_method: PaymentMethod;
  payment_date: string;
  notes: string | null;
};

export type PaymentCreate = {
  amount: string;
  payment_method: PaymentMethod;
  payment_date: string;
  notes?: string | null;
};

const API_BASE_URL = "http://127.0.0.1:8000";

function paymentsUrl(orderId: number) {
  return `${API_BASE_URL}/orders/${orderId}/payments`;
}

async function readApiError(
  response: Response
): Promise<Error> {
  const data = await response.json().catch(() => null);

  if (typeof data?.detail === "string") {
    return new Error(data.detail);
  }

  return new Error(
    `Payment request failed (${response.status}).`
  );
}

export async function getPayments(
  orderId: number,
  token: string
): Promise<Payment[]> {
  const response = await fetch(
    `${paymentsUrl(orderId)}/`,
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

export async function createPayment(
  orderId: number,
  data: PaymentCreate,
  token: string
): Promise<Payment> {
  const response = await fetch(
    `${paymentsUrl(orderId)}/`,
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
