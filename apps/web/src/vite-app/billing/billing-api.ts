import { resolveApiUrl } from "@/lib/api/browser-client";

export {
  BillingRequestError,
  type BillingSelfService,
  getBillingSelfService,
  getOrder,
  type OrderStatus,
  readReturnedOrder,
  rememberPendingOrder,
  type SelfServiceOffer,
  type StartedOrder,
  startOrder,
  verifyOrder,
} from "@/components/billing/billing-checkout-api";

export interface CreditBalanceSummary {
  balance: number;
  currency: string;
  formatted: string;
}

export interface BillingOrderRow {
  id: string;
  product: string | null;
  name: string;
  status: "PENDING" | "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED" | "EXPIRED";
  fulfilled: boolean;
  amountMinor: number;
  currency: string;
  method: string;
  createdAt: string;
}

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(resolveApiUrl(path), {
    credentials: "include",
    signal,
    headers: { accept: "application/json" },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export function getCreditBalance(
  product = "app",
  signal?: AbortSignal,
): Promise<CreditBalanceSummary> {
  return fetchJson<CreditBalanceSummary>(
    `/api/v1/billing/credits/balance?product=${encodeURIComponent(product)}`,
    signal,
  );
}

export async function getBillingOrders(
  limit = 10,
  signal?: AbortSignal,
): Promise<BillingOrderRow[]> {
  const payload = await fetchJson<{ orders?: BillingOrderRow[] }>(
    `/api/v1/billing/orders?limit=${limit}`,
    signal,
  );
  return Array.isArray(payload.orders) ? payload.orders : [];
}

export function resolveOrderDisplayState(
  order: Pick<BillingOrderRow, "status" | "fulfilled">,
): string {
  return order.status === "PAID" && !order.fulfilled ? "CREDITING" : order.status;
}
