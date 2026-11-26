/**
 * Icon set (original drawings, 48×48 grid), in the spirit of the app logo:
 * fine ink lines + one fuchsia accent (var(--accent-2)), slender gymnast silhouettes.
 * One icon per section of the app, plus one per learning module.
 */
import type { ReactNode } from 'react';

type P = [number, number];
const f = (n: number) => n.toFixed(2);
const dot = (x: number, y: number, r: number) => `M${f(x - r)},${f(y)}a${f(r)},${f(r)} 0 1 0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1 0 ${f(-2 * r)},0Z`;
/** Tapered limb: quad + round caps, as closed subpaths. */
function limb(a: P, wa: number, b: P, wb: number) {
  const [x1, y1] = a, [x2, y2] = b;
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / L, ny = (x2 - x1) / L, ra = wa / 2, rb = wb / 2;
  return `M${f(x1 + nx * ra)},${f(y1 + ny * ra)}L${f(x2 + nx * rb)},${f(y2 + ny * rb)}L${f(x2 - nx * rb)},${f(y2 - ny * rb)}L${f(x1 - nx * ra)},${f(y1 - ny * ra)}Z` + dot(x1, y1, ra) + dot(x2, y2, rb);
}
type Seg = [P, number, P, number];
const fig = (headAt: P, r: number, segs: Seg[], bun?: P) =>
  [dot(headAt[0], headAt[1], r), bun ? dot(bun[0], bun[1], r * 0.5) : '', ...segs.map(([a, wa, b, wb]) => limb(a, wa, b, wb))].join('');
const Fill = ({ d, accent }: { d: string; accent?: boolean }) => (
  <g className={accent ? 'i-acf' : 'i-fill'}>{d.split(/(?<=Z)/).filter(Boolean).map((x, i) => <path key={i} d={x} />)}</g>
);

// ── slender gymnasts ───────────────────────────────────────────────
/** standing split, back arched, leg held: the logo's pose */
const SPLIT = fig([19.5, 16], 2.6, [
  [[24, 27], 3.6, [21, 19.5], 3.2], [[24, 27], 3.2, [25, 36], 2.4], [[25, 36], 2.4, [25.5, 44], 1.3],
  [[24, 27], 3, [26.5, 15], 2.3], [[26.5, 15], 2.3, [28, 3.5], 1.2],
  [[21.5, 19.5], 1.5, [25.5, 13], 1.2], [[25.5, 13], 1.2, [27, 9], 1],
], [17.6, 13.8]);
const LEAP = fig([25, 11.5], 2.5, [
  [[24, 25], 3.6, [24.5, 15.5], 3.2], [[24, 25], 3, [14, 26], 2.3], [[14, 26], 2.3, [4, 27.5], 1.2],
  [[24, 25], 3, [34, 25], 2.3], [[34, 25], 2.3, [44, 27], 1.2],
  [[24, 16], 1.4, [16, 12], 1.1], [[16, 12], 1.1, [9, 11], 0.9], [[25, 16], 1.4, [32, 12], 1.1], [[32, 12], 1.1, [39, 10], 0.9],
], [27.4, 10]);
const PIVOT = fig([24, 8.5], 2.5, [
  [[24, 24], 3.6, [24, 14], 3.2], [[24, 24], 3, [24, 34], 2.3], [[24, 34], 2.3, [24, 42], 1.2],
  [[24, 24], 2.8, [31, 26], 2.1], [[31, 26], 2.1, [25, 31.5], 1.2],
  [[24, 14.5], 1.4, [18.5, 8], 1.1], [[18.5, 8], 1.1, [21, 3.5], 0.9], [[24, 14.5], 1.4, [29.5, 8], 1.1], [[29.5, 8], 1.1, [27, 3.5], 0.9],
], [26.4, 6.8]);
const ARMS = fig([24, 10], 2.5, [
  [[24, 26], 3.8, [24, 16], 3.2], [[24, 26], 2.8, [22, 35], 2.1], [[22, 35], 2.1, [21.5, 44], 1.1], [[24, 26], 2.8, [27, 35], 2.1], [[27, 35], 2.1, [29.5, 43.5], 1.1],
  [[23, 16.5], 1.4, [17, 10], 1.1], [[17, 10], 1.1, [13, 3.5], 0.9], [[25, 16.5], 1.4, [31, 10], 1.1], [[31, 10], 1.1, [35, 3.5], 0.9],
], [24, 6.6]);
const BALANCE = fig([20.5, 10.5], 2.5, [
  [[23, 25], 3.6, [21.5, 15.5], 3.2], [[23, 25], 3, [23.5, 34], 2.3], [[23.5, 34], 2.3, [24, 43], 1.2],
  [[23, 25], 3, [32, 21], 2.3], [[32, 21], 2.3, [42, 16], 1.2],
  [[21.5, 16], 1.4, [15, 12], 1.1], [[15, 12], 1.1, [9, 10], 0.9], [[22, 16], 1.4, [27, 11], 1.1], [[27, 11], 1.1, [30, 6], 0.9],
], [18.4, 8.4]);
const mini = (cx: number, s: number) => {
  const t = (x: number, y: number): P => [cx + (x - 24) * s, 6 + y * s];
  return fig(t(24, 10), 2.6 * s, [
    [t(24, 26), 3.8 * s, t(24, 16), 3.2 * s], [t(24, 26), 2.8 * s, t(21.5, 44), 1.2 * s], [t(24, 26), 2.8 * s, t(28, 44), 1.2 * s],
    [t(23, 16.5), 1.4 * s, t(14, 5), 0.9 * s], [t(25, 16.5), 1.4 * s, t(34, 5), 0.9 * s],
  ]);
};

// ── line helpers ────────────────────────────────────────────────────
const L = ({ d, w = 2 }: { d: string; w?: number }) => <path d={d} className="i-ln" strokeWidth={w} />;
const A = ({ d, w = 2.2 }: { d: string; w?: number }) => <path d={d} className="i-ac" strokeWidth={w} />;

const ICONS: Record<string, () => ReactNode> = {
  // sections
  home: () => <><A d="M10 30c-4-10 2-21 14-23" w={1.8} /><A d="M38 18c4 10-2 21-14 23" w={1.8} /><Fill d={SPLIT} /></>,
  learn: () => <><L d="M5 13c7-2 13-1 19 3v24c-6-4-12-5-19-3Z" /><L d="M43 13c-7-2-13-1-19 3v24c6-4 12-5 19-3Z" /><A d="M31 12v15l3-2.4 3 2.4V11.6" w={1.8} /></>,
  review: () => <><L d="M14 9h22a3 3 0 0 1 3 3v24" /><rect x="8" y="14" width="26" height="28" rx="3" className="i-ln" strokeWidth="2" /><A d="M15 30c0-5 3-8 7-8s6 3 6 6-2 5-5 5" w={1.8} /><A d="M21 30l-6 0 0-6" w={1.8} /></>,
  tests: () => <><rect x="10" y="7" width="28" height="36" rx="3.5" className="i-ln" strokeWidth="2" /><L d="M19 5h10v5H19Z" /><A d="M16 22l4 4 8-9" w={2.2} /><L d="M16 33h16M16 38h10" w={1.6} /></>,
  progress: () => <><L d="M8 41h32" w={1.6} /><L d="M12 41V31M20 41V25M28 41V19M36 41V13" w={2.4} /><A d="M8 26c8-2 14-8 18-14 3-4 8-6 13-5" w={1.8} /><circle cx="40" cy="7" r="3" className="i-acf" /></>,
  simulator: () => <><L d="M6 38h36M10 38v5M38 38v5" w={2} /><rect x="9" y="27" width="30" height="11" rx="2" className="i-ln" strokeWidth="2" /><A d="M15 32.5h3M21 32.5h.01M24 32.5h3M30 32.5h3" w={2.4} /><Fill d={fig([24, 6], 2.2, [[[24, 19], 3, [24, 10.5], 2.6], [[24, 19], 2.4, [16, 20], 1.4], [[24, 19], 2.4, [32, 19.5], 1.4], [[24, 11], 1.2, [18, 7], 0.9], [[24, 11], 1.2, [30, 7], 0.9]])} /></>,
  library: () => <><L d="M7 42h34" w={1.8} /><rect x="9" y="12" width="6" height="30" rx="1" className="i-ln" strokeWidth="1.8" /><rect x="17" y="8" width="6" height="34" rx="1" className="i-ln" strokeWidth="1.8" /><path d="M27.5 13.5l5.6-1.6 7.8 27.4-5.6 1.6Z" className="i-ac" strokeWidth="1.8" /><L d="M17 16h6M9 18h6" w={1.4} /></>,
  errors: () => <><circle cx="24" cy="24" r="17" className="i-ln" strokeWidth="1.8" /><circle cx="24" cy="24" r="10" className="i-ln" strokeWidth="1.6" /><circle cx="24" cy="24" r="4" className="i-acf" /><L d="M33 15l9-9M37 6h5v5" w={1.8} /></>,
  favorites: () => <><path d="M24 6l5.3 11 12 1.6-8.8 8.3 2.2 11.9L24 33l-10.7 5.8 2.2-11.9-8.8-8.3 12-1.6Z" className="i-ln" strokeWidth="1.8" strokeLinejoin="round" /><A d="M24 33c-2 5 1 8 5 9" w={1.8} /></>,
  settings: () => <><circle cx="24" cy="24" r="6" className="i-ac" strokeWidth="1.8" /><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5" className="i-ln" strokeWidth="1.8" /><circle cx="24" cy="24" r="13" className="i-ln" strokeWidth="1.8" /></>,
  daily: () => <><circle cx="24" cy="24" r="17" className="i-ln" strokeWidth="1.8" /><A d="M24 14v10l7 4" w={2} /></>,
  // modules
  fundamentals: () => <><rect x="6" y="28" width="36" height="14" rx="1" className="i-ln" strokeWidth="1.6" transform="skewX(-20) translate(8 0)" /><Fill d={ARMS} /></>,
  db: () => <Fill d={LEAP} />,
  apparatus: () => <><circle cx="17" cy="27" r="11" className="i-ln" strokeWidth="2" /><circle cx="32" cy="34" r="6" className="i-acf" /><L d="M33 6l8 16M38 5l-3 18" w={2} /><circle cx="32.5" cy="5.5" r="1.6" className="i-fill" /><circle cx="38.5" cy="4.5" r="1.6" className="i-fill" /></>,
  rotation: () => <><Fill d={PIVOT} /><A d="M10 34c-3 4 4 8 14 8s17-4 14-8" w={1.8} /><A d="M36 31l2.6 3.2-4 .6" w={1.8} /></>,
  da: () => <><L d="M7 44l13-19" w={1.8} /><A d="M20 25c-9-3-10-13-3-16s14 2 12 9-11 7-11 1 9-8 15-4 7 12 1 17" w={2.2} /></>,
  artistry: () => <><Fill d={BALANCE} /><A d="M38 30v10" w={1.6} /><circle cx="35.5" cy="40.5" r="2.6" className="i-acf" /><A d="M38 30l6-2v4" w={1.6} /></>,
  execution: () => <><Fill d={SPLIT} /><A d="M33 34l4 4 8-9" w={2.2} /></>,
  juniors: () => <><Fill d={mini(24, 0.8)} /><circle cx="36" cy="14" r="4.5" className="i-acf" /></>,
  groups: () => <><Fill d={mini(7, 0.55) + mini(16, 0.65) + mini(32, 0.65) + mini(41, 0.55)} /><Fill d={mini(24, 0.75)} accent /></>,
  // apparatus (kept for illustrations)
  hoop: () => <><circle cx="24" cy="24" r="16" className="i-ln" strokeWidth="2.4" /><A d="M24 8a16 16 0 0 1 16 16" w={2.4} /></>,
  ball: () => <><circle cx="24" cy="25" r="14" className="i-acf" /><path d="M16.5 20a8 8 0 0 1 6-6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity=".7" /></>,
  ribbon: () => <><L d="M8 44l12-20" w={1.8} /><A d="M20 24c-8-10 4-20 12-14s-2 14 6 16 6-8 2-12" w={2.4} /></>,
  clubs: () => <><L d="M14 40l14-24M34 40l-14-24" w={1.8} /><path d="M27 17l4-8a3 3 0 0 1 5 2.6l-4.6 7.6Z" className="i-acf" /><path d="M21 17l-4-8a3 3 0 0 0-5 2.6l4.6 7.6Z" className="i-fill" /><circle cx="14" cy="41" r="1.8" className="i-fill" /><circle cx="34" cy="41" r="1.8" className="i-acf" /></>,
  rope: () => <><A d="M14 36c-8-6-6-22 10-24s18 14 10 24" w={2} /><L d="M12 35l-2 6M36 35l2 6" w={2.6} /></>,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, className = '', title }: { name: string; size?: number; className?: string; title?: string }) {
  const draw = ICONS[name];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={`icon ${className}`} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {draw ? draw() : null}
    </svg>
  );
}

export const ICON_NAMES = Object.keys(ICONS);
