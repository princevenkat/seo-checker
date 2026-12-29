# SiteCheck AI — PDF API Documentation (M5)

## `GET /api/reports/[reportId]/pdf`
Generates and downloads a multi-page PDF audit report for a completed scan.

- **Path Parameter**: `reportId` (UUID v4)
- **Rate Limit**: `10` requests per `10` minutes per IP (`429 Too Many Requests` with `Retry-After`).
- **Responses**:
  - `200 OK`: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="sitecheck-audit-<domain>-<date>.pdf"`.
  - `400 Bad Request`: Invalid UUID or audit not yet `completed`.
  - `404 Not Found`: Report does not exist.
  - `500 Internal Server Error`: Safe generic error message.
