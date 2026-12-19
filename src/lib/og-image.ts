/** Default social preview image. Served from /public with long-lived caching. */
export const SITE_ORIGIN = "https://www.neurochiro.co";

export const DEFAULT_OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Find a nervous system chiropractor near you",
} as const;

export const DEFAULT_OG_IMAGE_PATH = DEFAULT_OG_IMAGE.url;
