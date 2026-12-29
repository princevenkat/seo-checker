import dns from "node:dns/promises";
import net from "node:net";

export interface ResolvedAddress {
  address: string;
  family: 4 | 6;
}

export type DnsLookupFn = (
  hostname: string
) => Promise<{ address: string; family: number }[]>;

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
]);

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfError";
  }
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map(Number);
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    (parts[3] >>> 0)
  );
}

function inCidr4(ipInt: number, base: string, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (ipv4ToInt(base) & mask);
}

export function isBlockedIpv4(ip: string): boolean {
  if (!net.isIPv4(ip)) return true;
  const n = ipv4ToInt(ip);
  return (
    inCidr4(n, "0.0.0.0", 8) || // "This" network / unspecified
    inCidr4(n, "10.0.0.0", 8) || // RFC 1918 private
    inCidr4(n, "100.64.0.0", 10) || // CGNAT RFC 6598
    inCidr4(n, "127.0.0.0", 8) || // Loopback
    inCidr4(n, "169.254.0.0", 16) || // Link-local & cloud metadata
    inCidr4(n, "172.16.0.0", 12) || // RFC 1918 private
    inCidr4(n, "192.0.0.0", 24) || // IETF protocol assignments
    inCidr4(n, "192.0.2.0", 24) || // TEST-NET-1
    inCidr4(n, "192.168.0.0", 16) || // RFC 1918 private
    inCidr4(n, "198.18.0.0", 15) || // Benchmarking
    inCidr4(n, "198.51.100.0", 24) || // TEST-NET-2
    inCidr4(n, "203.0.113.0", 24) || // TEST-NET-3
    inCidr4(n, "224.0.0.0", 4) || // Multicast
    inCidr4(n, "240.0.0.0", 4) // Reserved / broadcast
  );
}

function expandIpv6(ip: string): number[] | null {
  const clean = ip.split("%")[0].toLowerCase();
  if (!net.isIPv6(clean)) return null;

  // Handle IPv4-embedded suffix (e.g. ::ffff:127.0.0.1)
  const lastColon = clean.lastIndexOf(":");
  let normalized = clean;
  if (lastColon !== -1 && clean.slice(lastColon + 1).includes(".")) {
    const v4Part = clean.slice(lastColon + 1);
    if (!net.isIPv4(v4Part)) return null;
    const octets = v4Part.split(".").map(Number);
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    normalized = `${clean.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const sides = normalized.split("::");
  if (sides.length > 2) return null;

  const left = sides[0] ? sides[0].split(":").filter(Boolean) : [];
  const right = sides[1] ? sides[1].split(":").filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;

  const groups = [
    ...left,
    ...Array<string>(sides.length === 2 ? missing : 0).fill("0"),
    ...right,
  ];
  if (groups.length !== 8) return null;

  return groups.map((g) => parseInt(g, 16));
}

export function isBlockedIpv6(ip: string): boolean {
  const groups = expandIpv6(ip);
  if (!groups) return true;

  const isUnspecified = groups.every((g) => g === 0);
  const isLoopback = groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1;
  if (isUnspecified || isLoopback) return true;

  // IPv4-mapped ::ffff:0:0/96
  if (
    groups.slice(0, 5).every((g) => g === 0) &&
    groups[5] === 0xffff
  ) {
    const v4 = `${(groups[6] >> 8) & 0xff}.${groups[6] & 0xff}.${(groups[7] >> 8) & 0xff}.${groups[7] & 0xff}`;
    return isBlockedIpv4(v4);
  }

  // Unique local fc00::/7
  if ((groups[0] & 0xfe00) === 0xfc00) return true;
  // Link-local fe80::/10
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  // Multicast ff00::/8
  if ((groups[0] & 0xff00) === 0xff00) return true;
  // Discard 100::/64
  if (
    groups[0] === 0x0100 &&
    groups[1] === 0 &&
    groups[2] === 0 &&
    groups[3] === 0
  ) {
    return true;
  }
  // Documentation 2001:db8::/32
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return true;
  // NAT64 64:ff9b::/96
  if (groups[0] === 0x0064 && groups[1] === 0xff9b) return true;

  return false;
}

export function isBlockedIp(ip: string): boolean {
  const clean = ip.trim().replace(/^\[|\]$/g, "");
  if (net.isIPv4(clean)) return isBlockedIpv4(clean);
  if (net.isIPv6(clean)) return isBlockedIpv6(clean);
  return true;
}

export function normalizeAndValidateUrl(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048) {
    throw new SsrfError("URL is empty or exceeds maximum length.");
  }

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new SsrfError("Invalid URL syntax.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SsrfError("Only HTTP and HTTPS protocols are permitted.");
  }

  if (parsed.username || parsed.password) {
    throw new SsrfError("URLs containing embedded credentials are not allowed.");
  }

  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    throw new SsrfError("Non-standard ports are not allowed.");
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host) {
    throw new SsrfError("URL hostname is missing.");
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new SsrfError("Local or internal hostnames are not allowed.");
  }

  // Reject raw blocked IP literals immediately
  const rawIp = host.replace(/^\[|\]$/g, "");
  if (net.isIP(rawIp) !== 0 && isBlockedIp(rawIp)) {
    throw new SsrfError("Private, loopback, or reserved IP addresses are not allowed.");
  }

  return parsed;
}

const defaultDnsLookup: DnsLookupFn = async (hostname: string) => {
  return dns.lookup(hostname, { all: true, verbatim: true });
};

export async function resolveAndValidateHost(
  hostname: string,
  lookupFn: DnsLookupFn = defaultDnsLookup
): Promise<ResolvedAddress> {
  const cleanHost = hostname.replace(/^\[|\]$/g, "");

  if (net.isIP(cleanHost) !== 0) {
    if (isBlockedIp(cleanHost)) {
      throw new SsrfError(
        "Target IP address is in a blocked private or reserved range."
      );
    }
    return {
      address: cleanHost,
      family: net.isIPv4(cleanHost) ? 4 : 6,
    };
  }

  let records: { address: string; family: number }[];
  try {
    records = await lookupFn(cleanHost);
  } catch {
    throw new SsrfError(`Unable to resolve DNS for ${cleanHost}.`);
  }

  if (!records || records.length === 0) {
    throw new SsrfError(`No DNS records found for ${cleanHost}.`);
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new SsrfError(
        `DNS resolution for ${cleanHost} returned a blocked non-public IP address.`
      );
    }
  }

  const preferred = records.find((r) => r.family === 4) ?? records[0];
  return {
    address: preferred.address,
    family: preferred.family === 6 ? 6 : 4,
  };
}
