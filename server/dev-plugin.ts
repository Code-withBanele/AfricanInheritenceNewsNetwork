// Serves the API, feeds and page details from `npm run dev`.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getRequestListener } from "@hono/node-server";
import type { Plugin } from "vite";
import type { createApp } from "./app";

export function ahnnServer(env: Record<string, string>): Plugin {
  return {
    name: "ahnn-server",
    apply: "serve",
    async configureServer(server) {
      let app: ReturnType<typeof createApp> | undefined;
      server.watcher.on("change", (file) => {
        if (path.relative(server.config.root, file).startsWith("server")) app = undefined;
      });
      const listener = getRequestListener(async (request) => {
        if (!app) {
          const module = (await server.ssrLoadModule("/server/app.ts")) as { createApp: typeof createApp };
          app = module.createApp({
            env,
            loadShell: async () =>
              server.transformIndexHtml("/", await readFile(path.join(server.config.root, "index.html"), "utf8")),
          });
        }
        return app.fetch(request);
      });
      server.middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url ?? "/", "http://localhost");
        const isApi = /^\/(api\/|sitemap\.xml$|rss\.xml$|robots\.txt$)/.test(pathname);
        const isPage = request.method === "GET" && !!request.headers.accept?.includes("text/html") && !pathname.startsWith("/.figma/");
        if (isApi || isPage) void listener(request, response);
        else next();
      });
    },
  };
}
