import { poses, solve, type Pose, type Pt } from './skeleton';
import { getLang, t } from '../i18n/i18n';

/** Fault drawings carrying a written word: a .de / .en version exists next to the French one. */
const WORDED = new Set(['s-lourde', 's-cambre', 's-perte-pas', 'e-perte-pas', 'r-perte-pas', 'r-talon', 'r-glisse']);
import type { VisualSpec } from '../domain/types';
import { DbPictos } from '../ui/Picto';

const S = 60; // px per unit
const tx = (p: Pt) => ({ x: p.x * S, y: p.y * S });

function Arc({ c, a0, a1, r, label }: { c: Pt; a0: number; a1: number; r: number; label: string }) {
  // a0/a1 directions measured from straight down, positive toward +x
  const p = (a: number) => ({ x: c.x + Math.sin((a * Math.PI) / 180) * r, y: c.y + Math.cos((a * Math.PI) / 180) * r });
  const s = p(a0), e = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 0 : 1;
  const mid = p((a0 + a1) / 2 + (Math.abs(a1 - a0) > 180 ? 180 : 0));
  return (
    <g className="fig-arc">
      <path d={`M${s.x},${s.y} A${r},${r} 0 ${large} ${sweep} ${e.x},${e.y}`} fill="none" />
      <text x={mid.x} y={mid.y} textAnchor="middle" dominantBaseline="middle" className="fig-arc-label">{label}</text>
    </g>
  );
}

export function PoseSvg({ pose, annotate = [], size = 220, title }: { pose: Pose; annotate?: string[]; size?: number; title?: string }) {
  const s = solve(pose);
  const P = (p: Pt) => tx(p);
  const pel = P(s.pelvis), nk = P(s.neck), hd = P(s.headC), sh = P(s.shoulder);
  const pts = [s.pelvis, s.neck, s.headC, ...s.legs.flatMap((l) => [l.knee, l.foot]), ...s.arms.flatMap((a) => [a.elbow, a.hand])].map(P);
  const minX = Math.min(...pts.map((p) => p.x)) - 40, maxX = Math.max(...pts.map((p) => p.x)) + 40;
  const floorY = pose.airborne ? Math.min(0, Math.max(...pts.map((p) => p.y)) + 45) : 0; // airborne: show the floor just below the figure
  const minY = Math.min(...pts.map((p) => p.y), floorY - S * 3.4) - 20, maxY = floorY + 20;
  const opening = Math.abs(pose.legs[0].hip - pose.legs[1].hip);
  return (
    <svg className="fig" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} width={size} height={size} role="img" aria-label={title ?? t('Illustration pédagogique')}>
      <title>{title ?? t('Illustration pédagogique générée (non officielle)')}</title>
      <line x1={minX} x2={maxX} y1={floorY} y2={floorY} className={pose.airborne ? 'fig-floor dashed' : 'fig-floor'} />
      {s.arms.map((a, i) => (
        <polyline key={'a' + i} points={`${sh.x},${sh.y} ${P(a.elbow).x},${P(a.elbow).y} ${P(a.hand).x},${P(a.hand).y}`} className="fig-limb fig-arm" />
      ))}
      <line x1={pel.x} y1={pel.y} x2={nk.x} y2={nk.y} className="fig-limb fig-trunk" />
      {s.legs.map((l, i) => (
        <g key={'l' + i}>
          <polyline points={`${pel.x},${pel.y} ${P(l.knee).x},${P(l.knee).y} ${P(l.foot).x},${P(l.foot).y}`} className={`fig-limb fig-leg fig-leg-${l.role}`} />
          <circle cx={P(l.knee).x} cy={P(l.knee).y} r={4.5} className="fig-joint" />
        </g>
      ))}
      <circle cx={pel.x} cy={pel.y} r={5} className="fig-joint" />
      <circle cx={hd.x} cy={hd.y} r={0.21 * S} className="fig-head" />
      {pose.rotationArrow ? (
        <g className="fig-rot">
          <ellipse cx={pel.x} cy={pel.y + 18} rx={46} ry={10} fill="none" />
          <path d={`M${pel.x + 40},${pel.y + 12} l10,4 l-10,5`} />
          <text x={pel.x} y={pel.y + 44} textAnchor="middle">{pose.rotationArrow}°</text>
        </g>
      ) : null}
      {annotate.includes('opening') && (
        <Arc c={pel} a0={pose.legs[1].hip} a1={pose.legs[0].hip} r={46} label={`${Math.round(opening)}°`} />
      )}
      {annotate.includes('horizontal') && <line x1={pel.x - 110} x2={pel.x + 110} y1={pel.y} y2={pel.y} className="fig-guide" />}
      {annotate.includes('vertical') && <line x1={pel.x} x2={pel.x} y1={pel.y - 120} y2={floorY} className="fig-guide" />}
    </svg>
  );
}

export function FloorSvg({ marks }: { marks: { x: number; y: number; kind: 'ok' | 'out' | 'line' }[] }) {
  // 13x13 m floor area, 1 unit = 10px, with 1 m surrounding zone
  const u = 14;
  return (
    <svg className="fig" viewBox={`0 0 ${15 * u} ${15 * u}`} width={220} height={220} role="img" aria-label={t('Praticable 13 x 13 m')}>
      <rect x={0} y={0} width={15 * u} height={15 * u} className="fig-zone" />
      <rect x={u} y={u} width={13 * u} height={13 * u} className="fig-mat" />
      <text x={7.5 * u} y={0.7 * u} textAnchor="middle" className="fig-small">13 m</text>
      {marks.map((m, i) => (
        <circle key={i} cx={(m.x + 1) * u} cy={(m.y + 1) * u} r={5} className={`fig-mark fig-mark-${m.kind}`} />
      ))}
    </svg>
  );
}

export function Visual({ spec, size }: { spec: VisualSpec; size?: number }) {
  if (spec.type === 'picto') {
    if (spec.code) return <figure className="visual"><DbPictos code={spec.code} />{spec.label && <figcaption className="small">{spec.label}</figcaption>}</figure>;
    return (
      <figure className="visual">
        <img className="fault-picto" src={`${import.meta.env.BASE_URL}pictos/fautes/${spec.fault}${getLang() !== 'fr' && WORDED.has(spec.fault ?? '') ? '.' + getLang() : ''}.png`} alt={spec.label ?? ''} loading="lazy" />
        <figcaption className="gen-badge">{t('Variante du dessin de Léa · non officielle')}</figcaption>
      </figure>
    );
  }
  if (spec.type === 'pose') {
    const make = poses[spec.pose];
    if (!make) return <div className="warn">{t('Illustration indisponible :')} {spec.pose}</div>;
    return (
      <figure className="visual">
        <PoseSvg pose={make(spec.params ?? {})} annotate={spec.annotate} size={size} title={spec.label} />
        <figcaption className="gen-badge">{t('Illustration pédagogique générée · non officielle')}</figcaption>
      </figure>
    );
  }
  if (spec.type === 'floor') return <figure className="visual"><FloorSvg marks={spec.marks} /><figcaption className="gen-badge">{t('Schéma pédagogique · non officiel')}</figcaption></figure>;
  return (
    <div className="scorecard">
      <div><span>D</span><b>{spec.d.toFixed(2)}</b></div>
      <div><span>A</span><b>{spec.a.toFixed(2)}</b></div>
      <div><span>E</span><b>{spec.e.toFixed(2)}</b></div>
      <div><span>{t('Pén.')}</span><b>−{spec.pen.toFixed(2)}</b></div>
    </div>
  );
}
