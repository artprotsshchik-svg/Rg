import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PARAMS, solveMechanism } from './solver';
import { buildBareAccelerationGeometry } from '../components/bareAccelerationMath';
import { buildBareAccelerationPdfBytes } from '../components/bareAccelerationPdf';

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(b.x - a.x, b.y - a.y);

test('Bare acceleration plan uses exact 1:1 physical millimeters and fits on A4', () => {
  for (const muA of [0.05, 0.1]) {
    const params = { ...DEFAULT_PARAMS, muA };
    const sol = solveMechanism(80, params);
    assert.equal(sol.ok, true);
    if (!sol.ok) return;

    const g = buildBareAccelerationGeometry(sol, params, 5);
    assert.ok(Math.abs(dist(g.pts.pi, g.pts.b) - sol.draftingMm.pi_b) < 1e-6);
    assert.ok(Math.abs(dist(g.pts.pi, g.pts.c) - sol.draftingMm.g_c) < 1e-6);
    assert.ok(Math.abs(dist(g.pts.d, g.pts.kED) - sol.draftingMm.d_kED) < 1e-6);
    assert.ok(Math.abs(dist(g.pts.pi, g.pts.e) - sol.draftingMm.pi_s5) < 1e-6);

    // Must fit comfortably inside A4 portrait (210 x 297 mm) at 100% scale
    assert.ok(g.svgWidthMm < 205, `width ${g.svgWidthMm}mm exceeds A4`);
    assert.ok(g.svgHeightMm < 292, `height ${g.svgHeightMm}mm exceeds A4`);
  }
});

test('Bare acceleration plan scales strictly 2:1 between muA = 0.05 and muA = 0.10', () => {
  const s05 = solveMechanism(80, { ...DEFAULT_PARAMS, muA: 0.05 });
  const s10 = solveMechanism(80, { ...DEFAULT_PARAMS, muA: 0.1 });
  assert.equal(s05.ok && s10.ok, true);
  if (!s05.ok || !s10.ok) return;

  const g05 = buildBareAccelerationGeometry(s05, { ...DEFAULT_PARAMS, muA: 0.05 }, 0);
  const g10 = buildBareAccelerationGeometry(s10, { ...DEFAULT_PARAMS, muA: 0.1 }, 0);

  assert.ok(Math.abs(g05.drawWidthMm / g10.drawWidthMm - 2) < 1e-6);
  assert.ok(Math.abs(g05.drawHeightMm / g10.drawHeightMm - 2) < 1e-6);
});

test('Bare vector PDF outputs exact A4 MediaBox, valid xref, and zero text objects', () => {
  const sol = solveMechanism(80, { ...DEFAULT_PARAMS, muA: 0.05 });
  assert.equal(sol.ok, true);
  if (!sol.ok) return;

  const bytes = buildBareAccelerationPdfBytes(sol, { ...DEFAULT_PARAMS, muA: 0.05 });
  const pdf = new TextDecoder().decode(bytes);
  assert.ok(pdf.startsWith('%PDF-1.4\n'));
  assert.ok(pdf.includes('/MediaBox [0 0 595.276 841.890]'));
  assert.ok(pdf.includes('/PrintScaling /None'));
  assert.ok(pdf.includes('%%EOF'));
  assert.ok(!/\bBT\b|\bET\b|\bTj\b/.test(pdf), 'PDF must contain zero text operators');
});

test('Printer compensation factor 100/96 scales πb to 104.167 mm and fits on A4', () => {
  const params = { ...DEFAULT_PARAMS, muA: 0.05 };
  const sol = solveMechanism(80, params);
  assert.equal(sol.ok, true);
  if (!sol.ok) return;

  const factor = 100 / 96;
  const g = buildBareAccelerationGeometry(sol, params, 5, factor);
  assert.ok(Math.abs(dist(g.pts.pi, g.pts.b) - 100 * factor) < 1e-6);
  assert.ok(g.svgWidthMm < 205, `compensated width ${g.svgWidthMm}mm exceeds A4`);
  assert.ok(g.svgHeightMm < 292, `compensated height ${g.svgHeightMm}mm exceeds A4`);

  const bytes = buildBareAccelerationPdfBytes(sol, params, { printScaleFactor: factor });
  const pdf = new TextDecoder().decode(bytes);
  assert.ok(pdf.includes('/PrintScaling /None'));
  assert.ok(!/\bBT\b|\bET\b|\bTj\b/.test(pdf));
});
