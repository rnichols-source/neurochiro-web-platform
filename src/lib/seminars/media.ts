const HTTPS = /^https:\/\//i;

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!HTTPS.test(url)) return null;
  return url;
}

/** Public https gallery URLs stored on the seminar. Caps the strip so a bad row cannot flood the page. */
export function seminarGalleryUrls(seminar: { raw?: Record<string, unknown> | null }): string[] {
  const value = seminar.raw?.gallery_images;
  if (!Array.isArray(value)) return [];
  const urls: string[] = [];
  for (const item of value) {
    const url = httpsUrl(item);
    if (!url || urls.includes(url)) continue;
    urls.push(url);
    if (urls.length >= 12) break;
  }
  return urls;
}

/**
 * Host mark stored on the seminar's hosts list (logo or photo).
 * A directory headshot is not used here; that photo belongs on the doctor's profile.
 */
export function seminarHostLogoUrl(seminar: { hosts?: unknown; raw?: Record<string, unknown> | null }): string | null {
  const lists = [seminar.hosts, seminar.raw?.hosts];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (!entry || typeof entry !== "object") continue;
      const row = entry as Record<string, unknown>;
      for (const key of ["logo_url", "logo", "photo_url", "image_url"]) {
        const url = httpsUrl(row[key]);
        if (url) return url;
      }
    }
  }
  return null;
}
