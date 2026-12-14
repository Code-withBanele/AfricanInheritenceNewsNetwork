// Packages the built site for Vercel using its Build Output API:
// static files are served directly and everything else goes to one function.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const output = ".vercel/output";
const functionFolder = `${output}/functions/index.func`;
const shell = readFileSync("dist/index.html", "utf8");

rmSync(output, { recursive: true, force: true });
cpSync("dist", `${output}/static`, { recursive: true });
// These are produced per request by the function instead.
for (const file of ["index.html", "404.html", "robots.txt"]) rmSync(`${output}/static/${file}`, { force: true });

mkdirSync(functionFolder, { recursive: true });
await build({
  entryPoints: ["server/vercel.ts"],
  outfile: `${functionFolder}/index.mjs`,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  define: { __SHELL__: JSON.stringify(shell) },
});
const writeJson = (file, value) => writeFileSync(`${output}/${file}`, JSON.stringify(value, null, 2));
writeJson("functions/index.func/.vc-config.json", {
  runtime: "nodejs22.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
});
writeJson("config.json", {
  version: 3,
  routes: [
    { src: "/assets/(.*)", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { handle: "filesystem" },
    { src: "/assets/(.*)", status: 404 },
    { src: "/.*", dest: "/index" },
  ],
});
console.log("Vercel output ready.");
