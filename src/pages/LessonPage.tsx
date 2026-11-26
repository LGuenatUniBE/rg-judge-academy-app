import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Empty, OfficialFigure, OfficialText, OriginBadge, Page, RefChip, Table, Tree, Bar } from '../ui/kit';
import { Visual } from '../visual/Figure';
import { QuestionView } from '../ui/QuestionView';
import { markLessonSeen, recordAttempt } from '../storage/progress';
import type { LessonBlock } from '../domain/types';

/** Micro-lesson player: one block per screen, like a story; quizzes give immediate correction. */
export function LessonPage() {
  const { id } = useParams();
  const c = useContent();
  const l = c.lessons.find((x) => x.id === id);
  const [step, setStep] = useState(0);
  const [qi, setQi] = useState(0);
  useEffect(() => { if (l) markLessonSeen(l.id, false); }, [l?.id]);
  if (!l) return <Page title="Leçon" back><Empty>Leçon introuvable.</Empty></Page>;
  const blocks = l.blocks;
  const b = blocks[step];
  const last = step === blocks.length - 1;
  const next = () => { setQi(0); if (last) { markLessonSeen(l.id, true); setStep(blocks.length); } else setStep(step + 1); };
  if (step >= blocks.length)
    return (
      <Page title={l.title} back>
        <Card className="hero-result"><div className="big">✓</div><p>Leçon terminée. Les notions entrent dans ta répétition espacée.</p></Card>
        <div className="grid2">
          <Link className="btn primary" to={`/tests/run?module=${l.module}&level=${l.level}&mode=practice&n=8`}>S’entraîner sur ce thème</Link>
          <Link className="btn" to={`/reviser?module=${l.module}`}>Flashcards du module</Link>
          <Link className="btn ghost" to={`/apprendre/${l.module}`}>Retour au module</Link>
        </div>
      </Page>
    );
  return (
    <Page title={l.title} back={`/apprendre/${l.module}`} subtitle={`Niveau ${l.level} · ${l.minutes} min`}>
      <Bar value={step / blocks.length} label="Progression de la leçon" />
      <div className="lesson-block">
        <Block b={b} qi={qi} onQuizAnswered={() => (b.kind === 'quiz' && qi + 1 < b.questionIds.length ? setQi(qi + 1) : next())} />
      </div>
      {b.kind !== 'quiz' && <button className="btn primary block sticky-cta" onClick={next}>{last ? 'Terminer' : 'Continuer'}</button>}
      <p className="tiny muted center">Références : {l.ruleIds.flatMap((r) => c.ruleById.get(r)?.paragraphIds.slice(0, 1) ?? []).map((p, i) => <RefChip key={i} pid={p} />)}</p>
    </Page>
  );
}

function Block({ b, qi, onQuizAnswered }: { b: LessonBlock; qi: number; onQuizAnswered: () => void }) {
  const c = useContent();
  switch (b.kind) {
    case 'objective': return <Card className="objective"><span className="eyebrow">Objectif</span><p className="lead">{b.text}</p></Card>;
    case 'text': return <Card><OriginBadge o={b.origin ?? 'official'} /><p className="lead">{b.text}</p></Card>;
    case 'analogy': return <Card className="analogy"><span className="eyebrow">Pour retenir</span><OriginBadge o="pedagogical" /><p className="lead">{b.text}</p></Card>;
    case 'official': {
      return (
        <Card className="official">
          <span className="eyebrow">Texte officiel (anglais)</span>
          <OfficialText pid={b.paragraphId} max={900} />
          <RefChip pid={b.paragraphId} />
          {b.note && <p className="small">{b.note}</p>}
        </Card>
      );
    }
    case 'example': return <Card className={b.good ? 'ok-left' : 'ko-left'}><span className="eyebrow">{b.good ? 'Exemple correct' : 'Contre-exemple'}</span><OriginBadge o="fictional" /><p>{b.text}</p>{b.visual && <Visual spec={b.visual} />}</Card>;
    case 'mistakes': return <Card><span className="eyebrow">Erreurs fréquentes</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'exceptions': return <Card className="warn-left"><span className="eyebrow">Exceptions et points d’attention</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'table': return <Card><Table headers={b.headers} rows={b.rows} caption={b.caption} /></Card>;
    case 'tree': return <Card><span className="eyebrow">Arbre de décision</span>{b.caption && <h3>{b.caption}</h3>}<Tree node={b.root} /></Card>;
    case 'visual': return <Card><Visual spec={b.spec} />{b.caption && <p className="small center">{b.caption}</p>}</Card>;
    case 'figure': return <Card><OfficialFigure page={b.page} bbox={b.bbox} caption={b.caption} /></Card>;
    case 'summary': return <Card className="summary"><span className="eyebrow">À retenir</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'quiz': {
      const q = c.questionById.get(b.questionIds[qi]);
      if (!q) return <Empty>Question manquante.</Empty>;
      return (
        <div>
          <p className="eyebrow">Question {qi + 1}/{b.questionIds.length}</p>
          <QuestionView key={q.id} q={q} mode="practice" onDone={async (ok, given, ms) => { await recordAttempt(q, ok, ms, 'lesson', given); onQuizAnswered(); }} />
        </div>
      );
    }
  }
}
