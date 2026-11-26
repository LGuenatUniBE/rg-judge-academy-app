import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Bar, Card, Empty, Page, Segmented, StatusBadge } from '../ui/kit';
import { allAttempts, seenLessons } from '../storage/progress';
import { coverageFor } from '../learning/coverage';
import { ruleMastery, MASTERY_LABELS } from '../learning/mastery';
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
  const [part, setPart] = useState<'I' | 'G'>('I');
  return (
    <Page title="Apprendre" subtitle="Modules organisés selon la structure du Code">
      <Segmented label="Partie" value={part} onChange={setPart} options={[{ v: 'I', l: 'Individuel' }, { v: 'G', l: 'Ensembles' }]} />
      <Link to="/tests/placement" className="card clickable slim"><b>Test de positionnement</b><span className="muted small"> · évite de recommencer au début</span></Link>
      {c.modules.filter((m) => m.part === part).map((m) => {
        const cov = coverageFor(c, m.paragraphPrefixes);
        const rules = c.rules.filter((r) => r.module === m.id);
        const mastered = rules.filter((r) => mastery(r.id) >= 3).length;
        const lessons = c.lessons.filter((l) => l.module === m.id).length;
        return (
          <Link key={m.id} to={`/apprendre/${m.id}`} className="card clickable module-card">
            <div className="module-icon"><Icon name={m.icon} size={34} /></div>
            <div className="grow">
              <h3>{m.title} <span className="muted small">({m.titleEn})</span></h3>
              <p className="small muted">{lessons ? `${lessons} leçons · ${rules.length} règles · ${mastered} acquises` : 'Contenu pédagogique pas encore créé : texte officiel consultable'}</p>
              <Bar value={rules.length ? mastered / rules.length : 0} label={`Maîtrise ${m.title}`} />
              <p className="tiny muted">Couverture : {cov.paragraphsWithContent}/{cov.paragraphs} paragraphes reliés à du contenu</p>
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
  const [level, setLevel] = useState<Level>(1);
  const seenRules = useMemo(() => new Set(c.lessons.filter((l) => seen.some((s) => s.id === l.id)).flatMap((l) => l.ruleIds)), [seen, c]);
  const mastery = useMemo(() => ruleMastery(att, seenRules), [att, seenRules]);
  if (!m) return <Page title="Module" back><Empty>Module introuvable.</Empty></Page>;
  const lessons = c.lessons.filter((l) => l.module === m.id);
  const lvlLessons = lessons.filter((l) => l.level === level);
  const qCount = c.questions.filter((q) => q.module === m.id && q.level === level).length;
  return (
    <Page title={m.title} subtitle={m.titleEn} back="/apprendre">
      <p className="muted">{m.description}</p>
      <Segmented label="Niveau" value={level} onChange={setLevel} options={[1, 2, 3, 4, 5].map((v) => ({ v: v as Level, l: String(v) }))} />
      <p className="small muted level-goal">{['', 'Découverte : comprendre les bases', 'Reconnaissance : identifier les éléments', 'Application : appliquer les règles', 'Analyse avancée : nuances et exceptions', 'Expert / Juge : juger de manière autonome'][level]}</p>
      {lvlLessons.length ? lvlLessons.map((l) => {
        const s = seen.find((x) => x.id === l.id);
        return (
          <Link key={l.id} to={`/lecon/${l.id}`} className="card clickable">
            <div className="row-between"><h3>{l.title}</h3><span className="badge">{l.minutes} min</span></div>
            <p className="small muted">{s?.completed ? '✓ Terminée' : s ? 'Commencée' : 'Nouvelle'}</p>
          </Link>
        );
      }) : <Empty>Pas de leçon à ce niveau pour l’instant.{level === 5 ? ' Le niveau 5 se travaille avec le simulateur de jugement et les examens blancs.' : ''}</Empty>}
      <div className="grid2">
        <Link className="btn" to={`/tests/run?module=${m.id}&level=${level}&mode=practice&n=10`}>S’entraîner (niv. {level}){qCount ? '' : ' · questions générées'}</Link>
        <Link className="btn" to={`/tests/run?module=${m.id}&mode=exam&n=15`}>Test de module</Link>
        {level === 5 && <Link className="btn primary" to="/simulateur">Simulateur de jugement</Link>}
      </div>
      <h3 className="section-title">Règles du module</h3>
      {m.submodules.map((sm) => {
        const rs = c.rules.filter((r) => r.module === m.id && r.submodule === sm.id);
        return (
          <Card key={sm.id}>
            <h4>{sm.title}</h4>
            {rs.length ? rs.map((r) => (
              <Link key={r.id} to={`/bibliotheque/r/${r.id}`} className="rule-line">
                <span>{r.title}</span>
                <span className={`badge m-${mastery(r.id)}`}>{MASTERY_LABELS[mastery(r.id)]}</span>
              </Link>
            )) : <p className="small muted">Règles pas encore structurées. <Link to={`/bibliotheque?prefix=${encodeURIComponent(sm.paragraphPrefixes[0])}`}>Lire le texte officiel</Link> <StatusBadge s="extracted" /></p>}
          </Card>
        );
      })}
    </Page>
  );
}
