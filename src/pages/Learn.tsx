import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Bar, Card, Empty, Page } from '../ui/kit';
import { allAttempts, seenLessons } from '../storage/progress';
import { coverageFor } from '../learning/coverage';
import { ruleMastery, MASTERY_LABELS, moduleProgress } from '../learning/mastery';
import { t } from '../i18n/i18n';
import type { Attempt } from '../storage/db';
import { Icon } from '../ui/icons';

export function useProgressData() {
  const [att, setAtt] = useState<Attempt[]>([]);
  const [seen, setSeen] = useState<{ id: string; completed: boolean }[]>([]);
  useEffect(() => { allAttempts().then(setAtt); seenLessons().then(setSeen); }, []);
  return { att, seen };
}

export function Learn() {
  const c = useContent();
  const { att, seen } = useProgressData();
  const seenRules = useMemo(() => new Set(c.lessons.filter((l) => seen.some((s) => s.id === l.id)).flatMap((l) => l.ruleIds)), [seen, c]);
  const mastery = useMemo(() => ruleMastery(att, seenRules), [att, seenRules]);
  const done = useMemo(() => new Set(seen.filter((s) => s.completed).map((s) => s.id)), [seen]);
  return (
    <Page title={t('Apprendre')} subtitle={t('L’essentiel du Code pour les entraîneuses')}>
      <Link to="/tests/placement" className="card clickable slim"><b>{t('Test de positionnement')}</b><span className="muted small"> · {t('évite de recommencer au début')}</span></Link>
      {c.modules.map((m) => {
        const cov = coverageFor(c, m.paragraphPrefixes);
        const rules = c.rules.filter((r) => r.module === m.id);
        const mastered = rules.filter((r) => mastery(r.id) >= 3).length;
        const ls = c.lessons.filter((l) => l.module === m.id);
        const lessons = ls.length;
        const lessonsDone = ls.filter((l) => done.has(l.id)).length;
        const prog = moduleProgress(rules.map((r) => r.id), ls.map((l) => l.id), mastery, done);
        return (
          <Link key={m.id} to={`/apprendre/${m.id}`} className="card clickable module-card">
            <div className="module-icon"><Icon name={m.icon} size={34} /></div>
            <div className="grow">
              <h3>{m.title} <span className="muted small">({m.titleEn})</span></h3>
              <p className="small muted">{t('{l}/{n} leçons terminées · {r} règles · {a} acquises', { l: lessonsDone, n: lessons, r: rules.length, a: mastered })}</p>
              <div className="row-between"><Bar value={prog} label={t('Progression {m}', { m: m.title })} /><span className="tiny muted pct">{Math.round(prog * 100)} %</span></div>
              <p className="tiny muted">{t('Couverture : {a}/{b} paragraphes reliés à du contenu', { a: cov.paragraphsWithContent, b: cov.paragraphs })}</p>
            </div>
          </Link>
        );
      })}
    </Page>
  );
}

export function ModulePage() {
  const { id } = useParams();
  const c = useContent();
  const m = c.modules.find((x) => x.id === id);
  const { att, seen } = useProgressData();
  const seenRules = useMemo(() => new Set(c.lessons.filter((l) => seen.some((s) => s.id === l.id)).flatMap((l) => l.ruleIds)), [seen, c]);
  const mastery = useMemo(() => ruleMastery(att, seenRules), [att, seenRules]);
  if (!m) return <Page title={t('Module')} back><Empty>{t('Module introuvable.')}</Empty></Page>;
  const lessons = c.lessons.filter((l) => l.module === m.id);
  const done = new Set(seen.filter((s) => s.completed).map((s) => s.id));
  const rulesM = c.rules.filter((r) => r.module === m.id);
  const prog = moduleProgress(rulesM.map((r) => r.id), lessons.map((l) => l.id), mastery, done);
  let n = 0;
  return (
    <Page title={m.title} subtitle={m.titleEn} back="/apprendre">
      <p className="muted">{m.description}</p>
      <Card><div className="row-between"><b>{t('Ta progression')}</b><span className="small">{Math.round(prog * 100)} %</span></div><Bar value={prog} label={t('Progression {m}', { m: m.title })} /><p className="tiny muted">{t('Leçons terminées et règles travaillées dans les exercices. Tout reste sur ton appareil.')}</p></Card>
      <div className="grid2">
        <Link className="btn" to={`/tests/run?module=${m.id}&mode=exam&n=15`}>{t('Test de module')}</Link>
        {m.part !== 'G' && <Link className="btn" to="/simulateur">{t('Simulateur de jugement')}</Link>}
      </div>
      {m.submodules.map((sm) => {
        const ls = lessons.filter((l) => l.submodule === sm.id).sort((a, b) => a.level - b.level);
        const rs = rulesM.filter((r) => r.submodule === sm.id);
        const qs = c.questions.filter((q) => q.module === m.id && q.submodule === sm.id).length;
        const cards = c.flashcards.filter((f) => f.module === m.id && f.submodule === sm.id).length;
        if (!ls.length && !rs.length && !qs && !sm.catalogue) return null; // no empty chapters
        n += 1;
        return (
          <section key={sm.id} className="chapter">
            <div className="chapter-head"><span className="chapter-num">{n}</span><h3>{sm.title}</h3></div>
            {ls.map((l) => {
              const s = seen.find((x) => x.id === l.id);
              return (
                <Link key={l.id} to={`/lecon/${l.id}`} className="card clickable slim">
                  <div className="row-between"><b>{l.title}</b><span className="badge">{l.minutes} min</span></div>
                  <p className="tiny muted">{t('Niveau {n}', { n: l.level })} · {s?.completed ? `✓ ${t('Terminée')}` : s ? t('Commencée') : t('Nouvelle')}</p>
                </Link>
              );
            })}
            {rs.length > 0 && (
              <details className="card slim">
                <summary>{t('{n} règle(s) de ce chapitre', { n: rs.length })}</summary>
                {rs.map((r) => (
                  <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="rule-line">
                    <span>{r.title}</span>
                    <span className={`badge m-${mastery(r.id)}`}>{t(MASTERY_LABELS[mastery(r.id)])}</span>
                  </Link>
                ))}
              </details>
            )}
            <div className="actions">
              {(qs > 0 || rs.length > 0) && <Link className="btn small" to={`/tests/run?module=${m.id}&submodule=${sm.id}&mode=practice&n=10`}>{t('S’entraîner')}</Link>}
              {cards > 0 && <Link className="btn small" to={`/reviser?module=${m.id}&submodule=${sm.id}`}>{sm.catalogue ? t('Apprendre les valeurs ({n} cartes)', { n: cards }) : t('Flashcards ({n})', { n: cards })}</Link>}
            </div>
          </section>
        );
      })}
    </Page>
  );
}
