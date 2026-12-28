/**
 * Exact analytical kinematic solver for the 6-bar planar rocker-slider mechanism
 * (Шестизвенный плоско-рычажный кулисный механизм)
 *
 * Structure:
 *  - Base mechanism I (1, 2): Crank AB pivoted at fixed joint A(0, 0)
 *  - Assur group II (3, 4): R-R-R dyad BCG (coupler BC, rocker CG) pivoted at G(la, lc)
 *  - Assur group III (5, 6): P-R dyad DEF (slider 5 along CG with pin D=E, link EF pivoted at F(la + le, lc + ld))
 *
 * Coordinate system:
 *  - Origin A = (0, 0)
 *  - +X to the right, +Y upward
 *  - Positive angles & angular velocities/accelerations are counterclockwise (CCW)
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface MechanismParams {
  /** Horizontal distance A -> G, m */
  la: number;
  /** Vertical distance A -> G, m */
  lc: number;
  /** Vertical distance G -> F, m */
  ld: number;
  /** Horizontal distance G -> F (positive to the right), m */
  le: number;
  /** Length of crank AB (link 2), m */
  lAB: number;
  /** Length of coupler BC (link 3), m */
  lBC: number;
  /** Length of rocker CG (link 4), m */
  lCG: number;
  /** Length of link EF (link 6), m */
  lEF: number;
  /** Input crank angular velocity omega_2, rad/s (positive = CCW) */
  omega2: number;
  /** Input crank angular acceleration epsilon_2, rad/s^2 (positive = CCW) */
  epsilon2: number;
  /** Position plan scale mu_l, m/mm */
  muL: number;
  /** Velocity plan scale mu_v, (m/s)/mm */
  muV: number;
  /** Acceleration plan scale mu_a, (m/s^2)/mm */
  muA: number;
}

export const DEFAULT_PARAMS: MechanismParams = {
  la: 0.158,
  lc: 0.037,
  ld: 0.097,
  le: 0.012,
  lAB: 0.05,
  lBC: 0.084,
  lCG: 0.18,
  lEF: 0.15,
  omega2: 10,
  epsilon2: 0,
  muL: 0.00125,
  muV: 0.01,
  muA: 0.05,
};

export const REFERENCE_PHI2_DEG = 80;
export const ORIGINAL_NOTEBOOK_PHI2_DEG = 100;

export interface KinematicError {
  ok: false;
  stage: 'BCG' | 'DEF' | 'PARAMS';
  message: string;
}

export interface KinematicSolution {
  ok: true;
  phi2Deg: number;
  phi2Rad: number;

  // Positions (meters)
  points: {
    A: Vec2;
    B: Vec2;
    C: Vec2;
    D: Vec2; // point on link 4 coincident with slider pin E
    E: Vec2; // pin on link 5/6
    F: Vec2;
    G: Vec2;
    S2: Vec2;
    S3: Vec2;
    S4: Vec2;
    S5: Vec2;
    S6: Vec2;
  };

  /** Distance from G to D along rocker CG, m */
  lGD: number;
  /** Ratio s = lGD / lCG (0 = at G, 1 = at C) */
  sliderRatio: number;

  /** Link angles in radians (standard CCW from +X) */
  angles: {
    AB: number;
    BC: number;
    CG: number; // angle from G to C
    EF: number; // angle from F to E
  };

  /** Velocities (m/s) */
  vel: {
    B: Vec2;
    C: Vec2;
    CB: Vec2; // v_C - v_B
    CG: Vec2; // v_C - v_G
    D: Vec2;
    E: Vec2;
    ED: Vec2; // v_E - v_D (relative sliding velocity along CG)
    EF: Vec2; // v_E - v_F
    S2: Vec2;
    S3: Vec2;
    S4: Vec2;
    S5: Vec2;
    S6: Vec2;
  };

  /** Signed scalar relative sliding velocity along unit vector G->C, m/s */
  vEDScalar: number;

  /** Angular velocities (rad/s, + = CCW) */
  omega: {
    AB: number; // link 2
    CB: number; // link 3
    CG: number; // link 4 (and link 5)
    EF: number; // link 6
  };

  /** Accelerations (m/s^2) */
  acc: {
    B: Vec2;
    B_n: Vec2;
    B_t: Vec2;
    C: Vec2;
    CB_n: Vec2;
    CB_t: Vec2;
    CB: Vec2;
    CG_n: Vec2;
    CG_t: Vec2;
    CG: Vec2;
    D: Vec2;
    E: Vec2;
    ED_cor: Vec2;
    ED_sl: Vec2; // sliding (relative) acceleration along CG
    EF_n: Vec2;
    EF_t: Vec2;
    EF: Vec2;
    S2: Vec2;
    S3: Vec2;
    S4: Vec2;
    S5: Vec2;
    S6: Vec2;
  };

  /** Signed scalar relative sliding acceleration along unit vector G->C, m/s^2 */
  aEDSlScalar: number;

  /** Angular accelerations (rad/s^2, + = CCW) */
  epsilon: {
    AB: number; // link 2
    CB: number; // link 3
    CG: number; // link 4 (and link 5)
    EF: number; // link 6
  };

  /** Drafting plan segment lengths in mm using params.muL, muV, muA */
  draftingMm: {
    AB: number;
    BC: number;
    CG: number;
    EF: number;
    GD: number;
    a: number;
    c: number;
    d: number;
    e: number;
    pb: number;
    cb: number;
    cg: number;
    gd_v: number;
    ef: number;
    ed: number;
    ps2: number;
    ps3: number;
    ps4: number;
    ps5: number;
    ps6: number;
    pi_b: number;
    b_nCB: number;
    g_nCG: number;
    pi_c: number;
    g_c: number;
    g_d: number;
    d_kED: number;
    f_nEF: number;
    pi_s2: number;
    pi_s3: number;
    pi_s4: number;
    pi_s5: number;
    pi_s6: number;
  };
}

export type KinematicResult = KinematicSolution | KinematicError;

export function vecAdd(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function vecSub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function vecScale(a: Vec2, s: number): Vec2 {
  return { x: a.x * s, y: a.y * s };
}

export function vecMid(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

export function vecLen(a: Vec2): number {
  return Math.hypot(a.x, a.y);
}

export function vecDist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function vecDot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

/** 2D scalar cross product a × b = ax*by - ay*bx */
export function vecCross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

/** Rotation by +90° (CCW): (-y, x) */
export function perpCCW(a: Vec2): Vec2 {
  return { x: -a.y, y: a.x };
}

/**
 * Solve 2x2 linear system:
 *  a1*x + b1*y = c1
 *  a2*x + b2*y = c2
 */
function solve2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
): [number, number] | null {
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-12) return null;
  return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
}

export function solveMechanism(
  phi2Deg: number,
  params: MechanismParams = DEFAULT_PARAMS,
): KinematicResult {
  const { la, lc, ld, le, lAB, lBC, lCG, lEF, omega2, epsilon2, muL, muV, muA } = params;

  if (
    lAB <= 0 ||
    lBC <= 0 ||
    lCG <= 0 ||
    lEF <= 0 ||
    muL <= 0 ||
    muV <= 0 ||
    muA <= 0
  ) {
    return {
      ok: false,
      stage: 'PARAMS',
      message: 'Длины звеньев и масштабные коэффициенты должны быть положительными.',
    };
  }

  const phi2Rad = (phi2Deg * Math.PI) / 180;

  // 1. Fixed joints and crank endpoint B
  const A: Vec2 = { x: 0, y: 0 };
  const G: Vec2 = { x: la, y: lc };
  const F: Vec2 = { x: la + le, y: lc + ld };
  const B: Vec2 = {
    x: lAB * Math.cos(phi2Rad),
    y: lAB * Math.sin(phi2Rad),
  };

  // 2. Assur group II (BCG): circle (B, lBC) ∩ circle (G, lCG)
  const BG = vecSub(G, B);
  const dBG = vecLen(BG);
  if (dBG < 1e-9 || dBG > lBC + lCG || dBG < Math.abs(lBC - lCG)) {
    return {
      ok: false,
      stage: 'BCG',
      message: `Группа Ассура II (BCG) не замыкается при φ₂ = ${phi2Deg.toFixed(1)}° (BG = ${(dBG * 1000).toFixed(1)} мм).`,
    };
  }

  const a_proj = (lBC * lBC - lCG * lCG + dBG * dBG) / (2 * dBG);
  const hSq = lBC * lBC - a_proj * a_proj;
  const h = Math.sqrt(Math.max(0, hSq));

  const uBG = vecScale(BG, 1 / dBG);
  const pMid = vecAdd(B, vecScale(uBG, a_proj));
  // For the reference configuration (Fig. 1 & 2), C lies on the upper/left side of B->G (+perpCCW).
  const nBG = perpCCW(uBG);
  const C: Vec2 = vecAdd(pMid, vecScale(nBG, h));

  // 3. Assur group III (DEF): slider D=E on line through G and C, distance lEF from F
  const GC = vecSub(C, G);
  const uGC = vecScale(GC, 1 / lCG); // unit vector G -> C
  const nGC = perpCCW(uGC); // unit vector perpendicular to CG (CCW from G->C)

  // Point P(s) = G + s * uGC, solve |P(s) - F|^2 = lEF^2
  const GF = vecSub(G, F);
  const proj = vecDot(GF, uGC);
  const perpDistSq = vecDot(GF, GF) - proj * proj;
  const disc = lEF * lEF - perpDistSq;
  if (disc < 0) {
    return {
      ok: false,
      stage: 'DEF',
      message: `Группа Ассура III (DEF) не замыкается при φ₂ = ${phi2Deg.toFixed(1)}° (расстояние от F до CG превышает lEF).`,
    };
  }

  const sqrtDisc = Math.sqrt(Math.max(0, disc));
  // Choose the intersection that places E/D between G and C (closer to C, matching Fig. 1 & 2: s ≈ 0.159 m)
  const s1 = -proj + sqrtDisc;
  const s2 = -proj - sqrtDisc;
  // Pick the branch closest to the segment [0, lCG] and favoring the upper-left side (larger s in reference)
  const lGD = s1;
  const inRange2 = s2 >= 0 && s2 <= lCG;
  const inRange1 = s1 >= 0 && s1 <= lCG;
  const selectedS = inRange1 ? s1 : inRange2 ? s2 : Math.abs(s1 - lCG * 0.8) < Math.abs(s2 - lCG * 0.8) ? s1 : s2;

  const D: Vec2 = vecAdd(G, vecScale(uGC, selectedS));
  const E: Vec2 = { x: D.x, y: D.y };
  const sliderRatio = selectedS / lCG;

  // Centers of mass (midpoints of bars; slider S5 coincides with D,E)
  const S2 = vecMid(A, B);
  const S3 = vecMid(B, C);
  const S4 = vecMid(C, G);
  const S5: Vec2 = { x: E.x, y: E.y };
  const S6 = vecMid(E, F);

  // Vectors along links
  const rAB = vecSub(B, A);
  const rBC = vecSub(C, B);
  const rGC = vecSub(C, G);
  const rGD = vecSub(D, G);
  const rFE = vecSub(E, F);

  // 4. VELOCITIES
  // v_B = omega2 × rAB
  const vB = vecScale(perpCCW(rAB), omega2);

  // For BCG: vB + omegaCB * perpCCW(rBC) = omegaCG * perpCCW(rGC)
  const tBC = perpCCW(rBC);
  const tGC = perpCCW(rGC);
  const omegaSol = solve2x2(tBC.x, -tGC.x, -vB.x, tBC.y, -tGC.y, -vB.y);
  if (!omegaSol) {
    return {
      ok: false,
      stage: 'BCG',
      message: `Особое (мертвое) положение группы BCG при φ₂ = ${phi2Deg.toFixed(1)}°.`,
    };
  }
  const [omegaCB, omegaCG] = omegaSol;
  const vCB = vecScale(tBC, omegaCB);
  const vCG = vecScale(tGC, omegaCG);
  const vC = vecAdd(vB, vCB);

  // Point D on link 4: v_D = omegaCG × rGD
  const vD = vecScale(perpCCW(rGD), omegaCG);

  // For DEF: vD + vEDScalar * uGC = omegaEF * perpCCW(rFE)
  const tFE = perpCCW(rFE);
  const defVelSol = solve2x2(uGC.x, -tFE.x, -vD.x, uGC.y, -tFE.y, -vD.y);
  if (!defVelSol) {
    return {
      ok: false,
      stage: 'DEF',
      message: `Особое положение группы DEF при φ₂ = ${phi2Deg.toFixed(1)}°.`,
    };
  }
  const [vEDScalar, omegaEF] = defVelSol;
  const vED = vecScale(uGC, vEDScalar);
  const vEF = vecScale(tFE, omegaEF);
  const vE = vecAdd(vD, vED);

  // Center of mass velocities
  const vS2 = vecScale(vB, 0.5);
  const vS3 = vecMid(vB, vC);
  const vS4 = vecScale(vC, 0.5);
  const vS5 = { x: vE.x, y: vE.y };
  const vS6 = vecScale(vE, 0.5);

  // 5. ACCELERATIONS
  const aBn = vecScale(rAB, -omega2 * omega2);
  const aBt = vecScale(perpCCW(rAB), epsilon2);
  const aB = vecAdd(aBn, aBt);

  // Normal accelerations for BCG
  const aCBn = vecScale(rBC, -omegaCB * omegaCB);
  const aCGn = vecScale(rGC, -omegaCG * omegaCG);

  // aB + aCBn + epsilonCB * tBC = aCGn + epsilonCG * tGC
  const rhsBCG = vecSub(aCGn, vecAdd(aB, aCBn));
  const epsSol = solve2x2(tBC.x, -tGC.x, rhsBCG.x, tBC.y, -tGC.y, rhsBCG.y);
  if (!epsSol) {
    return {
      ok: false,
      stage: 'BCG',
      message: `Вырожденная система ускорений BCG при φ₂ = ${phi2Deg.toFixed(1)}°.`,
    };
  }
  const [epsilonCB, epsilonCG] = epsSol;
  const aCBt = vecScale(tBC, epsilonCB);
  const aCB = vecAdd(aCBn, aCBt);
  const aCGt = vecScale(tGC, epsilonCG);
  const aCG = vecAdd(aCGn, aCGt);
  const aC = vecAdd(aB, aCB);

  // Acceleration of point D on link 4 (by similarity with C on CG)
  const aD = vecScale(aC, selectedS / lCG);

  // Coriolis acceleration: a_ED^cor = 2 * omegaCG × vED
  // In 2D: omega × v = omega * perpCCW(v)
  const aEDCor = vecScale(perpCCW(vED), 2 * omegaCG);

  // Normal acceleration of EF
  const aEFn = vecScale(rFE, -omegaEF * omegaEF);

  // aD + aEDCor + aEDSlScalar * uGC = aEFn + epsilonEF * tFE
  const rhsDEF = vecSub(aEFn, vecAdd(aD, aEDCor));
  const defAccSol = solve2x2(uGC.x, -tFE.x, rhsDEF.x, uGC.y, -tFE.y, rhsDEF.y);
  if (!defAccSol) {
    return {
      ok: false,
      stage: 'DEF',
      message: `Вырожденная система ускорений DEF при φ₂ = ${phi2Deg.toFixed(1)}°.`,
    };
  }
  const [aEDSlScalar, epsilonEF] = defAccSol;
  const aEDSl = vecScale(uGC, aEDSlScalar);
  const aEFt = vecScale(tFE, epsilonEF);
  const aEF = vecAdd(aEFn, aEFt);
  const aE = vecAdd(vecAdd(aD, aEDCor), aEDSl);

  // Center of mass accelerations
  const aS2 = vecScale(aB, 0.5);
  const aS3 = vecMid(aB, aC);
  const aS4 = vecScale(aC, 0.5);
  const aS5 = { x: aE.x, y: aE.y };
  const aS6 = vecScale(aE, 0.5);

  const draftingMm = {
    AB: lAB / muL,
    BC: lBC / muL,
    CG: lCG / muL,
    EF: lEF / muL,
    GD: Math.abs(selectedS) / muL,
    a: la / muL,
    c: lc / muL,
    d: ld / muL,
    e: le / muL,
    pb: vecLen(vB) / muV,
    cb: vecLen(vCB) / muV,
    cg: vecLen(vCG) / muV,
    gd_v: vecLen(vD) / muV,
    ef: vecLen(vEF) / muV,
    ed: vecLen(vED) / muV,
    ps2: vecLen(vS2) / muV,
    ps3: vecLen(vS3) / muV,
    ps4: vecLen(vS4) / muV,
    ps5: vecLen(vS5) / muV,
    ps6: vecLen(vS6) / muV,
    pi_b: vecLen(aB) / muA,
    b_nCB: vecLen(aCBn) / muA,
    g_nCG: vecLen(aCGn) / muA,
    pi_c: vecLen(aC) / muA,
    g_c: vecLen(aCG) / muA,
    g_d: vecLen(aD) / muA,
    d_kED: vecLen(aEDCor) / muA,
    f_nEF: vecLen(aEFn) / muA,
    pi_s2: vecLen(aS2) / muA,
    pi_s3: vecLen(aS3) / muA,
    pi_s4: vecLen(aS4) / muA,
    pi_s5: vecLen(aS5) / muA,
    pi_s6: vecLen(aS6) / muA,
  };

  return {
    ok: true,
    phi2Deg,
    phi2Rad,
    points: { A, B, C, D, E, F, G, S2, S3, S4, S5, S6 },
    lGD: lGD === selectedS ? lGD : selectedS,
    sliderRatio,
    angles: {
      AB: Math.atan2(rAB.y, rAB.x),
      BC: Math.atan2(rBC.y, rBC.x),
      CG: Math.atan2(rGC.y, rGC.x),
      EF: Math.atan2(rFE.y, rFE.x),
    },
    vel: {
      B: vB,
      C: vC,
      CB: vCB,
      CG: vCG,
      D: vD,
      E: vE,
      ED: vED,
      EF: vEF,
      S2: vS2,
      S3: vS3,
      S4: vS4,
      S5: vS5,
      S6: vS6,
    },
    vEDScalar,
    omega: {
      AB: omega2,
      CB: omegaCB,
      CG: omegaCG,
      EF: omegaEF,
    },
    acc: {
      B: aB,
      B_n: aBn,
      B_t: aBt,
      C: aC,
      CB_n: aCBn,
      CB_t: aCBt,
      CB: aCB,
      CG_n: aCGn,
      CG_t: aCGt,
      CG: aCG,
      D: aD,
      E: aE,
      ED_cor: aEDCor,
      ED_sl: aEDSl,
      EF_n: aEFn,
      EF_t: aEFt,
      EF: aEF,
      S2: aS2,
      S3: aS3,
      S4: aS4,
      S5: aS5,
      S6: aS6,
    },
    aEDSlScalar,
    epsilon: {
      AB: epsilon2,
      CB: epsilonCB,
      CG: epsilonCG,
      EF: epsilonEF,
    },
    draftingMm,
  };
}

export interface CyclePoint {
  phi2Deg: number;
  vB: number;
  vC: number;
  vE: number;
  vED: number;
  vS2: number;
  vS3: number;
  vS4: number;
  vS5: number;
  vS6: number;
  omegaCB: number;
  omegaCG: number;
  omegaEF: number;
  aC: number;
  aE: number;
  aEDCor: number;
  aEDSl: number;
  epsilonCB: number;
  epsilonCG: number;
  epsilonEF: number;
  sliderMm: number;
}

export function computeCycle(
  params: MechanismParams = DEFAULT_PARAMS,
  stepDeg = 2,
): CyclePoint[] {
  const out: CyclePoint[] = [];
  for (let phi = 0; phi <= 360; phi += stepDeg) {
    const res = solveMechanism(phi, params);
    if (!res.ok) continue;
    out.push({
      phi2Deg: phi,
      vB: vecLen(res.vel.B),
      vC: vecLen(res.vel.C),
      vE: vecLen(res.vel.E),
      vED: res.vEDScalar,
      vS2: vecLen(res.vel.S2),
      vS3: vecLen(res.vel.S3),
      vS4: vecLen(res.vel.S4),
      vS5: vecLen(res.vel.S5),
      vS6: vecLen(res.vel.S6),
      omegaCB: res.omega.CB,
      omegaCG: res.omega.CG,
      omegaEF: res.omega.EF,
      aC: vecLen(res.acc.C),
      aE: vecLen(res.acc.E),
      aEDCor: vecLen(res.acc.ED_cor),
      aEDSl: res.aEDSlScalar,
      epsilonCB: res.epsilon.CB,
      epsilonCG: res.epsilon.CG,
      epsilonEF: res.epsilon.EF,
      sliderMm: res.lGD * 1000,
    });
  }
  return out;
}

/** Formats direction as Russian engineering label */
export function dirLabel(omega: number): string {
  if (Math.abs(omega) < 1e-4) return '≈ 0';
  return omega > 0 ? '↺ против часовой' : '↻ по часовой';
}
