/**
 * Icon set: rhythmic gymnastics silhouettes and apparatus (original drawings, 48×48 grid).
 * Gymnasts are built from tapered limbs so they stay legible from 20 px (tab bar) to 64 px.
 */
type P = [number, number];

/** Tapered segment from a (width wa) to b (width wb) with round ends, as an SVG path. */
function limb(a: P, wa: number, b: P, wb: number) {
  const [x1, y1] = a, [x2, y2] = b;
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
  const f = (n: number) => n.toFixed(2);
  const ra = wa / 2, rb = wb / 2;
  // quad + round caps as separate closed subpaths (each rendered as its own <path>)
  return `M${f(x1 + nx * ra)},${f(y1 + ny * ra)}L${f(x2 + nx * rb)},${f(y2 + ny * rb)}L${f(x2 - nx * rb)},${f(y2 - ny * rb)}L${f(x1 - nx * ra)},${f(y1 - ny * ra)}Z` + head(x1, y1, ra) + head(x2, y2, rb);
}
const body = (...segs: [P, number, P, number][]) => segs.map(([a, wa, b, wb]) => limb(a, wa, b, wb)).join('');
const head = (x: number, y: number, r = 3.6) => `M${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;

const G = {
  // arabesque with ribbon arm raised (echo of the logo)
  balance: head(22, 9.5) + head(25.3, 7.4, 1.8) + body(
    [[23, 25], 5.2, [21.5, 15], 4.6], [[23, 25], 4.6, [23.5, 33], 3.4], [[23.5, 33], 3.4, [24, 42], 2],
    [[23, 25], 4.4, [31, 21.5], 3.2], [[31, 21.5], 3.2, [41, 17], 1.8],
    [[21.5, 15], 2.2, [17, 9], 1.8], [[17, 9], 1.8, [15.5, 3], 1.5], [[22, 15.5], 2, [28, 13.5], 1.6], [[28, 13.5], 1.6, [34, 10.5], 1.3],
  ),
  // split leap in the air
  leap: head(24, 8) + head(27, 6, 1.7) + body(
    [[24, 24], 5, [23, 14], 4.4], [[24, 24], 4.2, [14, 26], 3.2], [[14, 26], 3.2, [4, 27], 1.8],
    [[24, 24], 4.2, [34, 25], 3.2], [[34, 25], 3.2, [44, 26.5], 1.8],
    [[23, 14.5], 2, [16, 11], 1.6], [[16, 11], 1.6, [9, 9], 1.3], [[24, 14.5], 2, [31, 11], 1.6], [[31, 11], 1.6, [38, 9], 1.3],
  ) + 'M6,40h36v2.4H6Z',
  // pivot in passé, with rotation arc
  pivot: head(24, 7.5) + head(27, 5.6, 1.7) + body(
    [[24, 23], 5, [24, 13], 4.4], [[24, 23], 4.2, [24, 33], 3.2], [[24, 33], 3.2, [24, 41], 1.8],
    [[24, 23], 3.8, [32, 25], 3], [[32, 25], 3, [25, 31], 1.8],
    [[24, 13.5], 2, [18, 7], 1.6], [[18, 7], 1.6, [21, 2.5], 1.3], [[24, 13.5], 2, [30, 7], 1.6], [[30, 7], 1.6, [27, 2.5], 1.3],
  ),
  // standing, arms in a high V: artistry / presentation
  arms: head(24, 9) + head(24, 5, 1.8) + body(
    [[24, 26], 5.4, [24, 15.5], 4.6], [[24, 26], 4.2, [21.5, 34], 3.2], [[21.5, 34], 3.2, [21, 43], 1.8], [[24, 26], 4.2, [27, 34], 3.2], [[27, 34], 3.2, [29, 42.5], 1.8],
    [[23, 16], 2, [17, 10], 1.6], [[17, 10], 1.6, [12, 3], 1.3], [[25, 16], 2, [31, 10], 1.6], [[31, 10], 1.6, [36, 3], 1.3],
  ),
};

const PATHS: Record<string, string> = {
  ...G,
  group: [[8, 0.62], [24, 0.8], [40, 0.62]].map(([cx, s]) => {
    const t = (x: number, y: number): P => [cx + (x - 24) * s, 8 + y * s];
    return head(cx, 8 + 9 * s, 3.6 * s) + body(
      [t(24, 26), 5.4 * s, t(24, 15.5), 4.6 * s], [t(24, 26), 4.2 * s, t(22, 43), 2 * s], [t(24, 26), 4.2 * s, t(28, 43), 2 * s],
      [t(23, 16), 2 * s, t(14, 6), 1.4 * s], [t(25, 16), 2 * s, t(34, 6), 1.4 * s],
    );
  }).join(''),
};

/** Apparatus are drawn with strokes / simple shapes. */
function Apparatus({ name }: { name: string }) {
  switch (name) {
    case 'hoop': return <><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" strokeWidth="4.2" /><path d="M24 8a16 16 0 0 1 16 16" fill="none" stroke="var(--accent-2, currentColor)" strokeWidth="4.2" strokeLinecap="round" /></>;
    case 'ball': return <><circle cx="24" cy="25" r="15" fill="currentColor" /><circle cx="18.5" cy="19.5" r="4.5" fill="#fff" opacity=".45" /></>;
    case 'clubs': return <g fill="currentColor">
      <g transform="rotate(-32 24 22) translate(0 3)"><circle cx="24" cy="5.5" r="2.6" /><path d="M22.6 8h2.8l1.6 9c2.6 4 3.4 9.6 2.3 14.5-.6 3-2.3 5.5-5.3 5.5s-4.7-2.5-5.3-5.5c-1.1-4.9-.3-10.5 2.3-14.5Z" /></g>
      <g transform="rotate(32 24 22) translate(0 3)"><circle cx="24" cy="5.5" r="2.6" /><path d="M22.6 8h2.8l1.6 9c2.6 4 3.4 9.6 2.3 14.5-.6 3-2.3 5.5-5.3 5.5s-4.7-2.5-5.3-5.5c-1.1-4.9-.3-10.5 2.3-14.5Z" opacity=".75" /></g>
    </g>;
    case 'ribbon': return <><path d="M6 44 15 25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /><path d="M15 25c-6-9 6-20 14-14s-4 16 4 21 11-6 9-12" fill="none" stroke="var(--accent-2, currentColor)" strokeWidth="4.2" strokeLinecap="round" /></>;
    case 'rope': return <><path d="M12 40c-6-10-4-28 12-30s18 20 12 30" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /><rect x="8" y="37" width="6" height="9" rx="2.5" fill="var(--accent-2, currentColor)" /><rect x="34" y="37" width="6" height="9" rx="2.5" fill="var(--accent-2, currentColor)" /></>;
    case 'clipboard': return <><rect x="10" y="7" width="28" height="36" rx="4" fill="none" stroke="currentColor" strokeWidth="3.4" /><rect x="18" y="4" width="12" height="7" rx="2.5" fill="currentColor" /><path d="M16 22l4 4 8-9M16 34h16" fill="none" stroke="var(--accent-2, currentColor)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></>;
    default: return null;
  }
}

export type IconName = 'balance' | 'leap' | 'pivot' | 'arms' | 'group' | 'hoop' | 'ball' | 'clubs' | 'ribbon' | 'rope' | 'clipboard';

export function Icon({ name, size = 24, className = '', title }: { name: IconName | string; size?: number; className?: string; title?: string }) {
  const d = PATHS[name];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={`icon ${className}`} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {d ? <g fill="currentColor">{d.split(/(?<=Z)/).map((x, i) => <path key={i} d={x} />)}</g> : <Apparatus name={name} />}
    </svg>
  );
}

export const ICON_NAMES: IconName[] = ['balance', 'leap', 'pivot', 'arms', 'group', 'hoop', 'ball', 'clubs', 'ribbon', 'rope', 'clipboard'];
