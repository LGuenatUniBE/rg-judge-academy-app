import { useEffect, useState } from 'react';
import { t } from '../i18n/i18n';
import { ReportError } from '../ui/ReportError';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Empty, OfficialFigure, OfficialText, OriginBadge, Page, RefChip, Table, Tree, Bar } from '../ui/kit';
import { Visual } from '../visual/Figure';
import { QuestionView } from '../ui/QuestionView';
import { markLessonSeen, recordAttempt } from '../storage/progress';
import type { LessonBlock } from '../domain/types';
import { DbCard, DbCatalogue } from '../ui/DbCatalogue';

/** Micro-lesson player: one block per screen, like a story; quizzes give immediate correction. */
export function LessonPage() {
  const { id } = useParams();
  const c = useContent();
  const l = c.lessons.find((x) => x.id === id);
  const [step, setStep] = useState(0);
  const [qi, setQi] = useState(0);
  useEffect(() => { if (l) markLessonSeen(l.id, false); }, [l?.id]);
  if (!l) return <Page title={t('Leçon')} back><Empty>{t('Leçon introuvable.')}</Empty></Page>;
  const blocks = l.blocks;
  const b = blocks[step];
  const last = step === blocks.length - 1;
  const next = () => { setQi(0); if (last) { markLessonSeen(l.id, true); setStep(blocks.length); } else setStep(step + 1); };
  if (step >= blocks.length)
    return (
      <Page title={l.title} back>
        <Card className="hero-result"><div className="big">✓</div><p>{t('Leçon terminée. Les notions entrent dans ta répétition espacée.')}</p></Card>
        <div className="grid2">
          <Link className="btn primary" to={`/tests/run?module=${l.module}&level=${l.level}&mode=practice&n=8`}>{t('S’entraîner sur ce thème')}</Link>
          <Link className="btn" to={`/reviser?module=${l.module}`}>{t('Flashcards du module')}</Link>
          <Link className="btn ghost" to={`/apprendre/${l.module}`}>{t('Retour au module')}</Link>
        </div>
      </Page>
    );
  return (
    <Page title={l.title} back={`/apprendre/${l.module}`} subtitle={t('Niveau {n} · {m} min', { n: l.level, m: l.minutes })}>
      <Bar value={step / blocks.length} label={t('Progression de la leçon')} />
      <div className="lesson-block">
        <Block b={b} qi={qi} onQuizAnswered={() => (b.kind === 'quiz' && qi + 1 < b.questionIds.length ? setQi(qi + 1) : next())} />
      </div>
      {b.kind !== 'quiz' && <button className="btn primary block sticky-cta" onClick={next}>{last ? t('Terminer') : t('Continuer')}</button>}
      <p className="tiny muted center">{t('Références :')} {l.ruleIds.flatMap((r) => c.ruleById.get(r)?.paragraphIds.slice(0, 1) ?? []).map((p, i) => <RefChip key={i} pid={p} />)}</p>
      <ReportError kind={t('Leçon')} id={`${l.id} (${step + 1}/${blocks.length})`} title={l.title} module={l.module} />
    </Page>
  );
}

function Block({ b, qi, onQuizAnswered }: { b: LessonBlock; qi: number; onQuizAnswered: () => void }) {
  const c = useContent();
  switch (b.kind) {
    case 'objective': return <Card className="objective"><span className="eyebrow">{t('Objectif')}</span><p className="lead">{b.text}</p></Card>;
    case 'text': return <Card><OriginBadge o={b.origin ?? 'official'} /><p className="lead">{b.text}</p></Card>;
    case 'analogy': return <Card className="analogy"><span className="eyebrow">{t('Pour retenir')}</span><OriginBadge o="pedagogical" /><p className="lead">{b.text}</p></Card>;
    case 'official': {
      return (
        <Card className="official">
          <span className="eyebrow">{t('Texte officiel (anglais)')}</span>
          <OfficialText pid={b.paragraphId} max={900} />
          <RefChip pid={b.paragraphId} />
          {b.note && <p className="small">{b.note}</p>}
        </Card>
      );
    }
    case 'example': return <Card className={b.good ? 'ok-left' : 'ko-left'}><span className="eyebrow">{b.good ? t('Exemple correct') : t('Contre-exemple')}</span><OriginBadge o="fictional" /><p>{b.text}</p>{b.visual && <Visual spec={b.visual} />}</Card>;
    case 'mistakes': return <Card><span className="eyebrow">{t('Erreurs fréquentes')}</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'exceptions': return <Card className="warn-left"><span className="eyebrow">{t('Exceptions et points d’attention')}</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'table': return <Card><Table headers={b.headers} rows={b.rows} caption={b.caption} /></Card>;
    case 'tree': return <Card><span className="eyebrow">{t('Arbre de décision')}</span>{b.caption && <h3>{b.caption}</h3>}<Tree node={b.root} /></Card>;
    case 'visual': return <Card><Visual spec={b.spec} />{b.caption && <p className="small center">{b.caption}</p>}</Card>;
    case 'figure': return <Card><OfficialFigure page={b.page} bbox={b.bbox} caption={b.caption} /></Card>;
    case 'catalogue': return <div><p className="small muted">{t('Touche un type pour voir chaque déclinaison, son pictogramme et sa valeur.')}</p><DbCatalogue group={b.group} /></div>;
    case 'picto': return <Card>{b.codes.map((code) => { const e = c.db.find((x) => x.code === code); return e ? <DbCard key={code} e={e} /> : null; })}{b.caption && <p className="small center">{b.caption}</p>}</Card>;
    case 'faults': return (
      <div>
        {b.caption && <h3>{b.caption}</h3>}
        <p className="center"><span className="badge o-pedagogical">{t('Variantes des dessins de Léa · non officielles')}</span></p>
        <div className="fault-grid">
          {b.items.map((x) => (
            <Card key={x.fault} className="fault-card">
              <Visual spec={{ type: 'picto', fault: x.fault, label: x.title }} />
              <b>{x.title}</b>
              <span className={`badge ${/^\d/.test(x.ded) ? 'value' : 'o-pedagogical'}`}>{x.ded}</span>
              {x.note && <p className="small muted">{x.note}</p>}
            </Card>
          ))}
        </div>
      </div>
    );
    case 'summary': return <Card className="summary"><span className="eyebrow">{t('À retenir')}</span><ul>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>;
    case 'quiz': {
      const q = c.questionById.get(b.questionIds[qi]);
      if (!q) return <Empty>{t('Question manquante.')}</Empty>;
      return (
        <div>
          <p className="eyebrow">{t('Question')} {qi + 1}/{b.questionIds.length}</p>
          <QuestionView key={q.id} q={q} mode="practice" onDone={async (ok, given, ms) => { await recordAttempt(q, ok, ms, 'lesson', given); onQuizAnswered(); }} />
        </div>
      );
    }
  }
}
