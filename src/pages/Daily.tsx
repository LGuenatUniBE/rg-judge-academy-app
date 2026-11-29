import { useEffect, useState } from 'react';
import { t } from '../i18n/i18n';
import { Link } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Page } from '../ui/kit';
import { Runner } from '../ui/Runner';
import { dailyPlan, type DailyPlan } from '../learning/plan';
import { allCardStates } from '../learning/srs';
import { allAttempts, getSettings, savedQuestion, seenLessons } from '../storage/progress';
import type { Question } from '../domain/types';

/** "Mon entraînement du jour": a mixed, adaptive session built from due items, errors, weak points and new material. */
export function Daily() {
  const c = useContent();
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [go, setGo] = useState(false);
  const [minutes, setMinutes] = useState(10);
  useEffect(() => {
    (async () => {
      const [cards, att, seen, s] = await Promise.all([allCardStates(), allAttempts(), seenLessons(), getSettings()]);
      setMinutes(s.dailyGoal);
      const p = dailyPlan(c, cards, att, new Set(seen.map((x) => x.id)), s.dailyGoal);
      setPlan(p);
      // due and error items that are questions become part of the run; flashcards stay in the Réviser tab
      const fromIds: Question[] = [];
      for (const id of [...p.errors, ...p.due].filter((x) => x.startsWith('q:'))) {
        const q = c.questionById.get(id.slice(2)) ?? (await savedQuestion(id.slice(2)));
        if (q && !fromIds.some((y) => y.id === q.id)) fromIds.push(q);
      }
      const all = [...fromIds, ...p.weak, ...p.fresh, ...p.visual];
      const uniq = all.filter((q, i) => all.findIndex((x) => x.id === q.id) === i);
      setQs(uniq.slice(0, Math.max(5, Math.round((s.dailyGoal * 60) / 40))));
    })();
  }, [c]);
  if (!plan) return <Page title={t('Mon entraînement du jour')} back><div className="spinner" /></Page>;
  const dueCards = plan.due.filter((x) => !x.startsWith('q:')).length;
  if (go) return <Page title={t('Entraînement du jour')} back="/"><Runner questions={qs} mode="practice" logMode="daily" title={t('Entraînement du jour')} /></Page>;
  const lesson = plan.lessonId ? c.lessons.find((l) => l.id === plan.lessonId) : undefined;
  return (
    <Page title={t('Mon entraînement du jour')} back="/" subtitle={t('Objectif : {n} min', { n: minutes })}>
      <Card>
        <ul className="plan">
          <li><b>{qs.length}</b> {t('questions mélangées : {e} erreur(s) à retravailler, {w} sur tes points faibles, {f} nouvelles notions, {v} exercice(s) visuel(s)', { e: plan.errors.length, w: plan.weak.length, f: plan.fresh.length, v: plan.visual.length })}</li>
          {dueCards > 0 && <li><b>{dueCards}</b> {t('flashcard(s) arrivée(s) à échéance')}</li>}
          {lesson && <li>{t('Nouvelle leçon suggérée :')} <b>{lesson.title}</b></li>}
          {plan.scenarioId && <li>{t('Mini-simulation de jugement')}</li>}
        </ul>
      </Card>
      <button className="btn primary block" onClick={() => setGo(true)} disabled={!qs.length}>{t('Commencer les questions')}</button>
      <div className="grid2">
        {dueCards > 0 && <Link className="btn" to="/reviser">{t('Flashcards')} ({dueCards})</Link>}
        {lesson && <Link className="btn" to={`/lecon/${lesson.id}`}>{t('Leçon :')} {lesson.title}</Link>}
        {plan.scenarioId && <Link className="btn" to={`/simulateur?s=${plan.scenarioId}`}>{t('Mini-simulation')}</Link>}
      </div>
      <p className="tiny muted">{t('Le plan s’adapte : les notions ratées récemment pèsent plus lourd, les notions maîtrisées reviennent plus rarement.')}</p>
    </Page>
  );
}
