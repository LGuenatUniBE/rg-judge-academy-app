import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ContentBundle, DbElement, OfficialParagraph, Question, Rule } from '../domain/types';

interface Indexed extends ContentBundle {
  ruleById: Map<string, Rule & { pages?: number[] }>;
  paraById: Map<string, OfficialParagraph>;
  dbByCode: Map<string, DbElement>;
  questionById: Map<string, Question>;
}
const Ctx = createContext<Indexed | null>(null);

export function indexBundle(b: ContentBundle): Indexed {
  return {
    ...b,
    ruleById: new Map(b.rules.map((r) => [r.id, r])),
    paraById: new Map(b.paragraphs.map((p) => [p.id, p])),
    dbByCode: new Map(b.db.map((d) => [d.code, d])),
    questionById: new Map(b.questions.map((q) => [q.id, q])),
  };
}

/** Content is fetched at runtime from /content/bundle.json (cached by the service worker for offline use). */
export function ContentProvider({ children }: { children: ReactNode }) {
  const [b, setB] = useState<Indexed | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}content/bundle.json`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => setB(indexBundle(j)))
      .catch((e) => setErr(String(e)));
  }, []);
  if (err) return <div className="boot">Impossible de charger le contenu du Code ({err}). Reconnecte-toi une fois à Internet pour le télécharger.</div>;
  if (!b) return <div className="boot"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" style={{ width: 150 }} /><div className="spinner" />Chargement du Code…</div>;
  return <Ctx.Provider value={b}>{children}</Ctx.Provider>;
}

export function useContent() {
  const c = useContext(Ctx);
  if (!c) throw new Error('ContentProvider manquant');
  return c;
}

/** Official reference label: "#7.2 · p. 12 (Individuel)" */
export function useRef_() {
  const c = useContent();
  return useMemo(() => (pid: string) => {
    const p = c.paraById.get(pid);
    if (!p) return pid;
    return `#${p.num} · p. ${p.page} · ${p.part === 'I' ? 'Individuel' : 'Ensembles'} ${p.chapter}`;
  }, [c]);
}
