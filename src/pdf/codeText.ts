/**
 * The official text of the Code is NOT shipped (FIG copyright). It is rebuilt on the device from the
 * user's own PDF: the bundle only holds, for each paragraph, its page and a short "anchor"
 * (normalised first characters). We locate each anchor in the page text and cut until the next one.
 */
export interface Anchor { id: string; page: number; anchor: string }

const FOOT = /Rhythmic Gymnastics\s*[–-]\s*2025\s*-\s*2028\s*Code of Points\s*|Page\s*\d+\s*\/\s*23\d/g;

/** Normalised form used for anchors: lowercase letters and digits only. */
export const normKey = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Build a normalised string plus, for each normalised char, its index in the original text. */
function indexed(text: string) {
  let n = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const k = normKey(text[i]);
    for (const ch of k) { n += ch; map.push(i); }
  }
  return { n, map };
}

/** pages[i] = text of PDF page i+1. Returns id → official text. Paragraphs not found are omitted. */
export function splitParagraphs(pages: string[], anchors: Anchor[]): Map<string, string> {
  const byPage = new Map<number, Anchor[]>();
  for (const a of anchors) byPage.set(a.page, [...(byPage.get(a.page) ?? []), a]);
  // one continuous text for the whole document, remembering where each page starts
  let full = '';
  const pageStart: number[] = [];
  pages.forEach((t, i) => { pageStart[i + 1] = full.length; full += t.replace(FOOT, ' ') + '\n'; });
  const { n, map } = indexed(full);
  const nPageStart = (p: number) => { const o = pageStart[p] ?? full.length; let lo = 0, hi = map.length; while (lo < hi) { const m = (lo + hi) >> 1; if (map[m] < o) lo = m + 1; else hi = m; } return lo; };
  // locate anchors in document order, each search starting at its page (or after the previous anchor)
  const found: { id: string; at: number }[] = [];
  let cursor = 0;
  for (const a of anchors) {
    const from = Math.max(cursor, nPageStart(a.page));
    const limit = nPageStart(a.page + 2);
    const at = n.indexOf(a.anchor, from);
    if (at >= 0 && at < limit) { found.push({ id: a.id, at }); cursor = at + 1; }
  }
  const out = new Map<string, string>();
  found.forEach((f, i) => {
    const start = map[f.at];
    const end = i + 1 < found.length ? map[found[i + 1].at] : full.length;
    out.set(f.id, full.slice(start, end).replace(/[ \t]+/g, ' ').replace(/ ([,;:)’])/g, '$1').replace(/([(’]) /g, '$1').replace(/ \n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
  });
  return out;
}
