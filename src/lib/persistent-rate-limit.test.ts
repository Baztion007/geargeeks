import { describe, expect, test } from 'bun:test';
import { getRateLimitDecision } from './persistent-rate-limit';
describe('persistent request rate-limit decisions', () => {
  test('allows requests up to the configured limit and blocks the next one', () => {
    expect(getRateLimitDecision(1, 3, 1000, 1000, 60000)).toEqual({ allowed: true, remaining: 2, retryAfterSeconds: 60 });
    expect(getRateLimitDecision(3, 3, 1000, 1000, 60000).allowed).toBe(true);
    expect(getRateLimitDecision(4, 3, 1000, 1000, 60000).allowed).toBe(false);
  });
  test('reports at least one second of retry time and rounds upward', () => {
    expect(getRateLimitDecision(4, 3, 1000, 60000, 60000).retryAfterSeconds).toBe(1);
    expect(getRateLimitDecision(4, 3, 1000, 59001, 60000).retryAfterSeconds).toBe(2);
  });
  test('clamps invalid policy values to safe defaults', () => {
    expect(getRateLimitDecision(1, Number.NaN, 1000, 1000, 60000)).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 60 });
  });
  test('handles a fresh window count after the caller resets an expired bucket', () => {
    expect(getRateLimitDecision(1, 5, 61000, 61000, 60000)).toEqual({ allowed: true, remaining: 4, retryAfterSeconds: 60 });
  });
});
