// Serve o frontend e encaminha /api e /uploads para o backend (evita CORS: o backend não configura CORS).
// Uso: API_URL=http://localhost:3000 PORT=5173 node server.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const api = new URL(process.env.API_URL ?? "http://localhost:3000");
const port = Number(process.env.PORT ?? 5173);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

http.createServer((req, res) => {
  if (req.url.startsWith("/api/") || req.url.startsWith("/uploads/")) {
    const up = http.request({ hostname: api.hostname, port: api.port, path: req.url, method: req.method, headers: { ...req.headers, host: api.host } },
      (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => { res.writeHead(502, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: { message: "API indisponível em " + api.origin } })); });
    req.pipe(up); return;
  }
  const file = path.join(root, req.url.split("?")[0] === "/" ? "index.html" : path.normalize(req.url.split("?")[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("Não encontrado"); return; }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Frontend em http://localhost:${port} (API: ${api.origin})`));
