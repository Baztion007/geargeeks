import { describe, expect, test } from 'bun:test';
import { resolveHydratedRecords } from './server-content';

describe('resolveHydratedRecords', () => {
  test('uses server-fetched records during SSR and while client data is pending', () => {
    expect(resolveHydratedRecords(['stale'], ['fresh'], false, null)).toEqual(['fresh']);
  });
  test('uses live records after a successful client refresh, including an empty result', () => {
    expect(resolveHydratedRecords(['live'], ['server'], true, null)).toEqual(['live']);
    expect(resolveHydratedRecords([], ['server'], true, null)).toEqual([]);
  });
  test('preserves server records when the client refresh fails', () => {
    expect(resolveHydratedRecords(['stale'], ['server'], true, 'database unavailable')).toEqual(['server']);
  });
  test('falls back to store records when no server snapshot was supplied', () => {
    expect(resolveHydratedRecords(['bundled'], undefined, false, null)).toEqual(['bundled']);
  });
});
