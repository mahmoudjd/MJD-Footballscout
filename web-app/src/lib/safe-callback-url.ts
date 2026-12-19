/**
 * Only same-origin paths may be used as a post-login destination. Rejects
 * absolute URLs, protocol-relative ("//evil.com") and backslash variants
 * ("/\evil.com"), which browsers resolve to another host (CWE-601).
 */
export function safeCallbackUrl(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback
  }
  return value
}
