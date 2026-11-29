import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../i18n/i18n';
import { Link } from 'react-router-dom';
import type { Question } from '../domain/types';
import { QuestionView } from './QuestionView';
import { recordAttempt, logSession } from '../storage/progress';
import { answerText } from '../learning/check';
import { Bar, Card, RefChip, fmtMin } from './kit';
import { useContent } from '../content/store';
import { remember } from '../learning/plan';
import type { Attempt } from '../storage/db';

export interface RunResult { q: Question; correct: boolean; given: string[]; ms: number }

/**
 * Generic session runner: practice (immediate correction) or exam (answers revealed at the end).
 * Optional time limit (exam/chronometer).
 */
export function Runner({ questions, mode, logMode, timeLimitSec, title, onFinish }: {
  questions: Question[]; mode: 'practice' | 'exam'; logMode: Attempt['mode']; timeLimitSec?: number; title?: string; onFinish?: (r: RunResult[]) => void;
}) {
  const [i, setI] = useState(0);
  const [res, setRes] = useState<RunResult[]>([]);
  const [start] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState<Question[] | null>(null);
  const logged = useRef(false);
  useEffect(() => { remember(questions); }, [questions]);
  useEffect(() => {
    if (!timeLimitSec || done) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timeLimitSec, done]);
  const left = timeLimitSec ? Math.max(0, timeLimitSec - Math.floor((now - start) / 1000)) : null;
  useEffect(() => { if (left === 0 && !done) setDone(true); }, [left, done]);

  useEffect(() => {
    if (!done || logged.current) return;
    logged.current = true;
    const ok = res.filter((r) => r.correct).length;
    logSession({ start, end: Date.now(), mode: logMode, items: res.length, correct: ok, seconds: Math.round((Date.now() - start) / 1000), summary: { title } });
    onFinish?.(res);
  }, [done]);

  if (retry) return <Runner questions={retry} mode="practice" logMode="practice" title={t('Questions ratées')} />;
  if (!questions.length) return <Card><p>{t('Aucune question disponible pour ces filtres pour l’instant.')}</p></Card>;
  if (done) return <Results res={res} total={questions.length} seconds={Math.round((Date.now() - start) / 1000)} onRetry={(qs) => setRetry(qs)} />;

  const q = questions[i];
  return (
    <div className="runner">
      <div className="runner-top">
        <span>{i + 1}/{questions.length}</span>
        <Bar value={i / questions.length} />
        {left !== null && <span className={`timer ${left < 30 ? 'urgent' : ''}`} aria-live="polite">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
      </div>
      <QuestionView key={q.id + i} q={q} mode={mode} onDone={async (correct, given, ms) => {
        await recordAttempt(q, correct, ms, logMode, given);
        const next = [...res, { q, correct, given, ms }];
        setRes(next);
        if (i + 1 >= questions.length) setDone(true); else setI(i + 1);
      }} />
      {mode === 'exam' && <button className="btn ghost small" onClick={() => setDone(true)}>{t('Terminer maintenant')}</button>}
    </div>
  );
}

export function Results({ res, total, seconds, onRetry }: { res: RunResult[]; total: number; seconds: number; onRetry: (qs: Question[]) => void }) {
  const c = useContent();
  const ok = res.filter((r) => r.correct).length;
  const pct = total ? Math.round((ok / total) * 100) : 0;
  const byMod = useMemo(() => {
    const m = new Map<string, { n: number; ok: number }>();
    for (const r of res) { const k = c.modules.find((x) => x.id === r.q.module)?.title ?? r.q.module; const v = m.get(k) ?? { n: 0, ok: 0 }; v.n++; if (r.correct) v.ok++; m.set(k, v); }
    return [...m.entries()];
  }, [res]);
  const wrong = res.filter((r) => !r.correct);
  const weakRules = [...new Set(wrong.flatMap((r) => r.q.ruleIds))].map((id) => c.ruleById.get(id)).filter(Boolean);
  return (
    <div className="results">
      <Card className="hero-result">
        <div className="big">{pct}%</div>
        <p>{t('{ok} / {total} bonnes réponses', { ok, total })} · {fmtMin(seconds)}{res.length < total ? ` · ${t('{n} sans réponse', { n: total - res.length })}` : ''}</p>
        <Bar value={pct / 100} tone={pct >= 80 ? 'sage' : pct >= 50 ? 'lav' : 'rose'} />
      </Card>
      <Card>
        <h3>{t('Par catégorie')}</h3>
        {byMod.map(([k, v]) => <div key={k} className="row-between"><span>{k}</span><b>{v.ok}/{v.n}</b></div>)}
      </Card>
      {weakRules.length > 0 && (
        <Card>
          <h3>{t('Notions à revoir')}</h3>
          <ul>{weakRules.map((r) => <li key={r!.id}><Link to={`/bibliotheque/r/${r!.id}`}>{r!.title}</Link></li>)}</ul>
          <p className="muted small">{t('Recommandation :')} {pct < 60 ? t('reprends la leçon correspondante avant un nouvel essai.') : t('fais une session ciblée « Mes erreurs » demain, puis un test mixte dans 3 jours.')}</p>
        </Card>
      )}
      {wrong.length > 0 && <button className="btn primary block" onClick={() => onRetry(wrong.map((w) => w.q))}>{t('Refaire uniquement les questions ratées ({n})', { n: wrong.length })}</button>}
      <h3 className="section-title">{t('Détail')}</h3>
      {res.map((r, k) => (
        <Card key={k} className={r.correct ? 'ok-left' : 'ko-left'}>
          <p className="small"><b>{r.correct ? '✓' : '✗'}</b> {r.q.prompt}</p>
          {!r.correct && <p className="small">{t('Ta réponse :')} {r.given.map((g) => r.q.choices?.find((ch) => ch.id === g)?.text ?? g).join(', ') || '—'}</p>}
          <p className="small"><b>{t('Réponse :')}</b> {answerText(r.q)}</p>
          <p className="small muted">{r.q.explanation}</p>
          <div>{r.q.ruleIds.flatMap((id) => c.ruleById.get(id)?.paragraphIds.slice(0, 2) ?? []).map((p, j) => <RefChip key={j} pid={p} />)}</div>
        </Card>
      ))}
    </div>
  );
}
