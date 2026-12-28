import { KinematicSolution, MechanismParams, Vec2 } from '../kinematics/solver';
import { buildBareAccelerationGeometry } from './bareAccelerationMath';

const PT_PER_MM = 72 / 25.4;
const A4_W_MM = 210;
const A4_H_MM = 297;

export interface BarePdfOptions {
  monochrome?: boolean;
  showCenterDots?: boolean;
  /** Ultra-fine stroke scale (1 = 0.07–0.10 mm hairline) */
  hairlineMm?: number;
  /** Printer shrink compensation factor (e.g. 100 / 96 = 1.04167) */
  printScaleFactor?: number;
}

const f = (n: number) => n.toFixed(3);

/**
 * Pure zero-dependency vector PDF 1.4 generator producing a single A4 portrait
 * page (210 × 297 mm) containing ONLY the bare acceleration plan at exact 1:1
 * physical millimeter scale: ZERO text, ZERO headers/footers, ZERO frame.
 */
export function buildBareAccelerationPdfBytes(
  solution: KinematicSolution,
  params: MechanismParams,
  options: BarePdfOptions = {},
): Uint8Array {
  const {
    monochrome = true,
    showCenterDots = true,
    hairlineMm = 0.1,
    printScaleFactor = 1,
  } = options;
  const geom = buildBareAccelerationGeometry(solution, params, 5, printScaleFactor);
  const { pts, svgWidthMm, svgHeightMm } = geom;

  // Center strictly on 210 × 297 mm A4 page (1 mm === 72/25.4 pt)
  const oxMm = (A4_W_MM - svgWidthMm) / 2;
  const oyMm = (A4_H_MM - svgHeightMm) / 2;

  const toPdf = (p: Vec2): Vec2 => ({
    x: (oxMm + p.x) * PT_PER_MM,
    y: (A4_H_MM - (oyMm + p.y)) * PT_PER_MM,
  });

  const ops: string[] = [];
  ops.push('1 J 1 j'); // round line caps & joins for crisp ultra-fine corners

  const setStroke = (rgb: [number, number, number], widthMm: number) => {
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} RG`);
    ops.push(`${f(widthMm * PT_PER_MM)} w`);
  };
  const setFill = (rgb: [number, number, number]) => {
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
  };

  const mainCol: [number, number, number] = monochrome ? [0, 0, 0] : [0.725, 0.11, 0.11];
  const corCol: [number, number, number] = monochrome ? [0, 0, 0] : [0.706, 0.325, 0.035];
  const couplerCol: [number, number, number] = monochrome ? [0, 0, 0] : [0.2, 0.255, 0.333];
  const dashCol: [number, number, number] = monochrome ? [0.15, 0.15, 0.15] : [0.392, 0.455, 0.545];
  const poleCol: [number, number, number] = [0, 0, 0];

  const drawLine = (a: Vec2, b: Vec2) => {
    const p1 = toPdf(a);
    const p2 = toPdf(b);
    ops.push(`${f(p1.x)} ${f(p1.y)} m ${f(p2.x)} ${f(p2.y)} l S`);
  };

  const drawArrow = (
    from: Vec2,
    to: Vec2,
    color: [number, number, number],
    strokeMm: number,
    headLenMm: number,
    headHalfWMm: number,
  ) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const hl = Math.min(headLenMm, len * 0.45);
    const hw = hl * (headHalfWMm / headLenMm);
    const lineEnd: Vec2 = { x: to.x - ux * hl * 0.72, y: to.y - uy * hl * 0.72 };
    const b1: Vec2 = { x: to.x - ux * hl + px * hw, y: to.y - uy * hl + py * hw };
    const b2: Vec2 = { x: to.x - ux * hl - px * hw, y: to.y - uy * hl - py * hw };

    setStroke(color, strokeMm);
    drawLine(from, lineEnd);

    const t = toPdf(to);
    const p1 = toPdf(b1);
    const p2 = toPdf(b2);
    setFill(color);
    ops.push(`${f(t.x)} ${f(t.y)} m ${f(p1.x)} ${f(p1.y)} l ${f(p2.x)} ${f(p2.y)} l f`);
  };

  const drawDot = (c: Vec2, rMm: number, color: [number, number, number]) => {
    const cp = toPdf(c);
    const r = rMm * PT_PER_MM;
    const k = 0.5522847498 * r;
    setFill(color);
    ops.push(
      `${f(cp.x + r)} ${f(cp.y)} m ` +
        `${f(cp.x + r)} ${f(cp.y + k)} ${f(cp.x + k)} ${f(cp.y + r)} ${f(cp.x)} ${f(cp.y + r)} c ` +
        `${f(cp.x - k)} ${f(cp.y + r)} ${f(cp.x - r)} ${f(cp.y + k)} ${f(cp.x - r)} ${f(cp.y)} c ` +
        `${f(cp.x - r)} ${f(cp.y - k)} ${f(cp.x - k)} ${f(cp.y - r)} ${f(cp.x)} ${f(cp.y - r)} c ` +
        `${f(cp.x + k)} ${f(cp.y - r)} ${f(cp.x + r)} ${f(cp.y - k)} ${f(cp.x + r)} ${f(cp.y)} c f`,
    );
  };

  const thinDash = hairlineMm * 0.72; // ~0.072 mm
  const thinRay = hairlineMm * 0.62; // ~0.062 mm
  const thinMain = hairlineMm; // ~0.10 mm

  // 1. Ultra-fine dashed construction chains
  setStroke(dashCol, thinDash);
  ops.push(`[${f(1.5 * PT_PER_MM)} ${f(1.0 * PT_PER_MM)}] 0 d`);
  drawLine(pts.b, pts.nCB);
  drawLine(pts.nCB, pts.c);
  drawLine(pts.pi, pts.nCG);
  drawLine(pts.nCG, pts.c);
  drawLine(pts.kED, pts.e);
  drawLine(pts.pi, pts.nEF);
  drawLine(pts.nEF, pts.e);

  if (showCenterDots) {
    setStroke(dashCol, thinRay);
    ops.push(`[${f(1.1 * PT_PER_MM)} ${f(0.9 * PT_PER_MM)}] 0 d`);
    drawLine(pts.pi, pts.s3);
  }

  // 2. Solid hairline coupler segment bc
  ops.push('[] 0 d');
  setStroke(couplerCol, thinMain * 0.9);
  drawLine(pts.b, pts.c);

  // 3. Hairline vectors
  drawArrow(pts.d, pts.kED, corCol, thinMain * 0.9, 0.85, 0.28);
  drawArrow(pts.pi, pts.b, mainCol, thinMain, 1.2, 0.36);
  drawArrow(pts.pi, pts.c, mainCol, thinMain, 1.2, 0.36);
  drawArrow(pts.pi, pts.e, mainCol, thinMain, 1.2, 0.36);

  // 4. Pinpoint unlabeled dots
  if (showCenterDots) {
    for (const p of [pts.s2, pts.s3, pts.s4, pts.s6]) {
      drawDot(p, 0.22, couplerCol);
    }
  }
  drawDot(pts.pi, 0.34, poleCol);
  drawDot(pts.b, 0.25, mainCol);
  drawDot(pts.nCB, 0.19, dashCol);
  drawDot(pts.c, 0.25, mainCol);
  drawDot(pts.d, 0.23, corCol);
  drawDot(pts.kED, 0.19, corCol);
  drawDot(pts.e, 0.25, mainCol);

  const stream = ops.join('\n') + '\n';
  const enc = new TextEncoder();
  const streamBytes = enc.encode(stream);

  const pageW = (A4_W_MM * PT_PER_MM).toFixed(3);
  const pageH = (A4_H_MM * PT_PER_MM).toFixed(3);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Contents 4 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${stream}endstream\nendobj\n`,
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(enc.encode(body).length);
    body += obj;
  }
  const xrefPos = enc.encode(body).length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return enc.encode(body);
}
