import { getBlogSourceBackfills } from './blog-source-backfill';

const backfills = getBlogSourceBackfills(
  [
    { slug: 'empty-sources', sources: '[]' },
    { slug: 'already-sourced', sources: [{ label: 'Existing', url: 'https://existing.example' }] },
    { slug: 'missing-static', sources: [] },
  ],
  [
    { slug: 'empty-sources', sources: [{ label: 'Manufacturer', url: 'https://manufacturer.example' }] },
    { slug: 'already-sourced', sources: [{ label: 'Replacement', url: 'https://replacement.example' }] },
    { slug: 'missing-static', sources: [] },
    { slug: 'not-in-database', sources: [{ label: 'Not inserted', url: 'https://unused.example' }] },
  ],
);
if (backfills.length !== 1 || backfills[0].slug !== 'empty-sources') {
  throw new Error('Only existing posts with empty sources should be backfilled.');
}
if (backfills[0].sources[0].label !== 'Manufacturer') throw new Error('Backfill should preserve static source records.');
console.log('Blog source backfill tests passed.');
