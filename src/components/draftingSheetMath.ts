/**
 * Pure geometry and layout math for true-to-scale GOST A4 drafting sheets
 * (210 × 297 mm; frame margins: left 20, right 5, top 5, bottom 5; 15 mm bottom stamp).
 * 1 SVG unit = 1 real millimeter on paper.
 */

import { KinematicSolution, MechanismParams, Vec2 } from '../kinematics/solver';

export const A4_W = 210;
export const A4_H = 297;

/** Usable area strictly inside GOST border and above the 15 mm strip stamp */
export const A4_INNER = {
  xMin: 20,
  xMax: 205,
  yMin: 5,
  yMax: 277,
} as const;

export type PaperSheetId = 'sheet5' | 'sheet6';
export type GuideStepKey =
  | 'pos-0' | 'pos-1' | 'pos-2' | 'pos-3' | 'pos-4' | 'pos-5'
  | 'vel-0' | 'vel-1' | 'vel-2' | 'vel-3' | 'vel-4'
  | 'acc-0' | 'acc-1' | 'acc-2' | 'acc-3' | 'acc-4' | 'acc-5';

export interface Sheet5Points {
  // Position plan Fig. 2 (real scale muL = 0.00125 m/mm)
  pos: {
    A: Vec2; B: Vec2; C: Vec2; D: Vec2; E: Vec2; F: Vec2; G: Vec2;
    S2: Vec2; S3: Vec2; S4: Vec2; S5: Vec2; S6: Vec2;
  };
  // Velocity plan Fig. 3 (real scale muV = 0.01 (m/s)/mm)
  vel: {
    p: Vec2; b: Vec2; c: Vec2; d: Vec2; e: Vec2;
    s2: Vec2; s3: Vec2; s4: Vec2; s5: Vec2; s6: Vec2;
  };
  posOrigin: Vec2;
  velPole: Vec2;
}

export interface Sheet6Points {
  // Compact donor copy of Fig. 2 placed in empty upper-left paper space
  donor: {
    A: Vec2; B: Vec2; C: Vec2; D: Vec2; E: Vec2; F: Vec2; G: Vec2;
  };
  donorScale: number; // mm on sheet per meter of mechanism
  // Acceleration plan Fig. 4 (true scale muA = 0.05 or 0.10 (m/s^2)/mm)
  acc: {
    pi: Vec2;
    b: Vec2;
    nCB: Vec2;
    nCG: Vec2;
    c: Vec2;
    d: Vec2;
    kED: Vec2;
    nEF: Vec2;
    e: Vec2;
    s2: Vec2; s3: Vec2; s4: Vec2; s5: Vec2; s6: Vec2;
  };
  accPole: Vec2;
  muA: number;
}

/** Convert world math (x right, y up) to SVG paper coords (x right, y down). */
export function worldToPaper(origin: Vec2, p: Vec2, mmPerUnit: number): Vec2 {
  return {
    x: origin.x + p.x * mmPerUnit,
    y: origin.y - p.y * mmPerUnit,
  };
}

export function buildSheet5Layout(
  solution: KinematicSolution,
  params: MechanismParams,
): Sheet5Points {
  const mmL = 1 / params.muL; // 800 mm/m
  const mmV = 1 / params.muV; // 100 mm/(m/s)

  // Fig. 2 placed cleanly centered horizontally in Sheet 5 upper zone
  // At phi2 = 80°: A(0,0) -> width 136 mm, height 107.2 mm -> x: 44..180, y: 42.8..150
  const posOrigin: Vec2 = { x: 44, y: 150 };
  const P = solution.points;
  const pos = {
    A: worldToPaper(posOrigin, P.A, mmL),
    B: worldToPaper(posOrigin, P.B, mmL),
    C: worldToPaper(posOrigin, P.C, mmL),
    D: worldToPaper(posOrigin, P.D, mmL),
    E: worldToPaper(posOrigin, P.E, mmL),
    F: worldToPaper(posOrigin, P.F, mmL),
    G: worldToPaper(posOrigin, P.G, mmL),
    S2: worldToPaper(posOrigin, P.S2, mmL),
    S3: worldToPaper(posOrigin, P.S3, mmL),
    S4: worldToPaper(posOrigin, P.S4, mmL),
    S5: worldToPaper(posOrigin, P.S5, mmL),
    S6: worldToPaper(posOrigin, P.S6, mmL),
  };

  // Fig. 3 placed cleanly in lower zone of Sheet 5 (just like student's photo!)
  // At phi2 = 80°: pole p(138, 232) -> b(88.8, 223.3), c(144.7, 221.4), e(137.1, 218.0)
  const velPole: Vec2 = { x: 138, y: 234 };
  const V = solution.vel;
  const vel = {
    p: velPole,
    b: worldToPaper(velPole, V.B, mmV),
    c: worldToPaper(velPole, V.C, mmV),
    d: worldToPaper(velPole, V.D, mmV),
    e: worldToPaper(velPole, V.E, mmV),
    s2: worldToPaper(velPole, V.S2, mmV),
    s3: worldToPaper(velPole, V.S3, mmV),
    s4: worldToPaper(velPole, V.S4, mmV),
    s5: worldToPaper(velPole, V.S5, mmV),
    s6: worldToPaper(velPole, V.S6, mmV),
  };

  return { pos, vel, posOrigin, velPole };
}

export function buildSheet6Layout(
  solution: KinematicSolution,
  params: MechanismParams,
): Sheet6Points {
  const mmA = 1 / params.muA;
  const isCompact = params.muA >= 0.08;

  // Compact donor copy of Fig. 2 sits strictly inside reference box (x=24..100, y=16..74)
  // At phi2=80°: mechanism width=0.17 m, height=0.134 m -> scale 330 mm/m => 56.1 x 44.2 mm (x:31..87.1, y:25.8..70.0)
  const donorScale = 330;
  const donorOrigin: Vec2 = { x: 31, y: 70 };
  const P = solution.points;
  const donor = {
    A: worldToPaper(donorOrigin, P.A, donorScale),
    B: worldToPaper(donorOrigin, P.B, donorScale),
    C: worldToPaper(donorOrigin, P.C, donorScale),
    D: worldToPaper(donorOrigin, P.D, donorScale),
    E: worldToPaper(donorOrigin, P.E, donorScale),
    F: worldToPaper(donorOrigin, P.F, donorScale),
    G: worldToPaper(donorOrigin, P.G, donorScale),
  };

  // Pole position chosen so entire acceleration polygon stays comfortably inside [20..205, 5..277]
  // At muA=0.05: minX=-109.3, maxX=+18.0, down=230.6 -> pole(162, 24) => x:[52.7..180.0], y:[23.8..254.6]
  // At muA=0.10: minX=-54.7, maxX=+9.0, down=115.3 -> pole(148, 108) => x:[93.3..157.0], y:[107.9..223.3]
  const accPole: Vec2 = isCompact ? { x: 148, y: 108 } : { x: 162, y: 24 };
  const A = solution.acc;
  const nCBWorld = { x: A.B.x + A.CB_n.x, y: A.B.y + A.CB_n.y };
  const kEDWorld = { x: A.D.x + A.ED_cor.x, y: A.D.y + A.ED_cor.y };

  const acc = {
    pi: accPole,
    b: worldToPaper(accPole, A.B, mmA),
    nCB: worldToPaper(accPole, nCBWorld, mmA),
    nCG: worldToPaper(accPole, A.CG_n, mmA),
    c: worldToPaper(accPole, A.C, mmA),
    d: worldToPaper(accPole, A.D, mmA),
    kED: worldToPaper(accPole, kEDWorld, mmA),
    nEF: worldToPaper(accPole, A.EF_n, mmA),
    e: worldToPaper(accPole, A.E, mmA),
    s2: worldToPaper(accPole, A.S2, mmA),
    s3: worldToPaper(accPole, A.S3, mmA),
    s4: worldToPaper(accPole, A.S4, mmA),
    s5: worldToPaper(accPole, A.S5, mmA),
    s6: worldToPaper(accPole, A.S6, mmA),
  };

  return { donor, donorScale, acc, accPole, muA: params.muA };
}

/** Smooth cubic ease-in-out clamped to [0, 1]. */
export function easeInOut(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Map raw progress t into a normalized eased sub-phase [start, end] -> [0, 1]. */
export function phase(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return easeInOut((t - start) / (end - start));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPt(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

/** Angle in degrees (SVG screen space: +Y down, clockwise positive). */
export function segAngleDeg(a: Vec2, b: Vec2): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/** Extend a ray centered at `center` along `dir` by `lenBack` and `lenFwd`. */
export function rayEndpoints(
  center: Vec2,
  dir: Vec2,
  lenBack: number,
  lenFwd: number,
): [Vec2, Vec2] {
  const mag = Math.hypot(dir.x, dir.y) || 1;
  const ux = dir.x / mag;
  const uy = dir.y / mag;
  return [
    { x: center.x - ux * lenBack, y: center.y - uy * lenBack },
    { x: center.x + ux * lenFwd, y: center.y + uy * lenFwd },
  ];
}

export function perpScreen(v: Vec2): Vec2 {
  return { x: -v.y, y: v.x };
}

export function sheetForStepKey(key: GuideStepKey): PaperSheetId {
  return key.startsWith('acc-') ? 'sheet6' : 'sheet5';
}
