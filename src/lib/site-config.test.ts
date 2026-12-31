import { strict as assert } from 'node:assert';
import { absoluteSiteUrl, DEFAULT_SITE_URL, normalizeSiteUrl } from './site-config';

assert.equal(normalizeSiteUrl('https://geargeekz.com/'), 'https://geargeekz.com');
assert.equal(normalizeSiteUrl(' https://www.example.com '), 'https://www.example.com');
for (const invalid of ['http://example.com', 'https://user:pass@example.com', 'https://example.com/path', 'https://example.com/?q=1', 'javascript:alert(1)', 'not a url']) {
  assert.equal(normalizeSiteUrl(invalid), DEFAULT_SITE_URL, 'Invalid canonical origins must safely fall back.');
}
assert.equal(absoluteSiteUrl('/products/example', 'https://geargeekz.com'), 'https://geargeekz.com/products/example');
assert.equal(absoluteSiteUrl('/', 'https://geargeekz.com'), 'https://geargeekz.com/');
for (const unsafe of ['//attacker.example/path', '/products/item?utm_source=x', '/products/item#reviews', '/products/%2Fadmin', '/products/%2e%2e/admin', '/bad\\path']) {
  assert.throws(() => absoluteSiteUrl(unsafe, 'https://geargeekz.com'));
}
console.log('Canonical site origin tests passed.');
