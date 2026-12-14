// Runs the built website as one Node server (Railway, Render, or `npm start`).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { createApp } from "./app";

const shell = readFile(path.resolve("dist/index.html"), "utf8");
const server = new Hono();

server.use("/assets/*", async (c, next) => {
  await next();
  if (c.res.ok) c.header("Cache-Control", "public, max-age=31536000, immutable");
});
server.use("/assets/*", serveStatic({ root: "./dist" }));
server.all("/assets/*", (c) => c.notFound());
server.route("/", createApp({ env: process.env, loadShell: () => shell }));

serve({ fetch: server.fetch, port: Number(process.env.PORT) || 3000 }, ({ port }) => {
  console.log(`Website running on port ${port}`);
});
