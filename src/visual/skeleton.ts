/**
 * Parametric 2D gymnast skeleton (side view), forward kinematics.
 * Angles in degrees. Directions are measured from "straight down" (0°), positive = towards the front (right of the screen).
 *  - trunk: 0 = upright, positive = trunk leaning forward, negative = back bend
 *  - leg hip angle: 0 = leg down, 90 = horizontal forward, -90 = horizontal backward, 180 = straight up
 *  - knee: flexion in degrees (0 = straight), bends the shin backward relative to the thigh
 * All illustrations generated from this module are ORIGINAL and NON-OFFICIAL.
 */
export interface LegPose { hip: number; knee: number; role: 'support' | 'free' | 'front' | 'back' }
export interface ArmPose { shoulder: number; elbow: number }
export interface Pose {
  trunk: number; // deg
  head?: number; // extra head tilt
  legs: [LegPose, LegPose];
  arms: [ArmPose, ArmPose];
  airborne?: boolean;
  rootY?: number; // vertical offset of pelvis (units)
  rotationArrow?: number; // degrees of turn to annotate (180/360/720)
  ring?: { leg: 0 | 1 }; // draw closure towards the head (cosmetic)
}

export const L = { thigh: 0.95, shin: 0.95, trunk: 1.15, upper: 0.62, fore: 0.58, head: 0.21, neck: 0.12 };

export type Pt = { x: number; y: number };
const rad = (d: number) => (d * Math.PI) / 180;
/** Direction angle measured from straight down, positive towards +x. y grows downward (SVG). */
export const dirVec = (a: number, len: number): Pt => ({ x: Math.sin(rad(a)) * len, y: Math.cos(rad(a)) * len });
const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });

export interface Solved {
  pelvis: Pt; neck: Pt; headC: Pt; shoulder: Pt;
  legs: { hip: Pt; knee: Pt; foot: Pt; role: LegPose['role']; hipDir: number; shinDir: number }[];
  arms: { elbow: Pt; hand: Pt }[];
}

export function solve(p: Pose): Solved {
  const pelvis = { x: 0, y: -(p.rootY ?? 1.9) };
  // trunk direction: up is 180 from down; leaning forward (positive) rotates toward +x
  const trunkDir = 180 - p.trunk;
  const neck = add(pelvis, dirVec(trunkDir, L.trunk));
  const headC = add(neck, dirVec(trunkDir - (p.head ?? 0), L.neck + L.head));
  const shoulder = add(pelvis, dirVec(trunkDir, L.trunk * 0.92));
  const legs = p.legs.map((lg) => {
    const knee = add(pelvis, dirVec(lg.hip, L.thigh));
    // knee flexion bends the shin "behind" the thigh direction
    const sign = lg.hip >= 0 ? -1 : 1;
    const shinDir = lg.hip + sign * lg.knee;
    const foot = add(knee, dirVec(shinDir, L.shin));
    return { hip: pelvis, knee, foot, role: lg.role, hipDir: lg.hip, shinDir };
  });
  const arms = p.arms.map((a) => {
    const elbow = add(shoulder, dirVec(a.shoulder, L.upper));
    const hand = add(elbow, dirVec(a.shoulder + a.elbow, L.fore));
    return { elbow, hand };
  });
  return { pelvis, neck, headC, shoulder, legs, arms };
}

/** Angle between the two thighs (the "split" opening), in degrees, 0..360 clamped to 0..180+. */
export function legOpening(p: Pose) {
  return Math.abs(p.legs[0].hip - p.legs[1].hip);
}

/** Pose library. `dev` parameters are deviations in degrees from the ideal shape. */
export const poses: Record<string, (q: Record<string, number>) => Pose> = {
  stand: () => ({ trunk: 0, legs: [{ hip: 0, knee: 0, role: 'support' }, { hip: 0, knee: 0, role: 'free' }], arms: [{ shoulder: 160, elbow: 10 }, { shoulder: -160, elbow: -10 }], rootY: 1.9 }),
  /** Split leap: ideal 180°. q.dev = missing degrees (back leg lower). */
  splitLeap: (q) => ({
    trunk: q.trunk ?? 0, airborne: true, rootY: 2.6,
    legs: [{ hip: 90, knee: q.frontKnee ?? 0, role: 'front' }, { hip: -90 + (q.dev ?? 0), knee: q.backKnee ?? 0, role: 'back' }],
    arms: [{ shoulder: 120, elbow: 0 }, { shoulder: -110, elbow: 0 }],
    rotationArrow: q.turn,
  }),
  /** Stag leap: front knee maximally bent, legs 180° apart. q.dev on opening, q.knee front knee flexion. */
  stagLeap: (q) => ({
    trunk: 0, airborne: true, rootY: 2.6,
    legs: [{ hip: 90, knee: q.knee ?? 150, role: 'front' }, { hip: -90 + (q.dev ?? 0), knee: 0, role: 'back' }],
    arms: [{ shoulder: 150, elbow: 0 }, { shoulder: -150, elbow: 0 }],
  }),
  /** Split leap with ring: back leg bent up toward the head; q.gap = degrees missing to close the ring. */
  ringLeap: (q) => ({
    trunk: -25 - (q.trunkBack ?? 0), head: -25, airborne: true, rootY: 2.6,
    legs: [{ hip: 90, knee: 0, role: 'front' }, { hip: -100 - 40 + (q.gap ?? 0), knee: 120 - (q.gap ?? 0), role: 'back' }],
    arms: [{ shoulder: 175, elbow: 0 }, { shoulder: -170, elbow: 0 }],
    ring: { leg: 1 },
  }),
  /** Vertical jump with turn (q.turn), free leg passé (q.passe=1) or straight legs. */
  verticalJump: (q) => ({
    trunk: 0, airborne: true, rootY: 2.4, rotationArrow: q.turn ?? 360,
    legs: [{ hip: 0, knee: 0, role: 'support' }, q.passe ? { hip: 70, knee: 140, role: 'free' } : { hip: 0, knee: 0, role: 'free' }],
    arms: [{ shoulder: 178, elbow: 0 }, { shoulder: -178, elbow: 0 }],
  }),
  /** Arabesque balance: free leg backward at horizontal; q.dev = degrees below horizontal. */
  arabesque: (q) => ({
    trunk: 12, rootY: 1.9,
    legs: [{ hip: 0, knee: q.supportKnee ?? 0, role: 'support' }, { hip: -90 + (q.dev ?? 0), knee: 0, role: 'free' }],
    arms: [{ shoulder: 120, elbow: 0 }, { shoulder: -60, elbow: 0 }],
  }),
  /** Passé balance: free leg passé forward at horizontal; q.dev = thigh below horizontal. */
  passe: (q) => ({
    trunk: 0, rootY: 1.9,
    legs: [{ hip: 0, knee: 0, role: 'support' }, { hip: 90 - (q.dev ?? 0), knee: 135, role: 'free' }],
    arms: [{ shoulder: 175, elbow: 0 }, { shoulder: -175, elbow: 0 }],
  }),
  /** Front split balance (free leg up in front); q.dev = missing degrees from 180. */
  frontSplitBalance: (q) => ({
    trunk: -5, rootY: 1.9,
    legs: [{ hip: 0, knee: 0, role: 'support' }, { hip: 180 - (q.dev ?? 0), knee: 0, role: 'free' }],
    arms: [{ shoulder: 160, elbow: 0 }, { shoulder: -100, elbow: 0 }],
  }),
  /** Cossack jump: one leg straight forward horizontal, other leg bent under (knee forward). */
  cossack: (q) => ({
    trunk: 10, airborne: true, rootY: 2.4,
    legs: [{ hip: 90 - (q.dev ?? 0), knee: 0, role: 'front' }, { hip: 80, knee: 150, role: 'back' }],
    arms: [{ shoulder: 100, elbow: 0 }, { shoulder: -100, elbow: 0 }],
  }),
  pike: (q) => ({
    trunk: 80, airborne: true, rootY: 2.5,
    legs: [{ hip: 90 - (q.dev ?? 0), knee: 0, role: 'front' }, { hip: 88 - (q.dev ?? 0), knee: 0, role: 'back' }],
    arms: [{ shoulder: 95, elbow: 0 }, { shoulder: 90, elbow: 0 }],
  }),
  tuck: () => ({
    trunk: 15, airborne: true, rootY: 2.4, rotationArrow: 360,
    legs: [{ hip: 110, knee: 150, role: 'front' }, { hip: 105, knee: 150, role: 'back' }],
    arms: [{ shoulder: 60, elbow: 60 }, { shoulder: 55, elbow: 60 }],
  }),
};
