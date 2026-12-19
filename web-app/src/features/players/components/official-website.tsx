export function officialWebsiteUrl(value?: string) {
  if (!value) return null
  try {
    const url = new URL(value)
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null
    // Older APIs populated website with a Transfermarkt profile.
    if (/(^|\.)transfermarkt\./i.test(url.hostname)) return null
    return url
  } catch {
    return null
  }
}

export function OfficialWebsite({ url, name }: { url: URL; name: string }) {
  return (
    <a
      href={url.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Official website of ${name} (${url.hostname})`}
      className="font-medium break-all text-emerald-700 underline underline-offset-2 hover:text-emerald-950"
    >
      {url.hostname.replace(/^www\./, "")} <span aria-hidden="true">↗</span>
    </a>
  )
}
