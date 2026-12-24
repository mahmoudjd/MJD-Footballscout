const DEFAULT_PLAYER_IMAGE = "/mjd-logo.png"
const TRANSFERMARKT_HOST = "img.a.transfermarkt.technology"
const WIKIMEDIA_HOSTS = ["upload.wikimedia.org", "thumb.wikimedia.org"]
const ALLOWED_REMOTE_HOSTS = new Set([
  ...WIKIMEDIA_HOSTS,
  "media.api-sports.io",
  "cdn.resfu.com",
  "www.playmakerstats.com",
  "www.besoccer.com",
  "img.besoccer.com",
])

function isAllowedRemoteImage(url: string) {
  try {
    const parsedUrl = new URL(url)
    if (parsedUrl.hostname === TRANSFERMARKT_HOST)
      return (
        parsedUrl.protocol === "https:" &&
        !parsedUrl.port &&
        parsedUrl.pathname.startsWith("/portrait/header/")
      )
    return parsedUrl.protocol === "https:" && ALLOWED_REMOTE_HOSTS.has(parsedUrl.hostname)
  } catch {
    return false
  }
}

export function isTransfermarktPortrait(value: string | null | undefined) {
  return getPlayerImageSrc(value).startsWith(`https://${TRANSFERMARKT_HOST}/portrait/header/`)
}

/** Full photos instead of portraits: they are cropped and need a visible credit. */
export function isWikimediaPhoto(value: string | null | undefined) {
  const src = getPlayerImageSrc(value)
  return WIKIMEDIA_HOSTS.some((host) => src.startsWith(`https://${host}/`))
}

export function getPlayerImageSrc(value: string | null | undefined) {
  const normalized = typeof value === "string" ? value.trim() : ""
  if (!normalized) {
    return DEFAULT_PLAYER_IMAGE
  }

  if (normalized.startsWith("/")) {
    return normalized
  }

  return isAllowedRemoteImage(normalized) ? normalized : DEFAULT_PLAYER_IMAGE
}
