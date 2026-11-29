import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { t, type Lang } from '../i18n/i18n';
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

/** Content is fetched at runtime from /content/bundle[.de|.en].json (cached by the service worker for offline use). */
export const bundleFile = (lang: Lang) => (lang === 'fr' ? 'bundle.json' : `bundle.${lang}.json`);

export function ContentProvider({ children, lang }: { children: ReactNode; lang: Lang }) {
  const [b, setB] = useState<Indexed | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}content/${bundleFile(lang)}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((j) => setB(indexBundle(j)))
      .catch((e) => setErr(String(e)));
  }, [lang]);
  if (err) return <div className="boot">{t('Impossible de charger le contenu du Code ({err}). Reconnecte-toi une fois à Internet pour le télécharger.', { err })}</div>;
  if (!b) return <div className="boot"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" style={{ width: 150 }} /><div className="spinner" />{t('Chargement du Code…')}</div>;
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
    return `#${p.num} · p. ${p.page} · ${p.part === 'I' ? t('Individuel') : t('Ensembles')} ${p.chapter}`;
  }, [c]);
}
