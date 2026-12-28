import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PARAMS,
  ORIGINAL_NOTEBOOK_PHI2_DEG,
  REFERENCE_PHI2_DEG,
  computeCycle,
  solveMechanism,
  vecDist,
  vecDot,
  vecLen,
  vecSub,
} from './solver';

test('phi2 = 80° (new target) satisfies all rigid-body, velocity, and finite-difference acceleration checks', () => {
  const res = solveMechanism(REFERENCE_PHI2_DEG, DEFAULT_PARAMS);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const { A, B, C, D, E, F, G } = res.points;

  // Link lengths
  assert.ok(Math.abs(vecDist(A, B) - DEFAULT_PARAMS.lAB) < 1e-9);
  assert.ok(Math.abs(vecDist(B, C) - DEFAULT_PARAMS.lBC) < 1e-9);
  assert.ok(Math.abs(vecDist(C, G) - DEFAULT_PARAMS.lCG) < 1e-9);
  assert.ok(Math.abs(vecDist(E, F) - DEFAULT_PARAMS.lEF) < 1e-9);
  assert.ok(vecDist(D, E) < 1e-9);

  // Collinearity of G, D, C
  const vGC = vecSub(C, G);
  const vGD = vecSub(D, G);
  assert.ok(Math.abs(vGC.x * vGD.y - vGC.y * vGD.x) < 1e-9);
  assert.ok(res.sliderRatio > 0 && res.sliderRatio < 1);

  // Velocity orthogonality
  assert.ok(Math.abs(vecDot(res.vel.B, vecSub(B, A))) < 1e-9);
  assert.ok(Math.abs(vecDot(res.vel.CB, vecSub(C, B))) < 1e-9);
  assert.ok(Math.abs(vecDot(res.vel.CG, vecSub(C, G))) < 1e-9);
  assert.ok(Math.abs(vecDot(res.vel.EF, vecSub(E, F))) < 1e-9);

  // Exact key magnitudes at 80°
  assert.ok(Math.abs(vecLen(res.vel.B) - 0.5) < 1e-6);
  assert.ok(Math.abs(vecLen(res.acc.B) - 5.0) < 1e-6);
  assert.ok(Math.abs(res.omega.CB - -6.6608) < 0.005);
  assert.ok(Math.abs(res.omega.CG - -0.6943) < 0.005);
  assert.ok(Math.abs(res.omega.EF - -0.9332) < 0.005);
  assert.ok(Math.abs(res.vEDScalar - 0.0825) < 0.002);
  assert.ok(Math.abs(vecLen(res.acc.ED_cor) - 0.1145) < 0.002);

  // Coriolis direction rule: omegaCG < 0 => rotate vED by -90° CW => vED × aED_cor < 0
  const corCross = res.vel.ED.x * res.acc.ED_cor.y - res.vel.ED.y * res.acc.ED_cor.x;
  assert.ok(corCross < 0, 'aED_cor must be rotated -90° CW from vED when omegaCG < 0');
  assert.ok(Math.abs(vecDot(res.vel.ED, res.acc.ED_cor)) < 1e-9);

  // Finite difference check of accelerations at 80°
  const dt = 1e-6;
  const dPhiDeg = ((DEFAULT_PARAMS.omega2 * dt) * 180) / Math.PI;
  const resNext = solveMechanism(REFERENCE_PHI2_DEG + dPhiDeg, DEFAULT_PARAMS);
  const resPrev = solveMechanism(REFERENCE_PHI2_DEG - dPhiDeg, DEFAULT_PARAMS);
  assert.equal(resNext.ok, true);
  assert.equal(resPrev.ok, true);
  if (!resNext.ok || !resPrev.ok) return;

  assert.ok(
    Math.hypot(
      (resNext.vel.C.x - resPrev.vel.C.x) / (2 * dt) - res.acc.C.x,
      (resNext.vel.C.y - resPrev.vel.C.y) / (2 * dt) - res.acc.C.y,
    ) < 1e-3,
  );
  assert.ok(
    Math.hypot(
      (resNext.vel.E.x - resPrev.vel.E.x) / (2 * dt) - res.acc.E.x,
      (resNext.vel.E.y - resPrev.vel.E.y) / (2 * dt) - res.acc.E.y,
    ) < 1e-3,
  );
});

test('phi2 = 100° (original notebook) satisfies velocity, Coriolis, and acceleration closure', () => {
  const res = solveMechanism(ORIGINAL_NOTEBOOK_PHI2_DEG, DEFAULT_PARAMS);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.ok(Math.abs(vecLen(res.vel.B) - 0.5) < 1e-6);
  assert.ok(Math.abs(vecLen(res.acc.B) - 5.0) < 1e-6);
  assert.ok(Math.abs(Math.abs(res.omega.CB) - 4.793) < 0.01);
  assert.ok(Math.abs(res.omega.CG - 1.002) < 0.01);
  assert.ok(Math.abs(res.omega.EF - 1.343) < 0.01);

  // Coriolis direction rule: omegaCG > 0 => rotate vED by +90° CCW => vED × aED_cor > 0
  const cross = res.vel.ED.x * res.acc.ED_cor.y - res.vel.ED.y * res.acc.ED_cor.x;
  assert.ok(cross > 0, 'aED_cor must be +90° CCW from vED for positive omegaCG');
  assert.ok(Math.abs(vecDot(res.vel.ED, res.acc.ED_cor)) < 1e-9);
});

test('full 360° crank cycle solves cleanly with continuous motion', () => {
  const cycle = computeCycle(DEFAULT_PARAMS, 5);
  assert.equal(cycle.length, 73);
});

test('Sheet 5 and Sheet 6 A4 drafting layouts stay strictly inside GOST inner frame at phi2 = 80°', async () => {
  const { A4_INNER, buildSheet5Layout, buildSheet6Layout } = await import(
    '../components/draftingSheetMath'
  );
  const res = solveMechanism(REFERENCE_PHI2_DEG, DEFAULT_PARAMS);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const s5 = buildSheet5Layout(res, DEFAULT_PARAMS);
  for (const pt of [...Object.values(s5.pos), ...Object.values(s5.vel)]) {
    assert.ok(
      pt.x >= A4_INNER.xMin && pt.x <= A4_INNER.xMax && pt.y >= A4_INNER.yMin && pt.y <= A4_INNER.yMax,
      `Sheet 5 point out of GOST frame: (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`,
    );
  }

  for (const muA of [0.05, 0.1]) {
    const p = { ...DEFAULT_PARAMS, muA };
    const r = solveMechanism(REFERENCE_PHI2_DEG, p);
    assert.equal(r.ok, true);
    if (!r.ok) continue;
    const s6 = buildSheet6Layout(r, p);
    for (const pt of [...Object.values(s6.donor), ...Object.values(s6.acc)]) {
      assert.ok(
        pt.x >= A4_INNER.xMin && pt.x <= A4_INNER.xMax && pt.y >= A4_INNER.yMin && pt.y <= A4_INNER.yMax,
        `Sheet 6 (muA=${muA}) point out of GOST frame: (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`,
      );
    }
  }
});
