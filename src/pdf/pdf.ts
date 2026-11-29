/**
 * The official PDF is NOT shipped with the app (FIG copyright). The user imports her own copy once;
 * it is stored locally in IndexedDB and rendered with pdf.js, offline. Official figures (DB table cells)
 * are cropped at runtime from that local copy using the coordinates extracted at build time.
 */
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { t } from '../i18n/i18n';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { db, kvGet, kvSet } from '../storage/db';
import { splitParagraphs, type Anchor } from './codeText';

// pdf.js is loaded lazily (separate chunk): the app starts fast; it is precached for offline use.
let libP: Promise<typeof import('pdfjs-dist/legacy/build/pdf.mjs')> | null = null;
function lib() {
  if (!libP) libP = import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = workerUrl; return m; });
  return libP;
}

let docP: Promise<PDFDocumentProxy | null> | null = null;
const listeners = new Set<() => void>();
export const onPdfChange = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };

export async function pdfInfo() {
  return kvGet<{ name: string; pages: number; size: number; added: number } | null>('pdfInfo', null);
}

export async function importPdf(file: File, expectedPages: number) {
  const buf = await file.arrayBuffer();
  const doc = await (await lib()).getDocument({ data: buf.slice(0) }).promise;
  const pages = doc.numPages;
  const warning = pages !== expectedPages ? t('Ce PDF a {n} pages, l’édition attendue en a {e}. Les renvois de pages et les figures risquent d’être décalés.', { n: pages, e: expectedPages }) : null;
  await (await db()).put('blobs', new Blob([buf], { type: 'application/pdf' }), 'pdf');
  await kvSet('pdfInfo', { name: file.name, pages, size: file.size, added: Date.now() });
  docP = Promise.resolve(doc);
  cropCache.clear();
  await (await db()).delete('blobs', 'codeText');
  textP = null;
  listeners.forEach((f) => f());
  return { pages, warning };
}

export async function removePdf() {
  await (await db()).delete('blobs', 'pdf');
  await kvSet('pdfInfo', null);
  await (await db()).delete('blobs', 'codeText');
  textP = null;
  docP = Promise.resolve(null);
  cropCache.clear();
  listeners.forEach((f) => f());
}

export function getDoc() {
  if (!docP) {
    docP = (async () => {
      const blob = await (await db()).get('blobs', 'pdf');
      if (!blob) return null;
      return (await lib()).getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    })();
  }
  return docP;
}

const cropCache = new Map<string, string>();

/** Render a page (or a bbox in PDF points, top-left origin) to an object URL. */
export async function renderCrop(page: number, bbox?: [number, number, number, number], opts: { scale?: number; hideBadge?: boolean } = {}) {
  const key = `${page}:${bbox?.join(',') ?? 'full'}:${opts.scale ?? 2}:${opts.hideBadge ? 1 : 0}`;
  const hit = cropCache.get(key);
  if (hit) return hit;
  const doc = await getDoc();
  if (!doc) return null;
  const p = await doc.getPage(page);
  const scale = opts.scale ?? 2;
  const vp = p.getViewport({ scale });
  const full = document.createElement('canvas');
  full.width = Math.ceil(vp.width); full.height = Math.ceil(vp.height);
  await p.render({ canvasContext: full.getContext('2d')!, viewport: vp }).promise;
  let out = full;
  if (bbox) {
    const [x0, y0raw, x1, y1] = bbox;
    const y0 = opts.hideBadge ? y0raw + 14 : y0raw; // the black code badge sits at the top of the cell
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * scale); c.height = Math.ceil((y1 - y0) * scale);
    c.getContext('2d')!.drawImage(full, x0 * scale, y0 * scale, c.width, c.height, 0, 0, c.width, c.height);
    out = c;
  }
  const blob: Blob = await new Promise((res) => out.toBlob((b) => res(b!), 'image/png'));
  const url = URL.createObjectURL(blob);
  cropCache.set(key, url);
  return url;
}

/**
 * Official text of every paragraph, rebuilt from the user's PDF (never shipped with the app).
 * Computed once after import (a few seconds), then cached in IndexedDB.
 */
let textP: Promise<Map<string, string> | null> | null = null;
export function officialTexts(anchors: Anchor[]): Promise<Map<string, string> | null> {
  if (!textP) {
    textP = (async () => {
      const d = await db();
      const cached = await d.get('blobs', 'codeText');
      if (cached) return new Map(Object.entries(JSON.parse(await cached.text())) as [string, string][]);
      const doc = await getDoc();
      if (!doc) return null;
      const pages: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const tc = await (await doc.getPage(i)).getTextContent();
        pages.push(tc.items.map((it: any) => (it.str ?? '') + (it.hasEOL ? '\n' : ' ')).join(''));
      }
      const m = splitParagraphs(pages, anchors);
      await d.put('blobs', new Blob([JSON.stringify(Object.fromEntries(m))], { type: 'application/json' }), 'codeText');
      return m;
    })().catch(() => { textP = null; return null; });
  }
  return textP;
}
