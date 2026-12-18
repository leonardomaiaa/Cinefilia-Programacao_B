import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const source = fileURLToPath(new URL("./public/", import.meta.url));
const raw = process.env.CINEFILIA_API_URL;
if (!raw) throw new Error("Defina CINEFILIA_API_URL com a URL pública HTTPS do backend.");
const url = new URL(raw);
if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) {
  throw new Error("Use a origem HTTPS do backend, sem /api no final.");
}
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(source, dist, { recursive: true });
await writeFile(new URL("./dist/mobile-config.js", import.meta.url),
  "window.CINEFILIA_API_ORIGIN = " + JSON.stringify(url.origin) + ";\n");
console.log("Frontend mobile preparado em dist.");
