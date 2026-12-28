/**
 * Exact analytical kinematic + kinetostatic solver for Variant № 7
 * (Четырёхзвенный шарнирный механизм ABCD)
 *
 * Given on assignment card № 7:
 *  - L_AB = 0.1 м, h = 0.1 м (D below A), d = 0.12 м (D right of A)
 *  - L_BC = 0.15 м, L_CD = 0.29 м
 *  - phi = 90° (CCW from +X => AB vertical upward)
 *  - omega_AB = 10 s^-1 (CCW, positive)
 *  - m_CB = 5 kg, m_CD = 3 kg
 *  - M_ps = 40 N*m (CW on link CD, resisting CCW rotation as drawn on card)
 */

import { Vec2, perpCCW, vecAdd, vecCross, vecDot, vecLen, vecMid, vecScale, vecSub } from './solver';

export interface Variant7Params {
  lAB: number;
  lBC: number;
  lCD: number;
  d: number;
  h: number;
  phiDeg: number;
  omegaAB: number;
  epsilonAB: number;
  mCB: number;
  mCD: number;
  /** Magnitude of resistance torque M_пс (applied CW, i.e. negative, opposing CCW rotation) */
  mPsMag: number;
  g: number;
  /** Drafting scales for true-to-scale A4 layout */
  muL: number; // m/mm
  muV: number; // (m/s)/mm
  muA: number; // (m/s^2)/mm
  muF: number; // N/mm
}

export const VARIANT7_DEFAULTS: Variant7Params = {
  lAB: 0.1,
  lBC: 0.15,
  lCD: 0.29,
  d: 0.12,
  h: 0.1,
  phiDeg: 90,
  omegaAB: 10,
  epsilonAB: 0,
  mCB: 5,
  mCD: 3,
  mPsMag: 40,
  g: 9.81,
  // Scale chosen so full 4-bar fits beautifully on A4 portrait with room for velocity/acc plans:
  muL: 0.0025, // 0.29 m -> 116 mm tall, 0.12 m -> 48 mm wide
  muV: 0.02,   // 1.0 m/s -> 50 mm
  muA: 0.2,    // 10 m/s^2 -> 50 mm
  muF: 5.0,    // 200 N -> 40 mm
};

export interface Variant7Solution {
  params: Variant7Params;
  points: {
    A: Vec2;
    B: Vec2;
    C: Vec2;
    D: Vec2;
    SCB: Vec2;
    SCD: Vec2;
  };
  angles: {
    AB: number;
    BC: number;
    CD: number;
  };
  vel: {
    B: Vec2;
    CB: Vec2;
    C: Vec2;
    SCB: Vec2;
    SCD: Vec2;
  };
  omega: {
    AB: number;
    CB: number;
    CD: number;
  };
  acc: {
    B: Vec2;
    B_n: Vec2;
    CB_n: Vec2;
    CB_t: Vec2;
    CB: Vec2;
    CD_n: Vec2;
    CD_t: Vec2;
    C: Vec2;
    SCB: Vec2;
    SCD: Vec2;
  };
  epsilon: {
    AB: number;
    CB: number;
    CD: number;
  };
  forces: {
    GCB: Vec2;
    GCD: Vec2;
    PiCB: Vec2;
    PiCD: Vec2;
    JCB: number;
    JCD: number;
    MiCB: number;
    MiCD: number;
    Mps: number; // signed (-40 N*m, CW)
    F3: Vec2;    // G_CB + P_iCB
    F4: Vec2;    // G_CD + P_iCD
  };
  reactions: {
    R23: Vec2; // force from link 2 onto link 3 at B
    R32: Vec2; // force from link 3 onto link 2 at B
    R43: Vec2; // force from link 4 onto link 3 at C
    R34: Vec2; // force from link 3 onto link 4 at C
    R14: Vec2; // force from ground 1 onto link 4 at D
    /** Balancing torque on crank AB (positive = CCW) */
    Mu: number;
    /** Power balance residual (should be ~0) */
    powerResidual: number;
  };
  /** Exact drafting segment lengths in mm using params scales */
  mm: {
    AB: number;
    BC: number;
    CD: number;
    d: number;
    h: number;
    pb: number;
    pc: number;
    pi_b: number;
    pi_nCD: number;
    pi_c: number;
    b_c: number;
    nCD_c: number;
    pi_sCB: number;
    pi_sCD: number;
  };
}

function solve2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
): [number, number] {
  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-12) {
    throw new Error('Вырожденная система уравнений для варианта №7');
  }
  return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
}

export function solveVariant7(params: Variant7Params = VARIANT7_DEFAULTS): Variant7Solution {
  const { lAB, lBC, lCD, d, h, phiDeg, omegaAB, epsilonAB, mCB, mCD, mPsMag, g, muL, muV, muA } = params;
  const phiRad = (phiDeg * Math.PI) / 180;

  // 1. Positions (A at origin, +X right, +Y up)
  const A: Vec2 = { x: 0, y: 0 };
  const B: Vec2 = { x: lAB * Math.cos(phiRad), y: lAB * Math.sin(phiRad) };
  const D: Vec2 = { x: d, y: -h };

  // Circle (B, lBC) ∩ Circle (D, lCD) -> choose upper-right intersection C matching card № 7
  const BD = vecSub(D, B);
  const dBD = vecLen(BD);
  const aProj = (lBC * lBC - lCD * lCD + dBD * dBD) / (2 * dBD);
  const hh = Math.sqrt(Math.max(0, lBC * lBC - aProj * aProj));
  const uBD = vecScale(BD, 1 / dBD);
  const nBD = perpCCW(uBD);
  const mid = vecAdd(B, vecScale(uBD, aProj));
  const C = vecAdd(mid, vecScale(nBD, hh));

  const SCB = vecMid(B, C);
  const SCD = vecMid(C, D);

  const rAB = vecSub(B, A);
  const rBC = vecSub(C, B);
  const rDC = vecSub(C, D);

  // 2. Velocities
  const vB = vecScale(perpCCW(rAB), omegaAB);
  const tBC = perpCCW(rBC);
  const tDC = perpCCW(rDC);
  const [omegaCB, omegaCD] = solve2x2(tBC.x, -tDC.x, -vB.x, tBC.y, -tDC.y, -vB.y);
  const vCB = vecScale(tBC, omegaCB);
  const vC = vecAdd(vB, vCB);
  const vSCB = vecMid(vB, vC);
  const vSCD = vecScale(vC, 0.5);

  // 3. Accelerations
  const aBn = vecScale(rAB, -omegaAB * omegaAB);
  const aBt = vecScale(perpCCW(rAB), epsilonAB);
  const aB = vecAdd(aBn, aBt);
  const aCBn = vecScale(rBC, -omegaCB * omegaCB);
  const aCDn = vecScale(rDC, -omegaCD * omegaCD);
  const rhs = vecSub(aCDn, vecAdd(aB, aCBn));
  const [epsilonCB, epsilonCD] = solve2x2(tBC.x, -tDC.x, rhs.x, tBC.y, -tDC.y, rhs.y);
  const aCBt = vecScale(tBC, epsilonCB);
  const aCB = vecAdd(aCBn, aCBt);
  const aCDt = vecScale(tDC, epsilonCD);
  const aC = vecAdd(aCDn, aCDt);
  const aSCB = vecMid(aB, aC);
  const aSCD = vecScale(aC, 0.5);

  // 4. Kinetostatics (forces & balancing torque M_u)
  const GCB: Vec2 = { x: 0, y: -mCB * g };
  const GCD: Vec2 = { x: 0, y: -mCD * g };
  const PiCB = vecScale(aSCB, -mCB);
  const PiCD = vecScale(aSCD, -mCD);
  const JCB = (mCB * lBC * lBC) / 12;
  const JCD = (mCD * lCD * lCD) / 12;
  const MiCB = -JCB * epsilonCB;
  const MiCD = -JCD * epsilonCD;
  const Mps = -mPsMag; // CW as drawn on variant card № 7

  const F3 = vecAdd(GCB, PiCB);
  const F4 = vecAdd(GCD, PiCD);

  // Equilibrium of Assur group II (CB + CD):
  // Link 3: cross(B - C, R23) + cross(SCB - C, F3) + MiCB = 0
  // Link 4: cross(D - C, R14) + cross(SCD - C, F4) + MiCD + Mps = 0
  // Group:  R14 = -(F3 + F4) - R23
  const rCB_vec = vecSub(B, C);
  const rCD_vec = vecSub(D, C);
  const mC3 = vecCross(vecSub(SCB, C), F3) + MiCB;
  const mC4 = vecCross(vecSub(SCD, C), F4) + MiCD + Mps;

  const [R23x, R23y] = solve2x2(
    -rCB_vec.y,
    rCB_vec.x,
    -mC3,
    rCD_vec.y,
    -rCD_vec.x,
    -mC4 + vecCross(rCD_vec, vecAdd(F3, F4)),
  );
  const R23: Vec2 = { x: R23x, y: R23y };
  const R32 = vecScale(R23, -1);
  const R43 = vecScale(vecAdd(R23, F3), -1);
  const R34 = vecScale(R43, -1);
  const R14 = vecScale(vecAdd(vecAdd(R23, F3), F4), -1);
  const Mu = -vecCross(rAB, R32);

  // Zhukovsky lever / power balance verification
  const powerResidual =
    Mu * omegaAB +
    vecDot(F3, vSCB) +
    MiCB * omegaCB +
    vecDot(F4, vSCD) +
    (MiCD + Mps) * omegaCD;

  return {
    params,
    points: { A, B, C, D, SCB, SCD },
    angles: {
      AB: Math.atan2(rAB.y, rAB.x),
      BC: Math.atan2(rBC.y, rBC.x),
      CD: Math.atan2(rDC.y, rDC.x),
    },
    vel: { B: vB, CB: vCB, C: vC, SCB: vSCB, SCD: vSCD },
    omega: { AB: omegaAB, CB: omegaCB, CD: omegaCD },
    acc: {
      B: aB,
      B_n: aBn,
      CB_n: aCBn,
      CB_t: aCBt,
      CB: aCB,
      CD_n: aCDn,
      CD_t: aCDt,
      C: aC,
      SCB: aSCB,
      SCD: aSCD,
    },
    epsilon: { AB: epsilonAB, CB: epsilonCB, CD: epsilonCD },
    forces: { GCB, GCD, PiCB, PiCD, JCB, JCD, MiCB, MiCD, Mps, F3, F4 },
    reactions: { R23, R32, R43, R34, R14, Mu, powerResidual },
    mm: {
      AB: lAB / muL,
      BC: lBC / muL,
      CD: lCD / muL,
      d: d / muL,
      h: h / muL,
      pb: vecLen(vB) / muV,
      pc: vecLen(vC) / muV,
      pi_b: vecLen(aB) / muA,
      pi_nCD: vecLen(aCDn) / muA,
      pi_c: vecLen(aC) / muA,
      b_c: vecLen(aCB) / muA,
      nCD_c: vecLen(aCDt) / muA,
      pi_sCB: vecLen(aSCB) / muA,
      pi_sCD: vecLen(aSCD) / muA,
    },
  };
}
