import { useEffect, useMemo, useState } from 'react';
import { t } from '../i18n/i18n';
import { ReportError } from './ReportError';
import type { Question } from '../domain/types';
import { checkAnswer, answerText, type Given } from '../learning/check';
import { Visual } from '../visual/Figure';
import { OfficialFigure, OriginBadge, RefChip } from './kit';
import { useContent } from '../content/store';

/**
 * Renders any question type. mode "practice": immediate visual correction with explanations.
 * mode "exam": answer is recorded, nothing revealed.
 */
export function QuestionView({ q, mode, onDone }: { q: Question; mode: 'practice' | 'exam'; onDone: (correct: boolean, given: Given, ms: number) => void }) {
  const [given, setGiven] = useState<Given>([]);
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [t0] = useState(() => Date.now());
  const c = useContent();
  // order & match local state
  const shuffled = useMemo(() => (q.type === 'order' ? [...(q.choices ?? [])].sort((a, b) => (a.id < b.id ? 1 : -1) * (q.id.length % 2 ? 1 : -1)) : []), [q]);
  const [order, setOrder] = useState<string[]>([]);
  const rights = useMemo(() => [...new Set((q.pairs ?? []).map((p) => p.right.trim()))].sort(), [q]);
  const [match, setMatch] = useState<Record<string, string>>({});
  useEffect(() => { setGiven([]); setText(''); setSubmitted(false); setOrder([]); setMatch({}); }, [q.id]);

  const current: Given =
    q.type === 'numeric' || q.type === 'text' || q.type === 'cloze' ? [text]
    : q.type === 'order' ? order
    : q.type === 'match' ? Object.entries(match).map(([l, r]) => `${l}=>${r}`)
    : given;
  const canSubmit = current.length > 0 && current[0] !== '' && (q.type !== 'order' || order.length === (q.choices?.length ?? 0)) && (q.type !== 'match' || Object.keys(match).length === (q.pairs?.length ?? 0));
  const correct = submitted ? checkAnswer(q, current) : null;

  const submit = () => {
    if (!canSubmit || submitted) return;
    const ok = checkAnswer(q, current);
    if (mode === 'exam') { onDone(ok, current, Date.now() - t0); return; }
    setSubmitted(true);
  };
  const toggle = (id: string) => {
    if (submitted) return;
    if (q.type === 'multi') setGiven((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
    else setGiven([id]);
  };
  const rules = q.ruleIds.map((r) => c.ruleById.get(r)).filter(Boolean);

  return (
    <div className="question">
      <div className="q-meta">
        <OriginBadge o={q.origin} />
        <span className="badge">{t('Niv. {n}', { n: q.level })}</span>
        <span className="badge">{t(({ theory: 'Théorie', visual: 'Visuel', calc: 'Calcul', situation: 'Mise en situation' } as const)[q.skill])}</span>
      </div>
      <p className="q-prompt">{q.prompt}</p>
      {q.visual && <Visual spec={q.visual} />}
      {q.figure && <OfficialFigure page={q.figure.page} bbox={q.figure.bbox} hideBadge caption="" />}

      {(q.type === 'single' || q.type === 'multi' || q.type === 'truefalse') && (
        <div className="choices" role={q.type === 'multi' ? 'group' : 'radiogroup'}>
          {q.type === 'multi' && <p className="muted small">{t('Plusieurs réponses possibles.')}</p>}
          {q.choices!.map((ch) => {
            const sel = given.includes(ch.id);
            const isAns = q.answer.includes(ch.id);
            const cls = submitted ? (isAns ? 'right' : sel ? 'wrong' : 'dim') : sel ? 'sel' : '';
            return (
              <button key={ch.id} className={`choice ${cls}`} aria-pressed={sel} onClick={() => toggle(ch.id)}>
                <span>{ch.text}</span>
                {submitted && (sel || isAns) && ch.why && !isAns ? <small className="why">{ch.why}</small> : null}
              </button>
            );
          })}
        </div>
      )}
      {(q.type === 'numeric' || q.type === 'text' || q.type === 'cloze') && (
        <input className="input" inputMode={q.type === 'numeric' ? 'decimal' : 'text'} placeholder={q.type === 'numeric' ? t('ex. 0.30') : t('Ta réponse')} value={text} disabled={submitted}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} aria-label={t('Réponse')} />
      )}
      {q.type === 'order' && (
        <div className="order">
          <ol className="order-picked">{order.map((id) => <li key={id} onClick={() => !submitted && setOrder(order.filter((x) => x !== id))}>{q.choices!.find((c) => c.id === id)!.text}</li>)}</ol>
          <div className="choices">{shuffled.filter((c) => !order.includes(c.id)).map((ch) => <button key={ch.id} className="choice" onClick={() => setOrder([...order, ch.id])}>{ch.text}</button>)}</div>
          {order.length > 0 && !submitted && <button className="btn ghost small" onClick={() => setOrder([])}>{t('Recommencer')}</button>}
        </div>
      )}
      {q.type === 'match' && (
        <div className="match">
          {(q.pairs ?? []).map((p) => (
            <label key={p.left} className="match-row">
              <span>{p.left}</span>
              <select value={match[p.left] ?? ''} disabled={submitted} onChange={(e) => setMatch({ ...match, [p.left]: e.target.value })}>
                <option value="">{t('Choisir…')}</option>
                {rights.map((r) => <option key={r} value={r}>{r.trim()}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}

      {!submitted ? (
        <button className="btn primary block" disabled={!canSubmit} onClick={submit}>{mode === 'exam' ? t('Valider et continuer') : t('Vérifier')}</button>
      ) : (
        <div className={`feedback ${correct ? 'ok' : 'ko'}`} role="status">
          <h3>{correct ? t('Correct') : t('Pas tout à fait')}</h3>
          {!correct && <p><b>{t('Bonne réponse :')}</b> {answerText(q)}</p>}
          <p>{q.explanation}</p>
          {q.choices && q.type !== 'order' && (
            <ul className="why-list">
              {q.choices.filter((ch) => ch.why && !q.answer.includes(ch.id)).map((ch) => <li key={ch.id}><b>{ch.text}</b> : {ch.why}</li>)}
            </ul>
          )}
          {rules.length > 0 && (
            <div className="refs">
              {rules.map((r) => (
                <div key={r!.id} className="ref-line">
                  <b>{r!.title}</b>
                  {r!.exceptions?.length ? <p className="small muted">{t('Exception :')} {r!.exceptions[0]}</p> : null}
                  <div>{r!.paragraphIds.slice(0, 3).map((p) => <RefChip key={p} pid={p} />)}</div>
                </div>
              ))}
            </div>
          )}
          <button className="btn primary block" onClick={() => onDone(!!correct, current, Date.now() - t0)} autoFocus>{t('Continuer')}</button>
          <ReportError kind={t('Question')} id={q.id} title={q.prompt.split('\n')[0].slice(0, 80)} module={q.module} />
        </div>
      )}
    </div>
  );
}
