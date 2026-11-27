import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useContent } from '../content/store';
import { Card, Empty, Page, RefChip, Segmented } from '../ui/kit';
import { Visual } from '../visual/Figure';
import { evaluateDbSequence } from '../engine/db';
import { linePenalty, round2, timePenalty } from '../engine/scoring';
import { logSession, touchDay } from '../storage/progress';
import type { JudgeRole, Scenario } from '../domain/types';

type Lvl = Scenario['level'];
type Role = Extract<JudgeRole, 'DB' | 'E' | 'Time' | 'Line'>;
const ROLE_LABEL: Record<Role, string> = { DB: 'Juge DB (difficulté corporelle)', E: 'Juge E (fautes techniques)', Time: 'Juge de temps', Line: 'Juge de ligne' };

/**
 * Judging simulator. Fictional routines described in words + generated illustrations.
 * The engine only evaluates formalised, deterministic criteria (validity, values, deviations, penalties).
 * Artistic criteria and DA are not simulated: they cannot be judged from a description.
 */
export function Simulator() {
  const c = useContent();
  const [sp] = useSearchParams();
  const preset = c.scenarios.find((s) => s.id === sp.get('s'));
  const [lvl, setLvl] = useState<Lvl>(preset?.level ?? 'simple');
  const [sid, setSid] = useState<string | null>(preset?.id ?? null);
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => { if (preset) { setLvl(preset.level); setSid(preset.id); setRole(null); } }, [preset?.id]);
  const sc = c.scenarios.find((s) => s.id === sid);
  if (sc && role) return <Page title={sc.title} back subtitle={ROLE_LABEL[role]}><Sheet sc={sc} role={role} onExit={() => setRole(null)} /></Page>;
  if (sc)
    return (
      <Page title={sc.title} back subtitle="Choisis ton rôle">
        <Card><p>{sc.intro}</p><p className="tiny muted">Exemple fictif · {sc.elements.length} élément(s){sc.durationSec ? ` · durée ${sc.durationSec.toFixed(1)} s` : ''}</p></Card>
        {sc.roles.filter((r): r is Role => r in ROLE_LABEL).map((r) => <button key={r} className="btn block" onClick={() => setRole(r)}>{ROLE_LABEL[r]}</button>)}
        <button className="btn ghost block" onClick={() => setSid(null)}>Autre scénario</button>
      </Page>
    );
  const list = c.scenarios.filter((s) => s.level === lvl);
  return (
    <Page title="Simulateur de jugement" back="/">
      <h3 className="section-title">Juger</h3>
      <Link to="/tests/run?mode=practice&skill=situation&n=12&balanced=1&title=Juger%20des%20%C3%A9l%C3%A9ments" className="card clickable">
        <h3>Juger des éléments</h3>
        <p className="small muted">Un élément bien ou mal exécuté (DB, R, DA, faute d’exécution, artistique) : valide ou non, quelle valeur, quelle pénalité ? Correction immédiate.</p>
      </Link>
      <Link to="/tests/run?mode=exam&n=40&time=2400&balanced=1&title=Test%20complet" className="card clickable">
        <h3>Test complet</h3>
        <p className="small muted">40 questions en 40 minutes, réparties entre Fondamentaux, DB, DA, Artistique et Exécution. Corrigé à la fin.</p>
      </Link>
      <h3 className="section-title">Enchaînements fictifs</h3>
      <Card className="warn-left">
        <p className="small"><b>Limites.</b> Le simulateur ne juge pas de vidéo. Il calcule seulement ce que le Code rend déterministe (validité d’une DB, valeur, écarts de forme, pénalités de temps et de ligne). Les critères artistiques et les DA ne sont pas simulés.</p>
      </Card>
      <Segmented label="Niveau" value={lvl} onChange={setLvl} options={[{ v: 'simple', l: 'Simple' }, { v: 'intermediate', l: 'Intermédiaire' }, { v: 'advanced', l: 'Avancé' }]} />
      {list.length ? list.map((s) => (
        <Card key={s.id} onClick={() => setSid(s.id)}><h3>{s.title}</h3><p className="small muted">{s.elements.length} élément(s) · rôles : {s.roles.join(', ')}</p></Card>
      )) : <Empty>Pas encore de scénario à ce niveau.</Empty>}
    </Page>
  );
}

function Sheet({ sc, role, onExit }: { sc: Scenario; role: Role; onExit: () => void }) {
  const c = useContent();
  const [start] = useState(Date.now());
  const sheet = useMemo(() => evaluateDbSequence(sc.elements, c.dbByCode), [sc, c]);
  const [valid, setValid] = useState<Record<string, boolean | undefined>>({});
  const [val, setVal] = useState<Record<string, string>>({});
  const [pen, setPen] = useState<Record<string, string>>({});
  const [single, setSingle] = useState('');
  const [done, setDone] = useState(false);
  const time = sc.durationSec ? timePenalty(sc.durationSec) : null;
  const line = linePenalty(Array.from({ length: sc.lineFaults ?? 0 }, () => ({ kind: 'leave' as const })));
  const num = (s: string | undefined) => (s === undefined || s.trim() === '' ? NaN : +s.replace(',', '.'));

  const finish = async () => {
    setDone(true);
    let n = 0, ok = 0;
    if (role === 'DB') sheet.verdicts.forEach((v) => { n++; if (valid[v.elementId] === v.valid && (!v.valid || round2(num(val[v.elementId])) === v.value)) ok++; });
    if (role === 'E') sheet.verdicts.forEach((v) => { n++; if (round2(num(pen[v.elementId]) || 0) === round2(v.ePenalties.reduce((s, p) => s + p.amount, 0))) ok++; });
    if (role === 'Time') { n = 1; ok = round2(num(single) || 0) === time?.penalty ? 1 : 0; }
    if (role === 'Line') { n = 1; ok = round2(num(single) || 0) === line ? 1 : 0; }
    await logSession({ start, end: Date.now(), mode: 'simulator', items: n, correct: ok, seconds: Math.round((Date.now() - start) / 1000), summary: { scenario: sc.id, role } });
    await touchDay();
  };

  return (
    <div className="sim">
      <Card><p className="small">{sc.intro}</p></Card>
      {(role === 'DB' || role === 'E') && sc.elements.map((el, i) => {
        const v = sheet.verdicts[i];
        const eSum = round2(v.ePenalties.reduce((s, p) => s + p.amount, 0));
        const userOk = role === 'DB' ? valid[el.id] === v.valid && (!v.valid || round2(num(val[el.id])) === v.value) : round2(num(pen[el.id]) || 0) === eSum;
        return (
          <Card key={el.id} className={done ? (userOk ? 'ok-left' : 'ko-left') : ''}>
            <span className="eyebrow">Élément {i + 1}</span>
            <p>{el.label}</p>
            {el.visual && <Visual spec={el.visual} />}
            {!done && role === 'DB' && (
              <div className="sheet-row">
                <Segmented label="Validité" value={valid[el.id] === undefined ? '' : valid[el.id] ? 'y' : 'n'} onChange={(x) => setValid({ ...valid, [el.id]: x === 'y' })} options={[{ v: 'y', l: 'Valide' }, { v: 'n', l: 'Non valide' }]} />
                {valid[el.id] && <label>Valeur<input className="input num" inputMode="decimal" value={val[el.id] ?? ''} onChange={(e) => setVal({ ...val, [el.id]: e.target.value })} placeholder="0.50" /></label>}
              </div>
            )}
            {!done && role === 'E' && <label>Pénalité E pour cet élément<input className="input num" inputMode="decimal" value={pen[el.id] ?? ''} onChange={(e) => setPen({ ...pen, [el.id]: e.target.value })} placeholder="0.00" /></label>}
            {done && (
              <div className="verdict">
                {role === 'DB' ? <p><b>{v.valid ? `Valide · ${v.value.toFixed(2)}` : 'Non valide · 0'}</b>{v.code ? ` (code ${v.code})` : ''} — ta réponse : {valid[el.id] === undefined ? '—' : valid[el.id] ? `valide ${val[el.id] ?? ''}` : 'non valide'}</p>
                  : <p><b>Pénalité E : {eSum.toFixed(2)}</b> — ta réponse : {pen[el.id] || '0'}</p>}
                {(role === 'DB' ? v.reasons : []).map((r, k) => <p key={k} className="small">• {r.text} <RefChip pid={r.ref} /></p>)}
                {v.ePenalties.map((p, k) => <p key={k} className="small">• {p.text} : {p.amount.toFixed(2)} <RefChip pid={p.ref} /></p>)}
              </div>
            )}
          </Card>
        );
      })}
      {role === 'Time' && (
        <Card>
          <p>Durée chronométrée : <b>{sc.durationSec?.toFixed(2)} s</b> (attendu : 1’15” à 1’30”).</p>
          {!done ? <label>Pénalité de temps<input className="input num" inputMode="decimal" value={single} onChange={(e) => setSingle(e.target.value)} /></label>
            : <p><b>{time?.penalty.toFixed(2)}</b> ({time?.seconds} s × 0.05) — ta réponse : {single || '0'}. On compte en secondes entières. {time?.ambiguous && '⚠️ Cas non illustré par le Code : à vérifier.'} <RefChip pid="I.A.2.3" /></p>}
        </Card>
      )}
      {role === 'Line' && (
        <Card>
          <p>{sc.lineFaults ?? 0} sortie(s) du praticable observée(s) (corps ou engin franchissant la limite).</p>
          {!done ? <label>Pénalité de ligne<input className="input num" inputMode="decimal" value={single} onChange={(e) => setSingle(e.target.value)} /></label>
            : <p><b>{line.toFixed(2)}</b> (0.30 par sortie) — ta réponse : {single || '0'} <RefChip pid="I.A.7.2" /></p>}
        </Card>
      )}
      {done && role === 'DB' && (
        <Card className="summary">
          <h3>Carnet DB</h3>
          <p>Valeurs comptées (8 plus hautes) : {sheet.counted.map((x) => x.toFixed(2)).join(' + ') || '—'} = <b>{sheet.dbTotal.toFixed(2)}</b></p>
          {sheet.missingGroups.length > 0 && <p className="small">Groupe(s) absent(s) : {sheet.missingGroups.join(', ')} → pénalité {sheet.groupPenalty.toFixed(2)} <RefChip pid="I.B.2.3.3" /></p>}
        </Card>
      )}
      {done && role === 'E' && <Card className="summary"><h3>Carnet E (fautes liées aux DB)</h3><p>Total : <b>{sheet.eTotal.toFixed(2)}</b></p><p className="tiny muted">Les autres fautes techniques (engin, déplacements, rythme…) ne sont pas décrites dans ce scénario.</p></Card>}
      {!done ? <button className="btn primary block" onClick={finish}>Valider mon carnet</button> : <button className="btn block" onClick={onExit}>Changer de rôle</button>}
    </div>
  );
}
