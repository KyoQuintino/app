// Typed fetch layer over the FastAPI backend. Base is the relative "/api" prefix so the
// same code works in dev (Vite proxies /api → :8001) and behind a single origin in prod.
import type { Ebook } from "./types";

const BASE = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/+$/, "");

// Fields are declared, not constructor parameter properties: tsconfig sets
// erasableSyntaxOnly, which rejects `constructor(readonly status: number)`.
export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`request failed with ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type JsonBody = unknown;

const REQUEST_TIMEOUT_MS = 15_000;

async function request<T>(method: string, path: string, body?: JsonBody, token?: string): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  // Clerk's __session cookie rides along automatically; the Bearer header is the
  // belt-and-suspenders path for browsers that withhold cookies in iframes.
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
    signal: controller.signal,
  }).finally(() => window.clearTimeout(timeout));

  // FastAPI reports request-validation failures as 422 with a {detail: [...]} body.
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// The response type is yours to declare: nothing infers across the Python boundary, so a
// TS interface here mirrors the endpoint's Pydantic model by hand — keep the two in sync.
export const apiGet = <T>(path: string, token?: string) => request<T>("GET", path, undefined, token);
export const apiPost = <T>(path: string, body?: JsonBody, token?: string) =>
  request<T>("POST", path, body ?? null, token);
export const apiPut = <T>(path: string, body?: JsonBody, token?: string) =>
  request<T>("PUT", path, body ?? null, token);
export const apiPatch = <T>(path: string, body?: JsonBody, token?: string) =>
  request<T>("PATCH", path, body ?? null, token);
export const apiDelete = <T>(path: string, token?: string) => request<T>("DELETE", path, undefined, token);

// Streams the assistant's SSE reply chunk by chunk; resolves with the final
// recommendations payload (or an {error} when the assistant itself said so).
export async function apiStream(
  path: string,
  body: unknown,
  onDelta: (text: string) => void,
): Promise<{ recommendations: Ebook[] } | { error: string }> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: { recommendations: Ebook[] } | { error: string } = { recommendations: [] };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      try {
        const payload = JSON.parse(line.slice(5).trim());
        if (payload.type === "delta") onDelta(payload.content as string);
        else if (payload.type === "done") result = { recommendations: payload.recommendations ?? [] };
        else if (payload.type === "error") result = { error: payload.detail as string };
      } catch {
        // a malformed chunk is skipped; the stream continues
      }
    }
  }
  return result;
}
