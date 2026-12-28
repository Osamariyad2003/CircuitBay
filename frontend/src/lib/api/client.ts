export { ApiError } from "./services";
export type { CheckoutRequestPayload, CheckoutResponsePayload, ShippingRate } from "./services";

export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let problem: ProblemDetails = { status: res.status, title: res.statusText };
    try {
      problem = await res.json();
    } catch {
      // fallback to default
    }
    const { ApiError } = await import("./services");
    throw new ApiError(res.status, problem.detail ?? problem.title ?? `Request failed with status ${res.status}`, problem as Record<string, unknown>);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
