import { describe, expect, test } from 'bun:test';
import { preferServerRecords } from './server-content';

describe('preferServerRecords', () => {
  test('uses the current route server snapshot even when the client store is already populated', () => {
    expect(preferServerRecords(['fresh server'], ['stale client'])).toEqual(['fresh server']);
  });
  test('preserves an intentionally empty server snapshot', () => {
    expect(preferServerRecords([], ['stale client'])).toEqual([]);
  });
  test('falls back to bundled or client records when no server snapshot exists', () => {
    expect(preferServerRecords(undefined, ['fallback'])).toEqual(['fallback']);
  });
});
