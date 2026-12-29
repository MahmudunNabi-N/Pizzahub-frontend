import { authClient } from "@/lib/auth-client";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

type ApiOptions = RequestInit & { authenticated?: boolean };
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { authenticated = false, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (authenticated) {
    const { data, error } = await authClient.token();
    if (error || !data?.token) throw new Error("Your session expired. Please sign in again.");
    headers.set("Authorization", `Bearer ${data.token}`);
  }
  const response = await fetch(`${API_URL}${path}`, { ...requestOptions, headers, cache: "no-store" });
  const payload = await response.json().catch(() => ({ message: "Unexpected server response" }));
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload as T;
}
