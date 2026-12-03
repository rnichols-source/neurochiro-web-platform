/**
 * The retired WordPress site (neurochirodirectory.com) now points at this project.
 * Every request on that host is sent permanently to neurochiro.co.
 *
 * The old doctor listings do not match who is on neurochiro.co, so profile and
 * listing URLs go to the main doctor search page instead of a person's profile.
 * Destinations carry no tracking parameters.
 */
export const LEGACY_DIRECTORY_HOST = '(www\\.)?neurochirodirectory\\.com';
export const LEGACY_DIRECTORY_TARGET = 'https://www.neurochiro.co';

const has = [{ type: 'host' as const, value: LEGACY_DIRECTORY_HOST }];

type LegacyRule = {
  source: string;
  destination: string;
  permanent: true;
  has: typeof has;
};

function rule(source: string, destination: string): LegacyRule {
  return { source, destination: `${LEGACY_DIRECTORY_TARGET}${destination}`, permanent: true, has };
}

/**
 * Order matters: the specific pages come first and the catch-all is last.
 * `/.well-known` is left alone so certificate checks keep working.
 */
export const LEGACY_DIRECTORY_REDIRECTS: LegacyRule[] = [
  rule('/about', '/about'),
  rule('/contact', '/contact'),
  rule('/apply', '/pro'),
  rule('/privacy-policy', '/privacy'),
  rule('/terms-of-service', '/terms'),
  rule('/map', '/directory'),
  rule('/directory', '/directory'),
  rule('/directory/:path*', '/directory'),
  rule('/:path((?!\\.well-known(?:/|$)).*)', '/'),
];
