import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Bar, Card, Empty, Page, Segmented, StatusBadge } from '../ui/kit';
import { allAttempts, seenLessons } from '../storage/progress';
import { coverageFor } from '../learning/coverage';
import { ruleMastery, MASTERY_LABELS, moduleProgress } from '../learning/mastery';
import { t } from '../i18n/i18n';
import type { Attempt } from '../storage/db';
import type { Level } from '../domain/types';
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
  const [lvl, setLevel] = useState<Level | 0>(0);
  const seenRules = useMemo(() => new Set(c.lessons.filter((l) => seen.some((s) => s.id === l.id)).flatMap((l) => l.ruleIds)), [seen, c]);
  const mastery = useMemo(() => ruleMastery(att, seenRules), [att, seenRules]);
  if (!m) return <Page title={t('Module')} back><Empty>{t('Module introuvable.')}</Empty></Page>;
  const lessons = c.lessons.filter((l) => l.module === m.id);
  // Only the levels that have content (lessons or questions); level 5 is the simulator level of individual modules.
  const levels = ([1, 2, 3, 4, 5] as Level[]).filter((v) => lessons.some((l) => l.level === v) || c.questions.some((q) => q.module === m.id && q.level === v) || (v === 5 && m.part !== 'G'));
  const level: Level = lvl && levels.includes(lvl) ? lvl : levels[0] ?? 1;
  const done = new Set(seen.filter((s) => s.completed).map((s) => s.id));
  const rulesM = c.rules.filter((r) => r.module === m.id);
  const prog = moduleProgress(rulesM.map((r) => r.id), lessons.map((l) => l.id), mastery, done);
  const lvlLessons = lessons.filter((l) => l.level === level);
  const qCount = c.questions.filter((q) => q.module === m.id && q.level === level).length;
  return (
    <Page title={m.title} subtitle={m.titleEn} back="/apprendre">
      <p className="muted">{m.description}</p>
      <Card><div className="row-between"><b>{t('Ta progression')}</b><span className="small">{Math.round(prog * 100)} %</span></div><Bar value={prog} label={t('Progression {m}', { m: m.title })} /><p className="tiny muted">{t('Leçons terminées et règles travaillées dans les exercices. Tout reste sur ton appareil.')}</p></Card>
      {levels.length > 1 && <Segmented label={t('Niveau')} value={level} onChange={setLevel} options={levels.map((v) => ({ v, l: String(v) }))} />}
      <p className="small muted level-goal">{t(['', 'Découverte : comprendre les bases', 'Reconnaissance : identifier les éléments', 'Application : appliquer les règles', 'Analyse avancée : nuances et exceptions', 'Expert / Juge : juger de manière autonome'][level])}</p>
      {lvlLessons.length ? lvlLessons.map((l) => {
        const s = seen.find((x) => x.id === l.id);
        return (
          <Link key={l.id} to={`/lecon/${l.id}`} className="card clickable">
            <div className="row-between"><h3>{l.title}</h3><span className="badge">{l.minutes} min</span></div>
            <p className="small muted">{s?.completed ? `✓ ${t('Terminée')}` : s ? t('Commencée') : t('Nouvelle')}</p>
          </Link>
        );
      }) : <Empty>{level === 5 ? t('Le niveau 5 se travaille avec le simulateur de jugement et les examens blancs.') : t('Pas de leçon à ce niveau : entraîne-toi avec les questions.')}</Empty>}
      <div className="grid2">
        <Link className="btn" to={`/tests/run?module=${m.id}&level=${level}&mode=practice&n=10`}>{t('S’entraîner (niv. {l})', { l: level })}{qCount ? '' : ` · ${t('questions générées')}`}</Link>
        <Link className="btn" to={`/tests/run?module=${m.id}&mode=exam&n=15`}>{t('Test de module')}</Link>
        {level === 5 && <Link className="btn primary" to="/simulateur">{t('Simulateur de jugement')}</Link>}
      </div>
      <h3 className="section-title">{t('Règles du module')}</h3>
      {m.submodules.map((sm) => {
        const rs = c.rules.filter((r) => r.module === m.id && r.submodule === sm.id);
        if (!rs.length) return null; // no empty sections
        return (
          <Card key={sm.id}>
            <h4>{sm.title}</h4>
            {rs.length ? rs.map((r) => (
              <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="rule-line">
                <span>{r.title}</span>
                <span className={`badge m-${mastery(r.id)}`}>{t(MASTERY_LABELS[mastery(r.id)])}</span>
              </Link>
            )) : <p className="small muted">{t('Règles pas encore structurées.')} <Link to={`/bibliotheque?prefix=${encodeURIComponent(sm.paragraphPrefixes[0])}`}>{t('Lire le texte officiel')}</Link> <StatusBadge s="extracted" /></p>}
          </Card>
        );
      })}
    </Page>
  );
}
