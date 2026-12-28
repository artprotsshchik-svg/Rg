import test from 'node:test';
import assert from 'node:assert/strict';
import { solveVariant7, VARIANT7_DEFAULTS } from './variant7Solver';
import { vecAdd, vecCross, vecDist, vecDot, vecLen, vecSub } from './solver';

test('Variant 7 satisfies exact 3-4-5 geometry, velocity, acceleration, and power balance', () => {
  const s = solveVariant7(VARIANT7_DEFAULTS);
  const { A, B, C, D, SCB, SCD } = s.points;

  // Geometry: C lies strictly above D at (0.12, 0.19)
  assert.ok(Math.abs(vecDist(A, B) - 0.1) < 1e-12);
  assert.ok(Math.abs(vecDist(B, C) - 0.15) < 1e-12);
  assert.ok(Math.abs(vecDist(C, D) - 0.29) < 1e-12);
  assert.ok(Math.abs(C.x - 0.12) < 1e-12);
  assert.ok(Math.abs(C.y - 0.19) < 1e-12);

  // Instantaneous translation of coupler BC: omega_CB = 0, v_CB = 0, v_C = v_B = (-1, 0)
  assert.ok(Math.abs(s.omega.CB) < 1e-12);
  assert.ok(vecLen(s.vel.CB) < 1e-12);
  assert.ok(Math.abs(s.vel.B.x - -1) < 1e-12);
  assert.ok(Math.abs(s.vel.C.x - -1) < 1e-12);
  assert.ok(Math.abs(s.omega.CD - 1 / 0.29) < 1e-10);

  // Velocity orthogonality
  assert.ok(Math.abs(vecDot(s.vel.B, vecSub(B, A))) < 1e-12);
  assert.ok(Math.abs(vecDot(s.vel.C, vecSub(C, D))) < 1e-12);

  // Acceleration closure: aB + aCBn + aCBt = aCDn + aCDt = aC
  const viaCB = vecAdd(vecAdd(s.acc.B, s.acc.CB_n), s.acc.CB_t);
  const viaCD = vecAdd(s.acc.CD_n, s.acc.CD_t);
  assert.ok(vecDist(viaCB, s.acc.C) < 1e-12);
  assert.ok(vecDist(viaCD, s.acc.C) < 1e-12);
  assert.ok(vecLen(s.acc.CB_n) < 1e-12);

  // Static equilibrium of Link 3 (CB), Link 4 (CD), and Link 2 (AB)
  const sumF3 = vecAdd(vecAdd(s.reactions.R23, s.reactions.R43), s.forces.F3);
  const sumF4 = vecAdd(vecAdd(s.reactions.R34, s.reactions.R14), s.forces.F4);
  assert.ok(vecLen(sumF3) < 1e-10);
  assert.ok(vecLen(sumF4) < 1e-10);

  const mC3 =
    vecCross(vecSub(B, C), s.reactions.R23) +
    vecCross(vecSub(SCB, C), s.forces.F3) +
    s.forces.MiCB;
  const mC4 =
    vecCross(vecSub(D, C), s.reactions.R14) +
    vecCross(vecSub(SCD, C), s.forces.F4) +
    s.forces.MiCD +
    s.forces.Mps;
  assert.ok(Math.abs(mC3) < 1e-10);
  assert.ok(Math.abs(mC4) < 1e-10);

  // Zhukovsky lever / power balance residual ~ 0
  assert.ok(Math.abs(s.reactions.powerResidual) < 1e-10);
  assert.ok(Math.abs(s.reactions.Mu - 15.512931) < 1e-4);
});
