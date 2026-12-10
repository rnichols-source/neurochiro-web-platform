/**
 * Turns whatever Google link a doctor saved in `google_reviews_url` into a link
 * that opens the reviews of that Google listing.
 *
 * Google's own Places API documents this "read reviews" link format:
 *   https://www.google.com/maps/place//data=!4m4!3m3!1s<feature id>!9m1!1b1
 * where <feature id> is "0x<cell>:0x<cid>". On phones this opens the "All reviews"
 * list. A Google CID alone also works, written as "0x0:0x<cid>".
 *
 * If the saved link has no Google ID in it (short share links, plain searches,
 * street-address pins), the saved link is returned unchanged.
 */

const FID = "(0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16})";

export function googleReviewsReadUrl(featureId: string): string {
  return `https://www.google.com/maps/place//data=!4m4!3m3!1s${featureId}!9m1!1b1`;
}

/** Decode base64 / base64url into bytes without relying on Node's Buffer (works in the browser too). */
function decodeBase64(input: string): Uint8Array | null {
  try {
    const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function readUInt64LE(bytes: Uint8Array, offset: number): bigint {
  let v = BigInt(0);
  for (let i = 7; i >= 0; i--) v = (v * BigInt(256)) | BigInt(bytes[offset + i]);
  return v;
}

function cidToFeatureId(cid: string): string | null {
  try {
    return `0x0:0x${BigInt(cid).toString(16)}`;
  } catch {
    return null;
  }
}

/** Decode a Google Place ID (starts with "ChIJ") into a feature id. */
export function placeIdToFeatureId(placeId: string): string | null {
  const raw = decodeBase64(placeId);
  // Layout: 0x0a 0x12 0x09 <8 bytes LE> 0x11 <8 bytes LE>
  if (!raw || raw.length < 20 || raw[0] !== 0x0a || raw[2] !== 0x09 || raw[11] !== 0x11) return null;
  const a = readUInt64LE(raw, 3);
  const b = readUInt64LE(raw, 12);
  return `0x${a.toString(16)}:0x${b.toString(16)}`;
}

/** Decode a Google "g.page/r/<code>" short code into a CID. */
function gpageCodeToCid(code: string): string | null {
  const raw = decodeBase64(code);
  // Layout: 0x09 <8 bytes LE cid> ...
  if (!raw || raw.length < 9 || raw[0] !== 0x09) return null;
  return readUInt64LE(raw, 1).toString();
}

export function extractGoogleFeatureId(savedUrl: string): string | null {
  let url = savedUrl;
  try {
    url = decodeURIComponent(savedUrl);
  } catch {
    /* keep original */
  }

  // 1. Feature id written in the link: !1s0x..:0x.., #lrd=0x..:0x.., ftid=0x..:0x..
  const fid =
    url.match(new RegExp("!1s" + FID, "i")) ||
    url.match(new RegExp("#lrd=" + FID, "i")) ||
    url.match(new RegExp("ftid=" + FID, "i"));
  if (fid) return fid[1].toLowerCase();

  // 2. Place ID: place_id:ChIJ..., query_place_id=ChIJ..., ?placeid=ChIJ...
  const pid = url.match(/(?:place_id:|query_place_id=|[?&]placeid=)(ChI[\w-]+)/i);
  if (pid) {
    const f = placeIdToFeatureId(pid[1]);
    if (f) return f;
  }

  // 3. CID: ?cid=123..., maps.google.com/?cid=123...
  const cid = url.match(/[?&]cid=(\d{6,})/);
  if (cid) {
    const f = cidToFeatureId(cid[1]);
    if (f) return f;
  }

  // 4. Business Profile review link: g.page/r/<code>[/review]
  const gpage = url.match(/g\.page\/r\/([\w-]+)/i);
  if (gpage) {
    const c = gpageCodeToCid(gpage[1]);
    const f = c ? cidToFeatureId(c) : null;
    if (f) return f;
  }

  return null;
}

/**
 * Returns the link the "Read patient reviews on Google" button should use.
 * Falls back to the saved link when no Google ID can be read from it.
 */
export function toGoogleReviewsLink(savedUrl: string | null | undefined): string | null {
  if (!savedUrl) return null;
  const trimmed = savedUrl.trim();
  if (!trimmed) return null;
  const fid = extractGoogleFeatureId(trimmed);
  return fid ? googleReviewsReadUrl(fid) : trimmed;
}
