import { useEffect, useMemo, useState } from 'react';
import { locale, t } from '../i18n/i18n';
import { Link } from 'react-router-dom';
import { useContent } from '../content/store';
import { Bar, Card, Page, fmtMin } from '../ui/kit';
import { allAttempts, allSessions, seenLessons } from '../storage/progress';
import { allCardStates } from '../learning/srs';
import { kvGet, type Attempt, type CardState, type SessionLog } from '../storage/db';
import { DAY, MASTERY_LABELS, dayKey, frequentErrors, ruleMastery, streak, weaknesses } from '../learning/mastery';

export function Progress() {
  const c = useContent();
  const [att, setAtt] = useState<Attempt[]>([]);
  const [ses, setSes] = useState<SessionLog[]>([]);
  const [cards, setCards] = useState<CardState[]>([]);
  const [days, setDays] = useState<number[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    allAttempts().then(setAtt); allSessions().then(setSes); allCardStates().then(setCards);
    kvGet<number[]>('activeDays', []).then(setDays); seenLessons().then((s) => setSeen(s.map((x) => x.id)));
  }, []);
  const seenRules = useMemo(() => new Set(c.lessons.filter((l) => seen.includes(l.id)).flatMap((l) => l.ruleIds)), [seen, c]);
  const mastery = useMemo(() => ruleMastery(att, seenRules), [att, seenRules]);
  const levels = [0, 0, 0, 0, 0];
  for (const r of c.rules) levels[mastery(r.id)]++;
  const ok = att.filter((a) => a.correct).length;
  const totalSec = ses.reduce((s, x) => s + (x.seconds ?? 0), 0);
  const bySkill = (['theory', 'visual', 'calc', 'situation'] as const).map((k) => {
    const a = att.filter((x) => x.skill === k);
    return { k, n: a.length, rate: a.length ? a.filter((x) => x.correct).length / a.length : 0 };
  });
  const radar = c.modules.map((m) => {
    const rs = c.rules.filter((r) => r.module === m.id);
    const a = att.filter((x) => x.module === m.id).slice(-30);
    const acc = a.length ? a.filter((x) => x.correct).length / a.length : 0;
    const mas = rs.length ? rs.reduce((s, r) => s + mastery(r.id), 0) / (rs.length * 4) : 0;
    return { label: m.title, v: rs.length ? (acc + mas) / 2 : acc * 0.5 };
  });
  const errs = frequentErrors(att);
  const weak = weaknesses(att).slice(0, 5);
  return (
    <Page title={t('Progression')} subtitle={t('Ce que tu as vu, et ce que tu as réellement retenu')}>
      <div className="stats">
        <Stat n={streak(new Set(days))} l={t('jours de suite')} />
        <Stat n={fmtMin(totalSec)} l={t('d’étude')} />
        <Stat n={att.length ? `${Math.round((ok / att.length) * 100)} %` : '–'} l={t('réussite globale')} />
        <Stat n={cards.length} l={t('cartes en mémoire')} />
      </div>
      <Card>
        <h3>{t('Règles : consulté ≠ maîtrisé')}</h3>
        {levels.map((n, i) => (
          <div key={i} className="row-between small"><span>{t(MASTERY_LABELS[i])}</span><span>{n}</span></div>
        ))}
        <div className="stack-bar" aria-label={t('Répartition de la maîtrise')}>
          {levels.map((n, i) => <span key={i} className={`m-${i}`} style={{ flex: n }} />)}
        </div>
        <p className="tiny muted">{t('« Acquis » demande des bonnes réponses sur au moins 2 jours ; « Maîtrisé », au moins 3 jours répartis sur une semaine.')}</p>
      </Card>
      <Card><h3>{t('Compétences par catégorie')}</h3><Radar items={radar} /></Card>
      <Card>
        <h3>{t('Par type de compétence')}</h3>
        {bySkill.map((s) => (
          <div key={s.k} className="skill-row">
            <span>{t({ theory: 'Théorie', visual: 'Reconnaissance visuelle', calc: 'Calcul', situation: 'Mise en situation' }[s.k])}</span>
            <Bar value={s.rate} tone={s.k === 'visual' ? 'lav' : s.k === 'calc' ? 'navy' : 'sage'} />
            <span className="tiny muted">{s.n ? `${Math.round(s.rate * 100)} % · ${s.n}` : '–'}</span>
          </div>
        ))}
      </Card>
      <Card><h3>{t('Résultats récents')}</h3><Trend sessions={ses} /></Card>
      <Card><h3>{t('Calendrier d’activité')}</h3><Calendar days={new Set(days)} /></Card>
      <Card>
        <h3>{t('Points faibles')}</h3>
        {weak.length ? weak.map(([id]) => <Link key={id} to={`/bibliotheque/r/${id}`} className="rule-line"><span>{c.ruleById.get(id)?.title ?? id}</span><span className="badge b-warn">{t('à revoir')}</span></Link>) : <p className="small muted">{t('Pas encore assez de réponses.')}</p>}
        {errs.length > 0 && <p className="small">{t('{n} question(s) ratée(s) plusieurs fois.', { n: errs.length })} <Link to="/tests/run?mode=errors">{t('Test ciblé')}</Link></p>}
      </Card>
      <Link className="btn ghost block" to="/couverture">{t('Matrice de couverture du Code')}</Link>
    </Page>
  );
}

const Stat = ({ n, l }: { n: string | number; l: string }) => <div className="stat"><b>{n}</b><span>{l}</span></div>;

function Radar({ items }: { items: { label: string; v: number }[] }) {
  const R = 90, cx = 150, cy = 120, n = items.length;
  const pt = (i: number, r: number) => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)];
  const poly = items.map((it, i) => pt(i, R * Math.max(0.03, it.v)).join(',')).join(' ');
  return (
    <svg viewBox="0 0 300 245" className="chart" role="img" aria-label={t('Radar des compétences par catégorie')}>
      {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={items.map((_, i) => pt(i, R * k).join(',')).join(' ')} className="grid-line" />)}
      {items.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="grid-line" />; })}
      <polygon points={poly} className="radar-area" />
      {items.map((it, i) => { const [x, y] = pt(i, R + 18); return <text key={i} x={x} y={y} textAnchor={x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'} className="chart-label">{it.label.slice(0, 14)}</text>; })}
    </svg>
  );
}

function Trend({ sessions }: { sessions: SessionLog[] }) {
  const s = sessions.filter((x) => x.items > 0).slice(-20);
  if (s.length < 2) return <p className="small muted">{t('La courbe apparaît après 2 sessions.')}</p>;
  const W = 300, H = 120;
  const pts = s.map((x, i) => [10 + (i * (W - 20)) / (s.length - 1), H - 10 - (x.correct / x.items) * (H - 20)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={t('Taux de réussite des 20 dernières sessions')}>
      {[0, 0.5, 1].map((k) => <line key={k} x1={10} x2={W - 10} y1={H - 10 - k * (H - 20)} y2={H - 10 - k * (H - 20)} className="grid-line" />)}
      <polyline points={pts.map((p) => p.join(',')).join(' ')} className="trend-line" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} className="trend-dot" />)}
      <text x={12} y={14} className="chart-label">100 %</text>
    </svg>
  );
}

function Calendar({ days }: { days: Set<number> }) {
  const today = dayKey(Date.now());
  const weeks = 12;
  const startDow = (new Date(today * DAY).getUTCDay() + 6) % 7;
  const start = today - startDow - (weeks - 1) * 7;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => start + i);
  return (
    <div className="calendar" role="img" aria-label={t('{n} jours d’activité', { n: days.size })}>
      {cells.map((d) => <span key={d} className={`cal ${days.has(d) ? 'on' : ''} ${d > today ? 'future' : ''}`} title={new Date(d * DAY).toLocaleDateString(locale())} />)}
    </div>
  );
}
