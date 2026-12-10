import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { contentSecurityPolicy, securityHeaders } from "./static-headers.mjs";

const directory = "out";
const entries = await readdir(directory, { recursive: true });
const pages = entries.filter((entry) => entry.endsWith(".html")).sort();
if (!pages.includes("index.html")) throw new Error("Missing static homepage");

function headerRule(path, headers) {
  return [
    path,
    ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`),
  ].join("\n");
}

const pageRules = await Promise.all(
  pages.map(async (page) => {
    const path = `/${page.split(sep).join("/")}`;
    const headers = {
      "Content-Security-Policy": contentSecurityPolicy(
        await readFile(join(directory, page), "utf8"),
      ),
    };
    const routes = [path];
    if (path.endsWith("/index.html")) {
      const route = path.slice(0, -"index.html".length);
      routes.push(route);
      if (route !== "/") routes.push(route.slice(0, -1));
    }
    return routes.map((route) => headerRule(route, headers));
  }),
);

const rules = [
  headerRule("/*", securityHeaders),
  headerRule("/_next/static/*", {
    "Cache-Control": "public, max-age=31536000, immutable",
  }),
  ...pageRules.flat(),
];
await writeFile(join(directory, "_headers"), `${rules.join("\n\n")}\n`);
console.log(`Generated Netlify security headers for ${pages.length} pages.`);
