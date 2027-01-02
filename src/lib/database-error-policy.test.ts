import { describe, expect, test } from 'bun:test';
import { isMissingOrderByColumnError } from './database-error-policy';

describe('database error policy', () => {
  test('recognizes missing sort-column schema drift', () => {
    expect(isMissingOrderByColumnError(new Error('no such column: publishedAt'))).toBe(true);
    expect(isMissingOrderByColumnError(new Error('column Product.publishedAt does not exist'))).toBe(true);
  });
  test('does not retry network, auth, or generic query failures as schema drift', () => {
    expect(isMissingOrderByColumnError(new Error('fetch failed'))).toBe(false);
    expect(isMissingOrderByColumnError(new Error('401 Unauthorized'))).toBe(false);
    expect(isMissingOrderByColumnError(new Error('database is locked'))).toBe(false);
    expect(isMissingOrderByColumnError('timeout')).toBe(false);
  });
});
