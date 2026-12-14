import type { Config } from "./config";

const FRESH_MS = 60_000;
const STALE_MS = 24 * 60 * 60_000;
const TIMEOUT_MS = 10_000;
const MAX_ENTRIES = 500;

/** Why the CMS could not answer. Safe to show: it never includes a setting's value. */
export type CmsFailure = "url_missing" | "token_missing" | "token_rejected" | "unreachable" | "cms_error";

export class CmsUnavailableError extends Error {
  override name = "CmsUnavailableError";
  constructor(
    message: string,
    readonly reason: CmsFailure,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

const failureOf = (status: number): CmsFailure => (status === 401 || status === 403 ? "token_rejected" : "cms_error");

export interface Query {
  fields?: string[];
  filter?: object;
  sort?: string[];
  limit?: number;
  page?: number;
  meta?: "filter_count";
  groupBy?: string[];
  aggregate?: Record<string, string>;
}

interface Envelope<T> {
  data: T;
  meta?: { filter_count?: number };
}

function toSearch(query: Query): string {
  const params = new URLSearchParams();
  if (query.fields) params.set("fields", query.fields.join(","));
  if (query.filter) params.set("filter", JSON.stringify(query.filter));
  if (query.sort) params.set("sort", query.sort.join(","));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.meta) params.set("meta", query.meta);
  if (query.groupBy) params.set("groupBy", query.groupBy.join(","));
  for (const [operation, field] of Object.entries(query.aggregate ?? {})) params.set(`aggregate[${operation}]`, field);
  return params.toString();
}

/**
 * Reads from Directus with a one-minute memory cache. If Directus is down, the
 * last good answer is served for up to a day so the site stays readable.
 */
export function createDirectus(config: Config) {
  const cache = new Map<string, { at: number; value: Promise<Envelope<unknown>> }>();

  async function send(path: string, init: RequestInit = {}): Promise<Response> {
    if (!config.directusUrl) throw new CmsUnavailableError("DIRECTUS_URL is not set.", "url_missing");
    if (!config.directusToken) throw new CmsUnavailableError("DIRECTUS_TOKEN is not set.", "token_missing");
    let response: Response;
    try {
      response = await fetch(config.directusUrl + path, {
        ...init,
        headers: { Authorization: `Bearer ${config.directusToken}`, ...init.headers },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (cause) {
      throw new CmsUnavailableError("Directus could not be reached.", "unreachable", { cause });
    }
    return response;
  }

  async function readJson(path: string): Promise<Envelope<unknown>> {
    const response = await send(path);
    if (!response.ok) {
      throw new CmsUnavailableError(`Directus answered ${response.status} for ${path.split("?")[0]}`, failureOf(response.status));
    }
    return (await response.json()) as Envelope<unknown>;
  }

  async function request<T>(path: string, fresh: boolean): Promise<Envelope<T>> {
    if (fresh) return (await readJson(path)) as Envelope<T>;

    const previous = cache.get(path);
    if (previous && Date.now() - previous.at < FRESH_MS) return (await previous.value) as Envelope<T>;

    const value = readJson(path).catch(async (error: unknown) => {
      if (previous && Date.now() - previous.at < STALE_MS) {
        cache.set(path, previous);
        return previous.value;
      }
      cache.delete(path);
      throw error;
    });
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    cache.set(path, { at: Date.now(), value });
    return (await value) as Envelope<T>;
  }

  return {
    async items<T>(collection: string, query: Query = {}, { fresh = false } = {}): Promise<T[]> {
      return (await request<T[]>(`/items/${collection}?${toSearch({ limit: -1, ...query })}`, fresh)).data;
    },
    async page<T>(collection: string, query: Query): Promise<{ rows: T[]; total: number }> {
      const { data, meta } = await request<T[]>(`/items/${collection}?${toSearch({ ...query, meta: "filter_count" })}`, false);
      return { rows: data, total: meta?.filter_count ?? data.length };
    },
    async singleton<T>(collection: string, fields: string[]): Promise<Partial<T>> {
      return (await request<Partial<T> | null>(`/items/${collection}?${toSearch({ fields })}`, false)).data ?? {};
    },
    async create(collection: string, item: object): Promise<void> {
      const response = await send(`/items/${collection}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!response.ok) {
        throw new CmsUnavailableError(`Directus answered ${response.status} when saving to ${collection}`, failureOf(response.status));
      }
    },
    asset: (id: string, width: number) =>
      send(`/assets/${id}?width=${width}&quality=80&format=webp&withoutEnlargement=true`),
  };
}

export type Directus = ReturnType<typeof createDirectus>;
