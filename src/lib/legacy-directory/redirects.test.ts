import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
// next ships no types for its bundled path-to-regexp; it is the matcher next.config redirects use.
// @ts-expect-error TS7016
import pathToRegexp from 'next/dist/compiled/path-to-regexp/index.js';
import { LEGACY_DIRECTORY_HOST, LEGACY_DIRECTORY_REDIRECTS } from './redirects.ts';

const { match } = pathToRegexp as unknown as { match: (source: string) => (path: string) => unknown };

function resolve(path: string): string | null {
  for (const rule of LEGACY_DIRECTORY_REDIRECTS) {
    if (match(rule.source)(path)) return rule.destination;
  }
  return null;
}

describe('legacy directory redirects', () => {
  it('are all permanent, host-conditional and send to https://www.neurochiro.co without tracking params', () => {
    assert.ok(LEGACY_DIRECTORY_REDIRECTS.length > 0);
    const hostRe = new RegExp(`^${LEGACY_DIRECTORY_HOST}$`);
    for (const rule of LEGACY_DIRECTORY_REDIRECTS) {
      assert.equal(rule.permanent, true);
      assert.equal(rule.has.length, 1);
      assert.equal(rule.has[0].type, 'host');
      assert.ok(rule.destination.startsWith('https://www.neurochiro.co/'));
      assert.doesNotMatch(rule.destination, /[?&]|utm_/);
    }
    assert.ok(hostRe.test('neurochirodirectory.com'));
    assert.ok(hostRe.test('www.neurochirodirectory.com'));
    assert.equal(hostRe.test('neurochiro.co'), false);
    assert.equal(hostRe.test('www.neurochiro.co'), false);
    assert.equal(hostRe.test('evilneurochirodirectory.com'), false);
  });

  it('sends doctor profiles and listings to the main doctor search page', () => {
    for (const path of ['/directory', '/directory/dr-alex-lee', '/directory/andrew-burd', '/directory/a/b', '/map']) {
      assert.equal(resolve(path), 'https://www.neurochiro.co/directory', path);
    }
  });

  it('maps the obvious page equivalents', () => {
    assert.equal(resolve('/about'), 'https://www.neurochiro.co/about');
    assert.equal(resolve('/contact'), 'https://www.neurochiro.co/contact');
    assert.equal(resolve('/apply'), 'https://www.neurochiro.co/pro');
    assert.equal(resolve('/privacy-policy'), 'https://www.neurochiro.co/privacy');
    assert.equal(resolve('/terms-of-service'), 'https://www.neurochiro.co/terms');
  });

  it('sends everything else, including the home page, to the home page', () => {
    for (const path of ['/', '/faqs', '/cookie-policy', '/accessibility-statement', '/sitemap_index.xml', '/wp-content/uploads/a.png', '/robots.txt', '/anything/else']) {
      assert.equal(resolve(path), 'https://www.neurochiro.co/', path);
    }
  });

  it('leaves /.well-known for certificate checks', () => {
    assert.equal(resolve('/.well-known/acme-challenge/token'), null);
    assert.equal(resolve('/.well-known'), null);
    assert.equal(resolve('/.well-known-other'), 'https://www.neurochiro.co/');
  });
});
