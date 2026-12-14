const BASE = "/api/v1";
const FRESH_MS = 60_000;

export class ApiError extends Error {
  override name = "ApiError";
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(BASE + path, init);
  } catch (cause) {
    if (init?.signal?.aborted) throw cause;
    throw new ApiError(0, "We could not reach the server. Check your connection and try again.");
  }
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!response.ok || !body) {
    throw new ApiError(response.status, body?.error?.message ?? "Content is temporarily unavailable.");
  }
  return body as T;
}

const cache = new Map<string, { at: number; value: unknown }>();

/** Reads JSON, reusing answers for a minute so moving back and forth is instant. */
async function read<T>(path: string, signal?: AbortSignal): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.value as T;
  const value = await request<T>(path, { signal });
  cache.set(path, { at: Date.now(), value });
  return value;
}

export const api = {
  /** For endpoints that answer `{ data, meta }`. */
  list: read,
  /** For endpoints that answer `{ data }`. */
  one: async <T>(path: string, signal?: AbortSignal) => (await read<{ data: T }>(path, signal)).data,
  /** Draft previews are never cached. */
  preview: async <T>(path: string, token: string, signal?: AbortSignal) =>
    (await request<{ data: T }>(path, { signal, cache: "no-store", headers: { "X-Preview-Token": token } })).data,
  send: (path: string, body: object) =>
    request<unknown>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
};
