// Cloudflare Workers entry. Settings live in wrangler.jsonc.
import { createApp } from "./app";
import type { Environment } from "./config";

interface Bindings extends Environment {
  ASSETS: { fetch(request: Request | string): Promise<Response> };
}
interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

let app: ReturnType<typeof createApp> | undefined;

export default {
  async fetch(request: Request, env: Bindings, context: ExecutionContext): Promise<Response> {
    app ??= createApp({
      env,
      loadShell: async (current) => (await env.ASSETS.fetch(new URL("/", current.url).href)).text(),
    });

    // Workers do not cache their own answers, so shared answers are stored here.
    const shared = request.method === "GET" ? (caches as unknown as { default: Cache }).default : undefined;
    const hit = await shared?.match(request);
    if (hit) return hit;
    const response = await app.fetch(request, env);
    const isShared = /s-maxage=\d/.test(response.headers.get("Cache-Control") ?? "");
    if (shared && response.status === 200 && isShared) context.waitUntil(shared.put(request, response.clone()));
    return response;
  },
};
