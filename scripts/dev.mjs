/**
 * The whole site on your computer: pages, API and storage, with no Vercel
 * account. Votes and photos live in memory and go when you stop it.
 * Usage: npm run dev    (host code: "host")
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { setBackend } from "../api/_lib/store.js";
import { createMemoryStore } from "./memory-store.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

process.env.GALLERY_ADMIN_CODE ||= "host";
const store = createMemoryStore();
setBackend(store);

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function callApi(name, req, url) {
  let handlers;
  try {
    handlers = await import(`../api/${name}.js`);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const handler = handlers[req.method];
  if (!handler) return new Response("Method not allowed", { status: 405 });
  const body = req.method === "GET" ? undefined : await readBody(req);
  return handler(new Request(url, { method: req.method, headers: req.headers, body }));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);

  const api = pathname.match(/^\/api\/([a-z-]+)$/);
  if (api) {
    const response = await callApi(api[1], req, url);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
    return;
  }

  const saved = store.files.get(pathname.replace("/local-blob/", ""));
  if (saved) {
    res.writeHead(200, { "content-type": saved.contentType });
    res.end(saved.data);
    return;
  }

  const file = path.join(ROOT, pathname === "/" ? "index.html" : pathname);
  try {
    if (!file.startsWith(ROOT + path.sep) || /[\\/]\.|node_modules/.test(pathname)) throw new Error("private");
    const data = await readFile(file);
    res.writeHead(200, {
      "content-type": TYPES[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}  (host code: ${process.env.GALLERY_ADMIN_CODE})`));
