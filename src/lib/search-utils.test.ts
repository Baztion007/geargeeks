import { matchesSearchQuery } from './search-utils';

function assertEqual(actual: boolean, expected: boolean, description: string): void {
  if (actual !== expected) {
    throw new Error(`Search test failed: ${description}. Expected ${expected}, received ${actual}.`);
  }
}

const cases: Array<{ query: string; text: string; expected: boolean; description: string }> = [
  {
    query: 'travel power bank',
    text: 'Travel accessories portable power bank',
    expected: true,
    description: 'matches all query terms across searchable text',
  },
  {
    query: 'wireless headphones',
    text: 'Headphones with wireless connectivity',
    expected: true,
    description: 'does not depend on query word order',
  },
  {
    query: 'desk',
    text: 'desktop accessories',
    expected: false,
    description: 'requires complete words rather than accidental substrings',
  },
  {
    query: 'cafe',
    text: 'Café accessories',
    expected: true,
    description: 'normalizes accented characters',
  },
  {
    query: '   ',
    text: 'travel gear',
    expected: false,
    description: 'rejects empty queries',
  },
  {
    query: '---',
    text: 'travel gear',
    expected: false,
    description: 'rejects punctuation-only queries',
  },
];

for (const testCase of cases) {
  assertEqual(
    matchesSearchQuery(testCase.query, testCase.text),
    testCase.expected,
    testCase.description,
  );
}

console.log(`Passed ${cases.length} search matching checks.`);
