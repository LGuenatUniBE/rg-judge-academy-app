import { useEffect, useMemo, useState } from 'react';
import { t } from '../i18n/i18n';
import { useSearchParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Empty, OfficialFigure, Page, Segmented } from '../ui/kit';
import { Visual } from '../visual/Figure';
import { GRADES, allCardStates, isDue, previewIntervals, review } from '../learning/srs';
import { db, type CardState } from '../storage/db';
import type { Flashcard, Question } from '../domain/types';
import { Runner } from '../ui/Runner';
import { savedQuestion, touchDay } from '../storage/progress';

type Filter = 'due' | 'new' | 'errors' | 'all';

export function Review() {
  const c = useContent();
  const [sp] = useSearchParams();
  const [tab, setTab] = useState<'cards' | 'errors'>(sp.get('tab') === 'errors' ? 'errors' : 'cards');
  const [states, setStates] = useState<Map<string, CardState>>(new Map());
  const [custom, setCustom] = useState<Flashcard[]>([]);
  const [mod, setMod] = useState(sp.get('module') ?? '');
  const [kind, setKind] = useState('');
  const [lvl, setLvl] = useState(0);
  const [sub, setSub] = useState(sp.get('submodule') ?? '');
  const [filter, setFilter] = useState<Filter>(sp.get('submodule') ? 'all' : 'due');
  const [written, setWritten] = useState(false);
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const reload = () => allCardStates().then((s) => setStates(new Map(s.map((x) => [x.id, x]))));
  useEffect(() => { reload(); db().then((d) => d.getAll('customCards')).then(setCustom); }, []);

  const all = useMemo(() => [...c.flashcards, ...custom], [c, custom]);
  const filtered = all.filter((f) => (!mod || f.module === mod) && (!sub || f.submodule === sub) && (!kind || f.kind === kind) && (!lvl || f.level === lvl) && (() => {
    const s = states.get(f.id);
    if (filter === 'due') return s ? isDue(s) : false;
    if (filter === 'new') return !s;
    if (filter === 'errors') return !!s?.inErrorDeck;
    return true;
  })());
  const dueCount = all.filter((f) => { const s = states.get(f.id); return s && isDue(s); }).length;
  const newCount = all.filter((f) => !states.get(f.id)).length;

  if (tab === 'errors') return <Page title={t('Réviser')} subtitle={t('Ma collection d’erreurs')}><Tabs tab={tab} setTab={setTab} /><ErrorDeck states={[...states.values()]} /></Page>;
  if (queue) return <Page title={t('Flashcards')} back><Session queue={queue} written={written} onEnd={() => { setQueue(null); reload(); }} states={states} /></Page>;
  return (
    <Page title={t('Réviser')} subtitle={t('{d} carte(s) à revoir aujourd’hui · {n} nouvelles', { d: dueCount, n: newCount })}>
      <Tabs tab={tab} setTab={setTab} />
      <Card>
        <div className="filters">
          <label>{t('Catégorie')}<select value={mod} onChange={(e) => { setMod(e.target.value); setSub(''); }}><option value="">{t('Toutes')}</option>{c.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
          {mod && <label>{t('Chapitre')}<select value={sub} onChange={(e) => setSub(e.target.value)}><option value="">{t('Tous')}</option>{c.modules.find((m) => m.id === mod)?.submodules.map((sm) => <option key={sm.id} value={sm.id}>{sm.title}</option>)}</select></label>}
          <label>{t('Type')}<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="">{t('Tous')}</option>{[['definition', 'Définition'], ['value', 'Valeur'], ['figure', 'Figure officielle'], ['penalty', 'Pénalité'], ['rule', 'Règle'], ['custom', 'Mes cartes']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>
          <label>{t('Niveau')}<select value={lvl} onChange={(e) => setLvl(+e.target.value)}><option value={0}>{t('Tous')}</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
        <Segmented label={t('Maîtrise')} value={filter} onChange={setFilter} options={[{ v: 'due', l: t('À revoir') }, { v: 'new', l: t('Nouvelles') }, { v: 'errors', l: t('Erreurs') }, { v: 'all', l: t('Toutes') }]} />
        <label className="switch"><input type="checkbox" checked={written} onChange={(e) => setWritten(e.target.checked)} /> {t('Mode réponse écrite')}</label>
      </Card>
      {filtered.length ? (
        <button className="btn primary block" onClick={() => setQueue(filtered.slice(0, 30))}>{t('Commencer ({n} cartes)', { n: Math.min(30, filtered.length) })}</button>
      ) : <Empty>{filter === 'due' ? t('Aucune carte à revoir pour ces filtres. Choisis « Nouvelles » pour en apprendre.') : t('Aucune carte pour ces filtres.')}</Empty>}
      <p className="muted small">{t('Répétition espacée FSRS : « À revoir » fait revenir la carte vite, « Facile » l’espace beaucoup. Une carte n’est jamais considérée acquise après une seule réponse.')}</p>
    </Page>
  );
}

const Tabs = ({ tab, setTab }: { tab: 'cards' | 'errors'; setTab: (x: 'cards' | 'errors') => void }) => (
  <Segmented label={t('Section')} value={tab} onChange={setTab} options={[{ v: 'cards', l: t('Flashcards') }, { v: 'errors', l: t('Mes erreurs') }]} />
);

function Session({ queue, written, onEnd, states }: { queue: Flashcard[]; written: boolean; onEnd: () => void; states: Map<string, CardState> }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState('');
  const f = queue[i];
  if (!f) return <Card className="hero-result"><div className="big">✓</div><p>{t('Session terminée.')}</p><button className="btn primary" onClick={onEnd}>{t('Retour')}</button></Card>;
  const intervals = previewIntervals(states.get(f.id)?.card);
  const grade = async (r: (typeof GRADES)[number]['rating']) => { await review(f.id, r); await touchDay(); setFlipped(false); setTyped(''); setI(i + 1); };
  const fmt = (d: Date) => { const m = (d.getTime() - Date.now()) / 60000; return m < 60 ? `${Math.max(1, Math.round(m))} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} ${t('j')}`; };
  return (
    <div className="flash-wrap">
      <p className="muted small center">{i + 1}/{queue.length}</p>
      <div className={`flashcard ${flipped ? 'flipped' : ''}`}>
        <div className="face front">
          <p className="fc-front">{f.front}</p>
          {f.figure && <OfficialFigure page={f.figure.page} bbox={f.figure.bbox} hideBadge={f.kind === 'figure'} />}
          {f.visual && <Visual spec={f.visual} />}
          {written && !flipped && <input className="input" placeholder={t('Écris ta réponse puis retourne la carte')} value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={t('Réponse écrite')} />}
        </div>
        {flipped && (
          <div className="face back">
            {written && typed && <p className="small"><b>{t('Ta réponse :')}</b> {typed}</p>}
            <p className="fc-back">{f.back}</p>
            {f.explanation && <p className="small">{f.explanation}</p>}
            {f.exceptions?.map((x, k) => <p key={k} className="small warn-text">{t('Exception :')} {x}</p>)}
            {f.ruleIds.length > 0 && <p className="tiny muted">{t('Règle(s) :')} {f.ruleIds.join(', ')}</p>}
          </div>
        )}
      </div>
      {!flipped ? <button className="btn primary block" onClick={() => setFlipped(true)}>{t('Retourner la carte')}</button> : (
        <div className="grades">
          {intervals.map((g) => <button key={g.label} className={`btn grade g-${g.tone}`} onClick={() => grade(g.rating)}>{t(g.label)}<small>{fmt(g.due)}</small></button>)}
        </div>
      )}
    </div>
  );
}

function ErrorDeck({ states }: { states: CardState[] }) {
  const c = useContent();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    (async () => {
      const ids = states.filter((s) => s.inErrorDeck && s.id.startsWith('q:')).map((s) => s.id.slice(2));
      const out: Question[] = [];
      for (const id of ids) { const q = c.questionById.get(id) ?? (await savedQuestion(id)); if (q) out.push(q); }
      setQs(out);
    })();
  }, [states]);
  if (!qs) return <div className="spinner" />;
  if (!qs.length) return <Empty>{t('Aucune erreur enregistrée. Les questions ratées en entraînement, en leçon ou en examen arrivent ici automatiquement.')}</Empty>;
  if (run) return <Runner questions={qs} mode="practice" logMode="review" title={t('Mes erreurs')} />;
  return (
    <>
      <Card><p><b>{qs.length}</b> {t('question(s) ratée(s) à retravailler. Une question quitte la collection après plusieurs bonnes réponses espacées.')}</p></Card>
      <button className="btn primary block" onClick={() => setRun(true)}>{t('Réviser mes erreurs')}</button>
      {qs.slice(0, 20).map((q) => <Card key={q.id}><p className="small">{q.prompt}</p></Card>)}
    </>
  );
}
