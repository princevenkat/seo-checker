# SiteCheck AI — SSRF & Abuse Security Controls (M3)

## 1. URL & Protocol Restrictions ([src/lib/security/ssrf.ts](file:///d:/Projects/seo-checker/src/lib/security/ssrf.ts))
- **Allowed Schemes**: `http:` and `https:` only.
- **Blocked Elements**: Embedded credentials (`user:pass@host`), non-standard ports (only `80` and `443` allowed), `localhost`, `*.localhost`, `*.local`, `*.internal`.

## 2. IPv4 & IPv6 Blocklists
Every resolved IP address (and any raw IP literal) is checked before connecting:
- **IPv4**: `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10` (CGNAT), `127.0.0.0/8` (loopback), `169.254.0.0/16` (link-local & cloud metadata `169.254.169.254`), `172.16.0.0/12`, `192.0.0.0/24`, `192.0.2.0/24`, `192.168.0.0/16`, `198.18.0.0/15`, `198.51.100.0/24`, `203.0.113.0/24`, `224.0.0.0/4`, `240.0.0.0/4`.
- **IPv6**: `::/128`, `::1/128`, `fc00::/7` (ULA), `fe80::/10` (link-local), `ff00::/8` (multicast), `::ffff:0:0/96` (IPv4-mapped IPv6 checked against IPv4 blocklist), `64:ff9b::/96`, `100::/64`, `2001:db8::/32`.

## 3. DNS Rebinding & Redirect Protection ([src/lib/security/safe-fetch.ts](file:///d:/Projects/seo-checker/src/lib/security/safe-fetch.ts))
- **Socket IP Pinning**: Resolves all `A`/`AAAA` records upfront, rejects if *any* record is blocked, and passes a custom `lookup` callback to `http.request` / `https.request` pinned to the validated IP (with TLS SNI `servername` preserved).
- **Manual Redirects**: Maximum 5 hops; every `Location` destination is re-normalized, DNS-resolved, and IP-checked before connecting.
- **Resource Caps**: `10s–12s` request timeout, `2 MB` max response body, and HTML/text content-type enforcement.

## 4. Rate Limiting & Concurrency ([src/lib/security/scan-guard.ts](file:///d:/Projects/seo-checker/src/lib/security/scan-guard.ts))
- Per-IP burst limit (`5` scans / `10` min), DB-enforced `daily_scan_limit`, `public_scanner_enabled` kill switch, and in-process `MAX_CONCURRENT_SCANS` semaphore.
