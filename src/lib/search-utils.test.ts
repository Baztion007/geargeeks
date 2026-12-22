import { describe, expect, test } from 'bun:test';
import { matchesSearchQuery } from './search-utils';

describe('matchesSearchQuery', () => {
  test('matches all query terms even when they appear in different fields', () => {
    expect(matchesSearchQuery('travel power bank', 'Travel accessories portable charging bank')).toBe(true);
  });

  test('does not depend on query word order', () => {
    expect(matchesSearchQuery('wireless headphones', 'Headphones with wireless connectivity')).toBe(true);
  });

  test('requires complete words instead of accidental substrings', () => {
    expect(matchesSearchQuery('desk', 'desktop accessories')).toBe(false);
  });

  test('normalizes accented characters', () => {
    expect(matchesSearchQuery('cafe', 'Café accessories')).toBe(true);
  });

  test('does not match an empty or punctuation-only query', () => {
    expect(matchesSearchQuery('   ', 'travel gear')).toBe(false);
    expect(matchesSearchQuery('---', 'travel gear')).toBe(false);
  });
});
