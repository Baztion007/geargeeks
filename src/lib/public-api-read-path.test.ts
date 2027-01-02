import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const routes = [
  'src/app/api/products/route.ts',
  'src/app/api/categories/route.ts',
  'src/app/api/brands/route.ts',
  'src/app/api/blog/route.ts',
];

function publicGetSource(path: string): string {
  const source = readFileSync(path, 'utf8');
  const getStart = source.indexOf('export async function GET(');
  const postStart = source.indexOf('export async function POST(', getStart);
  expect(getStart).toBeGreaterThanOrEqual(0);
  expect(postStart).toBeGreaterThan(getStart);
  return source.slice(getStart, postStart);
}

describe('public catalogue API read-only boundary', () => {
  for (const path of routes) {
    test(`${path} GET does not seed or mutate schema`, () => {
      const get = publicGetSource(path);
      expect(get).not.toContain('ensureSeeded(');
      expect(get).not.toContain('ensureBlogTable(');
      expect(get).not.toMatch(/\$executeRaw(?:Unsafe)?\s*\(/);
      expect(get).not.toMatch(/\.create\s*\(/);
      expect(get).not.toMatch(/\.update\s*\(/);
      expect(get).not.toMatch(/\.delete\s*\(/);
    });
  }
});

test('blog schema maintenance remains outside the public GET handler', () => {
  const source = readFileSync('src/app/api/blog/route.ts', 'utf8');
  const postStart = source.indexOf('export async function POST(');
  expect(postStart).toBeGreaterThan(0);
  expect(source.slice(postStart)).toContain('ensureBlogTable()');
});
