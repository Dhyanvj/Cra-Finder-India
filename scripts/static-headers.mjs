import { createHash } from "node:crypto";

export const securityHeaders = {
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export function contentSecurityPolicy(document) {
  const hashes = [
    ...document.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi),
  ]
    .filter(
      ([, attributes, script]) => script && !/\bsrc\s*=/i.test(attributes),
    )
    .map(
      ([, , script]) =>
        `'sha256-${createHash("sha256").update(script).digest("base64")}'`,
    );
  return [
    "default-src 'self'",
    ["script-src 'self'", ...new Set(hashes)].join(" "),
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'none'",
  ].join("; ");
}
