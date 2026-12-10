import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { contentSecurityPolicy, securityHeaders } from "./static-headers.mjs";

const { values } = parseArgs({
  options: { port: { type: "string", default: "4173" } },
});
const root = resolve("out");
const host = "127.0.0.1";
const port = Number(values.port);
const types = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

await stat(join(root, "index.html"));
createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(req.url, `http://${host}:${port}`).pathname,
    );
  } catch {
    res.writeHead(400).end();
    return;
  }
  const path = resolve(root, `.${pathname}`);
  if (path !== root && !path.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  let file = path;
  let status = 200;
  let body;
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    body = await readFile(file);
  } catch {
    file = join(root, "404.html");
    body = await readFile(file).catch(() => Buffer.from("Page not found"));
    status = 404;
  }
  const ext = extname(file);
  const headers = {
    "Content-Type": types[ext] ?? "application/octet-stream",
    "Content-Length": body.length,
    "Cache-Control": pathname.startsWith("/_next/static/")
      ? "public, max-age=31536000, immutable"
      : "no-cache",
    ...securityHeaders,
  };
  if (ext === ".html")
    headers["Content-Security-Policy"] = contentSecurityPolicy(body.toString());
  res.writeHead(status, headers).end(req.method === "HEAD" ? undefined : body);
}).listen(port, host, () =>
  console.log(`Local preview: http://${host}:${port}`),
);
