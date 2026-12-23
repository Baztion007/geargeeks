import { extractArticleSections } from './editorial-utils';

function assertEqual(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

const content = [
  'Introductory paragraph.',
  '**Choose a charger.** Compare output and ports.',
  'A supporting paragraph.',
  '**Check airline rules.** Review the operating carrier.',
  '**Pack safely.** Keep batteries protected.',
  '**Final checklist.** Recheck before departure.',
].join('\n\n');

assertEqual(
  extractArticleSections(content),
  [
    { id: 'section-1', title: 'Choose a charger.' },
    { id: 'section-3', title: 'Check airline rules.' },
    { id: 'section-4', title: 'Pack safely.' },
    { id: 'section-5', title: 'Final checklist.' },
  ],
  'extracts every real heading with its rendered paragraph ID',
);
assertEqual(extractArticleSections('No explicit headings here.'), [], 'returns no entries without headings');
assertEqual(extractArticleSections('**   **\n\n**Useful heading**'), [{id:'section-1',title:'Useful heading'}], 'ignores empty headings');
