const commonsPhoto = /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//;

/**
 * JSON replacer: only photos from Wikimedia Commons have a licence that lets us
 * show them. The apps draw the initials for all other players.
 */
export function licensedPhotosOnly(key: string, value: unknown) {
    return key === "image" && typeof value === "string" && !commonsPhoto.test(value) ? "" : value;
}
