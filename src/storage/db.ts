import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Card } from 'ts-fsrs';
import type { Flashcard, Skill } from '../domain/types';

/** Persistent user data. Everything stays on the device (no account, no server). */
export interface Attempt {
  id?: number;
  ts: number;
  itemId: string; // question id, generated question id, or flashcard id
  kind: 'question' | 'flashcard' | 'simulation';
  module: string;
  submodule: string;
  level: number;
  skill: Skill;
  ruleIds: string[];
  correct: boolean;
  ms: number;
  mode: 'lesson' | 'practice' | 'exam' | 'review' | 'daily' | 'placement' | 'simulator';
  given?: string;
}
export interface SessionLog { id?: number; start: number; end: number; mode: Attempt['mode']; items: number; correct: number; module?: string; seconds: number; summary?: unknown }
export interface CardState { id: string; card: Card; suspended?: boolean; lapses?: number; inErrorDeck?: boolean; updated: number }
export interface Note { ruleId: string; text: string; updated: number }

interface Schema extends DBSchema {
  kv: { key: string; value: unknown };
  cards: { key: string; value: CardState };
  attempts: { key: number; value: Attempt; indexes: { ts: number; itemId: string } };
  sessions: { key: number; value: SessionLog; indexes: { start: number } };
  favorites: { key: string; value: { id: string; type: 'rule' | 'paragraph' | 'db'; added: number } };
  notes: { key: string; value: Note };
  customCards: { key: string; value: Flashcard };
  lessonsSeen: { key: string; value: { id: string; ts: number; completed: boolean } };
  blobs: { key: string; value: Blob };
}

let dbp: Promise<IDBPDatabase<Schema>> | null = null;
export function db() {
  if (!dbp) {
    dbp = openDB<Schema>('rg-judge-academy', 1, {
      upgrade(d) {
        d.createObjectStore('kv');
        d.createObjectStore('cards', { keyPath: 'id' });
        const a = d.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
        a.createIndex('ts', 'ts');
        a.createIndex('itemId', 'itemId');
        const s = d.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
        s.createIndex('start', 'start');
        d.createObjectStore('favorites', { keyPath: 'id' });
        d.createObjectStore('notes', { keyPath: 'ruleId' });
        d.createObjectStore('customCards', { keyPath: 'id' });
        d.createObjectStore('lessonsSeen', { keyPath: 'id' });
        d.createObjectStore('blobs');
      },
    });
    // ask the browser to keep data (iOS may still evict after long inactivity; export is the safety net)
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  }
  return dbp;
}

export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  const v = await (await db()).get('kv', key);
  return (v as T) ?? fallback;
}
export async function kvSet(key: string, value: unknown) {
  await (await db()).put('kv', value, key);
}

export const EXPORT_STORES = ['kv', 'cards', 'attempts', 'sessions', 'favorites', 'notes', 'customCards', 'lessonsSeen'] as const;

/** Export all progress as JSON (the PDF blob is excluded on purpose). */
export async function exportProgress() {
  const d = await db();
  const out: Record<string, unknown> = { app: 'rg-judge-academy', format: 1, exportedAt: new Date().toISOString() };
  for (const s of EXPORT_STORES) {
    if (s === 'kv') {
      const keys = await d.getAllKeys('kv');
      const vals = await d.getAll('kv');
      out.kv = keys.map((k, i) => [k, vals[i]]).filter(([k]) => k !== 'pdfInfo'); // the PDF stays on its device
    } else out[s] = await d.getAll(s);
  }
  return out;
}

export async function importProgress(data: any, { replace = true } = {}) {
  if (!data || data.app !== 'rg-judge-academy') throw new Error('Fichier non reconnu : ce n’est pas une sauvegarde RG Judge Academy.');
  const d = await db();
  const tx = d.transaction([...EXPORT_STORES], 'readwrite');
  for (const s of EXPORT_STORES) {
    const store = tx.objectStore(s as any);
    const pdf = s === 'kv' ? await store.get('pdfInfo' as any) : undefined;
    if (replace) await store.clear();
    if (s === 'kv') {
      for (const [k, v] of data.kv ?? []) if (k !== 'pdfInfo') await (store as any).put(v, k);
      if (replace && pdf !== undefined) await (store as any).put(pdf, 'pdfInfo');
    }
    else for (const v of data[s] ?? []) {
      if (s === 'cards' && v.card) {
        v.card.due = new Date(v.card.due);
        if (v.card.last_review) v.card.last_review = new Date(v.card.last_review);
      }
      await (store as any).put(v);
    }
  }
  await tx.done;
}

export async function resetProgress() {
  const d = await db();
  const pdf = await d.get('kv', 'pdfInfo');
  for (const s of EXPORT_STORES) await d.clear(s as any);
  if (pdf !== undefined) await d.put('kv', pdf, 'pdfInfo'); // keep the imported PDF usable
}
