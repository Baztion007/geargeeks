import { describe, expect, test } from 'bun:test';
import { createSeoDescription, createSeoTitle } from './seo-metadata';

describe('SEO metadata normalization', () => {
  test('removes an existing site suffix before Next applies its title template', () => {
    expect(createSeoTitle('Brands & Manufacturers | GearGeekz')).toBe('Brands & Manufacturers');
    expect(createSeoTitle('Site Directory | GearGeekz | GearGeekz')).toBe('Site Directory');
  });
  test('keeps the rendered title within 60 characters including the root suffix', () => {
    const title = createSeoTitle('Anker Laptop Power Bank, 25,000mAh Travel Essential');
    expect((title + ' | GearGeekz').length).toBeLessThanOrEqual(60);
    expect(title).toBe('Anker Laptop Power Bank, 25,000mAh Travel');
  });
  test('extends short descriptions with relevant context', () => {
    const description = createSeoDescription('Speakers, headphones, microphones, and sound systems');
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).toContain('practical buying guidance');
  });
  test('trims long descriptions at a word boundary without exceeding the limit', () => {
    const description = createSeoDescription('The Monos Carry-On Plus combines Japanese-inspired design with a durable polycarbonate shell, antibacterial interior, and a slightly larger capacity for longer trips.');
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description.endsWith(' ')).toBe(false);
  });
  test('normalizes whitespace and never emits an empty description', () => {
    expect(createSeoDescription('  Useful gear   for travel.  ')).toContain('Useful gear for travel.');
  });
});
