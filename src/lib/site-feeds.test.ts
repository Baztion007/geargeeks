import { strict as assert } from 'node:assert';
import { RSS_FEED_PATH, RSS_FEED_URL } from './site-feeds';
import { absoluteSiteUrl, SITE_URL } from './site-config';

assert.equal(RSS_FEED_PATH, '/feed.xml');
assert.equal(RSS_FEED_URL, absoluteSiteUrl(RSS_FEED_PATH));
assert.equal(new URL(RSS_FEED_PATH, SITE_URL).toString(), RSS_FEED_URL);
assert.equal(absoluteSiteUrl('/feed.xml', 'https://geargeekz.com'), 'https://geargeekz.com/feed.xml');
console.log('RSS feed discovery tests passed.');
