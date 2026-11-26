import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import { db, type CardState } from '../storage/db';

/**
 * Spaced repetition with FSRS (ts-fsrs). 4 grades map to the UI buttons:
 * À revoir = Again, Difficile = Hard, Correct = Good, Facile = Easy.
 */
const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9 }));
export const GRADES: { label: string; rating: Grade; tone: string }[] = [
  { label: 'À revoir', rating: Rating.Again, tone: 'bad' },
  { label: 'Difficile', rating: Rating.Hard, tone: 'warn' },
  { label: 'Correct', rating: Rating.Good, tone: 'ok' },
  { label: 'Facile', rating: Rating.Easy, tone: 'great' },
];

export function previewIntervals(card: Card | undefined, now = new Date()) {
  const c = card ?? createEmptyCard<Card>(now);
  const rec = scheduler.repeat(c, now);
  return GRADES.map((g) => ({ ...g, due: (rec as any)[g.rating].card.due as Date }));
}

export async function getCardState(id: string): Promise<CardState | undefined> {
  return (await db()).get('cards', id);
}

export async function review(id: string, rating: Grade, now = new Date()): Promise<CardState> {
  const d = await db();
  const prev = await d.get('cards', id);
  const card = prev?.card ?? createEmptyCard<Card>(now);
  const next = scheduler.next(card, now, rating).card;
  const st: CardState = {
    id, card: next, updated: now.getTime(),
    lapses: (prev?.lapses ?? 0) + (rating === Rating.Again ? 1 : 0),
    // errors feed the personal "à revoir" collection; a card leaves it after a good review that follows another review
    inErrorDeck: rating === Rating.Again ? true : !!prev?.inErrorDeck && !(rating >= Rating.Good && (prev?.card.reps ?? 0) >= 2),
  };
  await d.put('cards', st);
  return st;
}

/** Mark an item (question or card id) as failed: puts it in the error deck and makes it due now. */
export async function markError(id: string, now = new Date()) {
  const d = await db();
  const prev = await d.get('cards', id);
  const card = prev?.card ?? createEmptyCard<Card>(now);
  const next = scheduler.next(card, now, Rating.Again).card;
  await d.put('cards', { id, card: next, updated: now.getTime(), lapses: (prev?.lapses ?? 0) + 1, inErrorDeck: true });
}
export async function markSuccess(id: string, now = new Date()) {
  const d = await db();
  const prev = await d.get('cards', id);
  const card = prev?.card ?? createEmptyCard<Card>(now);
  const next = scheduler.next(card, now, Rating.Good).card;
  await d.put('cards', { id, card: next, updated: now.getTime(), lapses: prev?.lapses ?? 0, inErrorDeck: prev?.inErrorDeck && (prev?.card.reps ?? 0) < 2 ? true : false });
}

export async function allCardStates() {
  return (await db()).getAll('cards');
}
export const isDue = (s: CardState, now = new Date()) => !s.suspended && new Date(s.card.due).getTime() <= now.getTime();
