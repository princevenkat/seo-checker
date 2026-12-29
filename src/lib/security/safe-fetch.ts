import http from "node:http";
import https from "node:https";
import {
  normalizeAndValidateUrl,
  resolveAndValidateHost,
  SsrfError,
  type DnsLookupFn,
  type ResolvedAddress,
} from "@/lib/security/ssrf";

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  allowedContentTypes?: string[];
  lookupFn?: DnsLookupFn;
  method?: "GET" | "HEAD";
}

export interface SafeFetchResult {
  status: number;
  headers: Record<string, string>;
  finalUrl: string;
  redirectChain: string[];
  body: string;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const DEFAULT_MAX_REDIRECTS = 5;

function requestWithPinnedIp(
  targetUrl: URL,
  pinned: ResolvedAddress,
  options: {
    timeoutMs: number;
    maxBytes: number;
    allowedContentTypes?: string[];
    method: "GET" | "HEAD";
  }
): Promise<{
  status: number;
  headers: Record<string, string>;
  body: string;
}> {
  return new Promise((resolve, reject) => {
    const isHttps = targetUrl.protocol === "https:";
    const transport = isHttps ? https : http;

    const req = transport.request(
      {
        hostname: targetUrl.hostname,
        port: targetUrl.port ? Number(targetUrl.port) : isHttps ? 443 : 80,
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method: options.method,
        servername: isHttps ? targetUrl.hostname : undefined,
        headers: {
          "User-Agent":
            "SiteCheckAI-Scanner/1.0 (+https://sitecheck.ai; non-invasive audit)",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5",
          "Accept-Encoding": "identity",
        },
        lookup: (_hostname, opts, cb) => {
          if (opts && (opts as { all?: boolean }).all) {
            (cb as unknown as (
              err: NodeJS.ErrnoException | null,
              addresses: { address: string; family: number }[]
            ) => void)(null, [{ address: pinned.address, family: pinned.family }]);
          } else {
            cb(null, pinned.address, pinned.family);
          }
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const flatHeaders: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers)) {
          if (typeof v === "string") flatHeaders[k.toLowerCase()] = v;
          else if (Array.isArray(v)) flatHeaders[k.toLowerCase()] = v.join(", ");
        }

        // Skip body content-type enforcement on redirects
        const isRedirect = status >= 300 && status < 400 && flatHeaders.location;
        if (!isRedirect && options.allowedContentTypes?.length && options.method !== "HEAD") {
          const ct = (flatHeaders["content-type"] || "").toLowerCase();
          const matches = options.allowedContentTypes.some((allowed) =>
            ct.includes(allowed.toLowerCase())
          );
          if (ct && !matches) {
            res.destroy();
            reject(
              new SsrfError(`Unsupported content-type: ${ct.split(";")[0]}`)
            );
            return;
          }
        }

        if (options.method === "HEAD" || isRedirect) {
          res.resume();
          resolve({ status, headers: flatHeaders, body: "" });
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on("data", (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > options.maxBytes) {
            res.destroy();
            reject(
              new SsrfError(
                `Response exceeded maximum allowed size (${options.maxBytes} bytes).`
              )
            );
            return;
          }
          chunks.push(chunk);
        });

        res.on("end", () => {
          resolve({
            status,
            headers: flatHeaders,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });

        res.on("error", (err) => reject(err));
      }
    );

    req.setTimeout(options.timeoutMs, () => {
      req.destroy(new Error(`Request timed out after ${options.timeoutMs}ms`));
    });

    req.on("error", (err) => reject(err));
    req.end();
  });
}

export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxRedirects = options.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const method = options.method ?? "GET";

  let currentUrl = normalizeAndValidateUrl(rawUrl);
  const redirectChain: string[] = [];

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const pinned = await resolveAndValidateHost(
      currentUrl.hostname,
      options.lookupFn
    );

    const res = await requestWithPinnedIp(currentUrl, pinned, {
      timeoutMs,
      maxBytes,
      allowedContentTypes: options.allowedContentTypes,
      method,
    });

    const isRedirect =
      res.status >= 300 && res.status < 400 && Boolean(res.headers.location);

    if (!isRedirect) {
      return {
        status: res.status,
        headers: res.headers,
        finalUrl: currentUrl.toString(),
        redirectChain,
        body: res.body,
      };
    }

    if (hop === maxRedirects) {
      throw new SsrfError(`Exceeded maximum redirect count (${maxRedirects}).`);
    }

    redirectChain.push(currentUrl.toString());
    let nextUrl: URL;
    try {
      nextUrl = new URL(res.headers.location, currentUrl);
    } catch {
      throw new SsrfError("Invalid redirect Location header.");
    }

    currentUrl = normalizeAndValidateUrl(nextUrl.toString());
  }

  throw new SsrfError("Unexpected redirect loop.");
}
