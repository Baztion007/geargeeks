import { strict as assert } from 'node:assert';
import { RSS_FEED_PATH, RSS_FEED_URL } from './site-feeds';

assert.equal(RSS_FEED_PATH, '/feed.xml');
assert.equal(RSS_FEED_URL, 'https://geargeekz.ridgepix.workers.dev/feed.xml');
assert.equal(new URL(RSS_FEED_PATH, 'https://geargeekz.ridgepix.workers.dev').toString(), RSS_FEED_URL);

console.log('RSS feed discovery tests passed.');
