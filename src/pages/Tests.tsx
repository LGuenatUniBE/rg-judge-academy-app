import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Page, Segmented } from '../ui/kit';
import { Runner } from '../ui/Runner';
import { buildSession, placementResult, placementTest, questionsForMinutes } from '../learning/plan';
import { allCardStates } from '../learning/srs';
import { getSettings, saveSettings, savedQuestion } from '../storage/progress';
import { useEffect } from 'react';
import type { Level, Question } from '../domain/types';

export function Tests() {
  const c = useContent();
  const nav = useNavigate();
  const [mod, setMod] = useState('');
  const [lvl, setLvl] = useState<Level | 0>(0);
  const [min, setMin] = useState(10);
  const [skill, setSkill] = useState('');
  const go = (mode: string, extra = '') => nav(`/tests/run?mode=${mode}&module=${mod}&level=${lvl}&n=${questionsForMinutes(min)}&skill=${skill}${extra}`);
  return (
    <Page title="Tests" subtitle="Entraînement avec correction immédiate, ou examens corrigés à la fin">
      <Card>
        <h3>Paramètres</h3>
        <div className="filters">
          <label>Catégorie<select value={mod} onChange={(e) => setMod(e.target.value)}><option value="">Toutes (mixte)</option>{c.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
          <label>Niveau<select value={lvl} onChange={(e) => setLvl(+e.target.value as Level)}><option value={0}>Tous</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Type<select value={skill} onChange={(e) => setSkill(e.target.value)}><option value="">Tous</option><option value="theory">Théorie</option><option value="visual">Visuel</option><option value="calc">Calcul</option><option value="situation">Mise en situation</option></select></label>
        </div>
        <Segmented label="Durée" value={min} onChange={setMin} options={[5, 10, 15, 20, 30].map((v) => ({ v, l: `${v} min` }))} />
      </Card>
      <div className="grid2">
        <button className="btn primary" onClick={() => go('practice')}>Entraînement</button>
        <button className="btn" onClick={() => go('exam', `&time=${min * 60}`)}>Test chronométré</button>
        <button className="btn" onClick={() => nav(`/tests/run?mode=exam&skill=visual&n=${questionsForMinutes(min)}`)}>Test visuel</button>
        <button className="btn" onClick={() => nav(`/tests/run?mode=exam&skill=calc&n=${questionsForMinutes(min)}`)}>Test de calcul</button>
        <button className="btn" onClick={() => nav(`/tests/run?mode=exam&n=40&time=2400&balanced=1&title=Examen%20blanc`)}>Examen blanc (40 q., 40 min)</button>
        <button className="btn" onClick={() => nav('/tests/run?mode=errors')}>Test ciblé sur mes erreurs</button>
        <Link className="btn" to="/tests/placement">Test de positionnement</Link>
      </div>
      <p className="muted small">En mode examen, les réponses ne sont révélées qu’à la fin. Les questions sont tirées aléatoirement d’une banque (questions rédigées + questions générées à partir des tableaux officiels et du moteur de calcul).</p>
    </Page>
  );
}

export function TestRun() {
  const c = useContent();
  const [sp] = useSearchParams();
  const mode = sp.get('mode') ?? 'practice';
  const [qs, setQs] = useState<Question[] | null>(null);
  useEffect(() => {
    if (mode === 'errors') {
      allCardStates().then(async (s) => {
        const out: Question[] = [];
        for (const x of s.filter((y) => y.inErrorDeck && y.id.startsWith('q:'))) { const q = c.questionById.get(x.id.slice(2)) ?? (await savedQuestion(x.id.slice(2))); if (q) out.push(q); }
        setQs(out.sort(() => Math.random() - 0.5).slice(0, 20));
      });
      return;
    }
    setQs(buildSession(c, { module: sp.get('module') || undefined, level: (+(sp.get('level') ?? 0) as Level) || 0, skill: sp.get('skill') || undefined, count: +(sp.get('n') ?? 10), balanced: sp.get('balanced') === '1' }));
  }, [sp.toString()]);
  const title = sp.get('title') ?? (mode === 'exam' ? 'Test' : mode === 'errors' ? 'Mes erreurs' : 'Entraînement');
  const time = sp.get('time') ? +sp.get('time')! : undefined;
  if (!qs) return <Page title={title} back><div className="spinner" /></Page>;
  return (
    <Page title={title} back="/tests" subtitle={mode === 'exam' ? 'Correction à la fin' : 'Correction immédiate'}>
      <Runner questions={qs} mode={mode === 'exam' ? 'exam' : 'practice'} logMode={mode === 'exam' ? 'exam' : 'practice'} timeLimitSec={time} title={title} />
    </Page>
  );
}

export function Placement() {
  const c = useContent();
  const qs = useMemo(() => placementTest(c), [c]);
  const [result, setResult] = useState<Record<string, number> | null>(null);
  return (
    <Page title="Test de positionnement" back="/tests" subtitle={`${qs.length} questions · niveaux 1 à 4 · correction à la fin`}>
      {result ? (
        <Card>
          <h3>Niveau de départ conseillé</h3>
          {Object.entries(result).map(([m, l]) => <div key={m} className="row-between"><span>{c.modules.find((x) => x.id === m)?.title}</span><b>Niveau {l}</b></div>)}
          <p className="small muted">Tous les niveaux restent accessibles librement.</p>
          <Link className="btn primary block" to="/apprendre">Aller aux modules</Link>
        </Card>
      ) : (
        <Runner questions={qs} mode="exam" logMode="placement" title="Positionnement" onFinish={async (r) => {
          const res = placementResult(r.map((x) => x.q), r.map((x) => x.correct));
          const s = await getSettings(); await saveSettings({ ...s, placement: res }); setResult(res);
        }} />
      )}
    </Page>
  );
}
