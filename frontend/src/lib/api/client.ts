import { ApiError, getClerkToken } from "./services";
import { apiConfig } from "./config";

export { ApiError };
export type { CheckoutRequestPayload, CheckoutResponsePayload, ShippingRate } from "./services";

export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const token = await getClerkToken();
  const res = await fetch(`${apiConfig.baseUrl}${path}`, {
    ...init,
    credentials: "include",
    signal: init?.signal ?? AbortSignal.timeout(apiConfig.timeout),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
    throw new ApiError(res.status, problem.detail ?? problem.title ?? `Request failed with status ${res.status}`, problem as Record<string, unknown>);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
