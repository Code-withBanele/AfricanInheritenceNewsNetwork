// Vercel Function entry, bundled by scripts/build-vercel.mjs.
import { getRequestListener } from "@hono/node-server";
import { createApp } from "./app";

/** The built index.html, inserted at bundle time. */
declare const __SHELL__: string;

const app = createApp({ env: process.env, loadShell: async () => __SHELL__ });

export default getRequestListener(app.fetch);
