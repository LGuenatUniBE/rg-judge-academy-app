import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { normKey, splitParagraphs } from '../pdf/codeText';

describe('official text rebuilt from the user PDF', () => {
  it('cuts paragraphs between anchors, across pages, ignoring the footer', () => {
    const pages = ['Rhythmic Gymnastics – 2025 - 2028 Code of Points Page 1 / 235\n2. T IMING\n2.1. The timing starts\nwith the first movement.', '2.2. The timing stops when\nthe gymnast is still.'];
    const anchors = [
      { id: 'A.2', page: 1, anchor: normKey('2 TIMING') },
      { id: 'A.2.1', page: 1, anchor: normKey('2.1 The timing starts') },
      { id: 'A.2.2', page: 2, anchor: normKey('2.2 The timing stops') },
    ];
    const m = splitParagraphs(pages, anchors);
    expect(m.get('A.2')).toBe('2. T IMING');
    expect(m.get('A.2.1')).toContain('with the first movement.');
    expect(m.get('A.2.2')).toBe('2.2. The timing stops when\nthe gymnast is still.');
  });
  it('the shipped bundle contains no official paragraph text', () => {
    const b = JSON.parse(readFileSync('public/content/bundle.json', 'utf8'));
    for (const p of b.paragraphs) { expect(p.text).toBeUndefined(); expect(p.anchor.length).toBeLessThanOrEqual(28); }
  });
  // Optional, local only: page texts dumped from the real PDF with pdf.js (RG_PAGES=path/to/pages.json)
  const pagesFile = process.env.RG_PAGES;
  it.runIf(!!pagesFile && existsSync(pagesFile!))('finds all 1 296 paragraphs in the real PDF', () => {
    const pages = JSON.parse(readFileSync(pagesFile!, 'utf8'));
    const idx = JSON.parse(readFileSync('content-src/generated/paragraph-index.json', 'utf8'));
    expect(splitParagraphs(pages, idx).size).toBe(idx.length);
  });
});
