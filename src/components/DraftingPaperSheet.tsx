/**
 * True-to-scale interactive GOST A4 drafting paper sheet (210 × 297 mm)
 * rendering the progressive step-by-step construction with real instrument
 * transfer animations directly between Fig. 2 and Fig. 3 (Sheet 5) or
 * donor Fig. 2 and Fig. 4 (Sheet 6).
 */

import React from 'react';
import { KinematicSolution, MechanismParams, Vec2 } from '../kinematics/solver';
import {
  A4_H,
  A4_W,
  GuideStepKey,
  PaperSheetId,
  buildSheet5Layout,
  buildSheet6Layout,
  lerp,
  lerpPt,
  perpScreen,
  phase,
  rayEndpoints,
  segAngleDeg,
} from './draftingSheetMath';
import {
  CompassTool,
  PencilTip,
  ProtractorTool,
  RulerTool,
  SetSquareTool,
  TransferGuideRay,
} from './DraftingInstruments';

interface DraftingPaperSheetProps {
  sheet: PaperSheetId;
  activeStep: GuideStepKey;
  /** Animation progress 0..1 for the currently active step */
  progress: number;
  solution: KinematicSolution;
  params: MechanismParams;
  showMillimeterGrid: boolean;
  showInstruments: boolean;
}

const ORDERED_STEPS: GuideStepKey[] = [
  'pos-0', 'pos-1', 'pos-2', 'pos-3', 'pos-4', 'pos-5',
  'vel-0', 'vel-1', 'vel-2', 'vel-3', 'vel-4',
  'acc-0', 'acc-1', 'acc-2', 'acc-3', 'acc-4', 'acc-5',
];

function stepOrder(key: GuideStepKey): number {
  return ORDERED_STEPS.indexOf(key);
}

const PAPER_BG = '#FCFBF7';
const INK = '#1E293B';
const GRAPHITE = '#334155';
const BLUE = '#1D4ED8';
const GREEN = '#047857';
const RED = '#B91C1C';
const AMBER = '#B45309';

function GroundSupportMm({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth={0.45} fill="none">
      <path d={`M ${x - 3.6} ${y + 3.4} L ${x} ${y} L ${x + 3.6} ${y + 3.4} Z`} fill={PAPER_BG} />
      <line x1={x - 5} y1={y + 3.4} x2={x + 5} y2={y + 3.4} strokeWidth={0.55} />
      {[-3.8, -1.9, 0, 1.9, 3.8].map((dx) => (
        <line key={dx} x1={x + dx} y1={y + 3.4} x2={x + dx - 1.3} y2={y + 5.1} strokeWidth={0.35} />
      ))}
    </g>
  );
}

function JointDot({
  p,
  label,
  dx = 0,
  dy = -3.4,
  anchor = 'middle',
  size = 3.2,
  color = INK,
  r = 1.0,
  filled = false,
}: {
  p: Vec2;
  label?: string;
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
  color?: string;
  r?: number;
  filled?: boolean;
}) {
  return (
    <g>
      <circle
        cx={p.x}
        cy={p.y}
        r={r}
        fill={filled ? color : PAPER_BG}
        stroke={color}
        strokeWidth={0.5}
      />
      {label && (
        <text
          x={p.x + dx}
          y={p.y + dy}
          textAnchor={anchor}
          fontSize={size}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill={color}
          style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 1.1 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function PaperArrow({
  from,
  to,
  color,
  width = 0.65,
  progress = 1,
  dashed = false,
}: {
  from: Vec2;
  to: Vec2;
  color: string;
  width?: number;
  progress?: number;
  dashed?: boolean;
}) {
  if (progress <= 0.01) return null;
  const cur = lerpPt(from, to, progress);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.2) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(2.6, Math.max(1.2, len * 0.35));
  const showHead = progress > 0.22;
  const px = -uy;
  const py = ux;

  return (
    <g>
      <line
        x1={from.x}
        y1={from.y}
        x2={cur.x}
        y2={cur.y}
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dashed ? '1.6 1.2' : undefined}
        strokeLinecap="round"
      />
      {showHead && (
        <polygon
          points={`${cur.x},${cur.y} ${cur.x - ux * head + px * head * 0.36},${cur.y - uy * head + py * head * 0.36} ${cur.x - ux * head - px * head * 0.36},${cur.y - uy * head - py * head * 0.36}`}
          fill={color}
        />
      )}
    </g>
  );
}

function OmegaArcMm({
  center,
  r,
  startDeg,
  omega,
  label,
  labelOffset = { x: 0, y: 0 },
  progress = 1,
}: {
  center: Vec2;
  r: number;
  startDeg: number; // math CCW deg
  omega: number;
  label: string;
  labelOffset?: Vec2;
  progress?: number;
}) {
  if (progress <= 0.05) return null;
  const sweep = (omega >= 0 ? 48 : -48) * progress;
  const endDeg = startDeg + sweep;
  const sr = (startDeg * Math.PI) / 180;
  const er = (endDeg * Math.PI) / 180;
  const sx = center.x + r * Math.cos(sr);
  const sy = center.y - r * Math.sin(sr);
  const ex = center.x + r * Math.cos(er);
  const ey = center.y - r * Math.sin(er);
  const sweepFlag = omega >= 0 ? 0 : 1;
  // tangent vector at endpoint in SVG coords
  const tangAngle = er + (omega >= 0 ? Math.PI / 2 : -Math.PI / 2);
  const ux = Math.cos(tangAngle);
  const uy = -Math.sin(tangAngle);
  const px = -uy;
  const py = ux;
  const h = 2.0;

  return (
    <g>
      <path
        d={`M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 0 ${sweepFlag} ${ex.toFixed(2)} ${ey.toFixed(2)}`}
        fill="none"
        stroke={BLUE}
        strokeWidth={0.48}
      />
      {progress > 0.3 && (
        <polygon
          points={`${ex},${ey} ${ex - ux * h + px * h * 0.4},${ey - uy * h + py * h * 0.4} ${ex - ux * h - px * h * 0.4},${ey - uy * h - py * h * 0.4}`}
          fill={BLUE}
        />
      )}
      {progress > 0.6 && (
        <text
          x={center.x + (r + 3.4) * Math.cos((sr + er) / 2) + labelOffset.x}
          y={center.y - (r + 3.4) * Math.sin((sr + er) / 2) + labelOffset.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={2.8}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill={BLUE}
          style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 1.0 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function SheetFrame({
  sheetNumber,
  showGrid,
  title,
}: {
  sheetNumber: number;
  showGrid: boolean;
  title: string;
}) {
  return (
    <g>
      <defs>
        <pattern id={`mm-1-${sheetNumber}`} width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#EAE6DA" strokeWidth="0.14" />
        </pattern>
        <pattern id={`mm-5-${sheetNumber}`} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill={`url(#mm-1-${sheetNumber})`} />
          <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#DFDAD0" strokeWidth="0.22" />
        </pattern>
        <pattern id={`mm-10-${sheetNumber}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill={`url(#mm-5-${sheetNumber})`} />
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#D1CBC0" strokeWidth="0.3" />
        </pattern>
      </defs>

      {/* Real ivory paper background */}
      <rect x={0} y={0} width={A4_W} height={A4_H} fill={PAPER_BG} />

      <clipPath id={`gost-clip-${sheetNumber}`}>
        <rect x={20} y={5} width={185} height={272} />
      </clipPath>

      {/* Millimeter graph grid strictly inside usable sheet area */}
      {showGrid && (
        <rect
          x={20}
          y={5}
          width={185}
          height={272}
          fill={`url(#mm-10-${sheetNumber})`}
        />
      )}

      {/* Subtle sheet cut border */}
      <rect x={0.2} y={0.2} width={A4_W - 0.4} height={A4_H - 0.4} fill="none" stroke="#CBD5E1" strokeWidth={0.35} />

      {/* Authentic GOST inner border: left 20, right 5, top 5, bottom 5 */}
      <rect x={20} y={5} width={185} height={287} fill="none" stroke={INK} strokeWidth={0.7} />

      {/* Bottom 15 mm GOST strip stamp (matches Sheet 5 photo) */}
      <g transform="translate(20, 277)">
        <rect x={0} y={0} width={185} height={15} fill={PAPER_BG} stroke={INK} strokeWidth={0.65} />
        {/* Left columns: Изм | Лист | № докум. | Подп. | Дата */}
        {[7, 17, 40, 55, 65].map((x) => (
          <line key={x} x1={x} y1={0} x2={x} y2={15} stroke={INK} strokeWidth={0.45} />
        ))}
        <line x1={0} y1={5} x2={65} y2={5} stroke={INK} strokeWidth={0.35} />
        <line x1={0} y1={10} x2={65} y2={10} stroke={INK} strokeWidth={0.45} />
        <g fontSize={2.4} fontFamily="var(--font-sans)" fill={INK} textAnchor="middle">
          <text x={3.5} y={13.5}>Изм.</text>
          <text x={12} y={13.5}>Лист</text>
          <text x={28.5} y={13.5}>№ докум.</text>
          <text x={47.5} y={13.5}>Подп.</text>
          <text x={60} y={13.5}>Дата</text>
        </g>

        {/* Center title area */}
        <text
          x={120}
          y={6.4}
          textAnchor="middle"
          fontSize={3.1}
          fontFamily="var(--font-sans)"
          fontWeight={600}
          fill={INK}
        >
          {title}
        </text>
        <text
          x={120}
          y={11.8}
          textAnchor="middle"
          fontSize={2.6}
          fontFamily="var(--font-mono)"
          fill="#475569"
        >
          ГГТУ им. П.О. Сухого · гр. ТГ-21 · φ₂ = 80°
        </text>

        {/* Right sheet number cell */}
        <line x1={175} y1={0} x2={175} y2={15} stroke={INK} strokeWidth={0.55} />
        <line x1={175} y1={6} x2={185} y2={6} stroke={INK} strokeWidth={0.45} />
        <text x={180} y={4.2} textAnchor="middle" fontSize={2.3} fontFamily="var(--font-sans)" fill={INK}>
          Лист
        </text>
        <text
          x={180}
          y={12.4}
          textAnchor="middle"
          fontSize={5.2}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill={INK}
        >
          {sheetNumber}
        </text>
      </g>
    </g>
  );
}

/** Draw an animated circular compass arc in SVG coordinates. */
function arcPathD(c: Vec2, r: number, startDegSvg: number, endDegSvg: number): string {
  const s = (startDegSvg * Math.PI) / 180;
  const e = (endDegSvg * Math.PI) / 180;
  const x1 = c.x + r * Math.cos(s);
  const y1 = c.y + r * Math.sin(s);
  const x2 = c.x + r * Math.cos(e);
  const y2 = c.y + r * Math.sin(e);
  const sweep = endDegSvg >= startDegSvg ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 ${sweep} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function DraftingPaperSheet({
  sheet,
  activeStep,
  progress,
  solution,
  params,
  showMillimeterGrid,
  showInstruments,
}: DraftingPaperSheetProps) {
  const curIdx = stepOrder(activeStep);
  const isDone = (k: GuideStepKey) => stepOrder(k) < curIdx;
  const isActive = (k: GuideStepKey) => activeStep === k;

  const pOf = (k: GuideStepKey) => (isDone(k) ? 1 : isActive(k) ? progress : 0);

  if (sheet === 'sheet5') {
    const { pos, vel } = buildSheet5Layout(solution, params);
    const { A, B, C, E, F, G, S2, S3, S4, S6 } = pos;
    const { p, b, c, d, e, s2, s3, s4, s6 } = vel;

    const p0 = pOf('pos-0');
    const p1 = pOf('pos-1');
    const p2 = pOf('pos-2');
    const p3 = pOf('pos-3');
    const p4 = pOf('pos-4');
    const p5 = pOf('pos-5');
    const v0 = pOf('vel-0');
    const v1 = pOf('vel-1');
    const v2 = pOf('vel-2');
    const v3 = pOf('vel-3');
    const v4 = pOf('vel-4');

    // Helper points for orthogonal coordinate construction of A->G->F
    const AGcorner = { x: G.x, y: A.y };
    const GFcorner = { x: F.x, y: G.y };

    // Compass arc math in SVG deg
    const angBC = segAngleDeg(B, C);
    const angGC = segAngleDeg(G, C);
    const angFE = segAngleDeg(F, E);
    const rBC = Math.hypot(C.x - B.x, C.y - B.y);
    const rCG = Math.hypot(C.x - G.x, C.y - G.y);
    const rEF = Math.hypot(E.x - F.x, E.y - F.y);

    // Subtle unit velocity arrow on Fig. 2 for vB
    const vBAngle = segAngleDeg(p, b);
    const vBOnFig2Tip = {
      x: B.x + Math.cos((vBAngle * Math.PI) / 180) * 14,
      y: B.y + Math.sin((vBAngle * Math.PI) / 180) * 14,
    };

    const sliderAngleDeg = segAngleDeg(G, C);

    // Transfer animation parameters for vel-0 (⊥ AB -> pole p)
    const v0Align = phase(v0, 0, 0.28);
    const v0Slide = phase(v0, 0.28, 0.62);
    const v0Draw = phase(v0, 0.62, 1);

    // Transfer animation parameters for vel-1 (⊥ BC -> b, then ⊥ CG -> p)
    const v1aSlide = phase(v1, 0.1, 0.32);
    const v1aDraw = phase(v1, 0.32, 0.48);
    const v1bSlide = phase(v1, 0.56, 0.78);
    const v1bDraw = phase(v1, 0.78, 0.96);
    const [bcRay1, bcRay2] = rayEndpoints(b, perpScreen({ x: C.x - B.x, y: C.y - B.y }), 12, 72);
    const [cgRay1, cgRay2] = rayEndpoints(p, perpScreen({ x: C.x - G.x, y: C.y - G.y }), 12, 26);

    // Transfer animation parameters for vel-3 (∥ CG -> d, then ⊥ EF -> p)
    const v3aSlide = phase(v3, 0.1, 0.32);
    const v3aDraw = phase(v3, 0.32, 0.48);
    const v3bSlide = phase(v3, 0.56, 0.78);
    const v3bDraw = phase(v3, 0.78, 0.96);
    const [cgPar1, cgPar2] = rayEndpoints(d, { x: C.x - G.x, y: C.y - G.y }, 16, 18);
    const [efRay1, efRay2] = rayEndpoints(p, perpScreen({ x: E.x - F.x, y: E.y - F.y }), 6, 26);

    return (
      <svg
        viewBox={`0 0 ${A4_W} ${A4_H}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Лист 5 формата А4 с анимацией построения плана положений и плана скоростей"
        data-testid="paper-sheet-5"
      >
        <SheetFrame
          sheetNumber={5}
          showGrid={showMillimeterGrid}
          title="План положений (Рис. 2) и план скоростей (Рис. 3)"
        />

        {/* Top margin metadata line inside frame */}
        <text x={26} y={13} fontSize={3} fontFamily="var(--font-mono)" fill="#64748B">
          Масштабы: μl = {params.muL} м/мм · μv = {params.muV} (м/с)/мм · 1 клетка = 5 мм
        </text>

        {/* ===== FIG. 2: POSITION PLAN (TRUE SCALE ON SHEET 5) ===== */}
        <g>
          {/* Step pos-0: orthogonal coordinate construction A -> G -> F */}
          {p0 > 0 && (
            <g>
              {(() => {
                const sA = phase(p0, 0, 0.35);
                const sC = phase(p0, 0.35, 0.55);
                const sE = phase(p0, 0.55, 0.72);
                const sD = phase(p0, 0.72, 0.92);
                const dimColor = isActive('pos-0') ? BLUE : '#CBD5E1';
                const dimDash = isActive('pos-0') ? '2.2 1.4' : '1.4 1.6';
                return (
                  <g opacity={isActive('pos-0') ? 0.95 : 0.45}>
                    <line x1={A.x} y1={A.y} x2={lerp(A.x, AGcorner.x, sA)} y2={A.y} stroke={dimColor} strokeWidth={0.45} strokeDasharray={dimDash} />
                    {sC > 0 && (
                      <line x1={AGcorner.x} y1={AGcorner.y} x2={G.x} y2={lerp(AGcorner.y, G.y, sC)} stroke={dimColor} strokeWidth={0.45} strokeDasharray={dimDash} />
                    )}
                    {sE > 0 && (
                      <line x1={G.x} y1={G.y} x2={lerp(G.x, GFcorner.x, sE)} y2={G.y} stroke={dimColor} strokeWidth={0.45} strokeDasharray={dimDash} />
                    )}
                    {sD > 0 && (
                      <line x1={GFcorner.x} y1={GFcorner.y} x2={F.x} y2={lerp(GFcorner.y, F.y, sD)} stroke={dimColor} strokeWidth={0.45} strokeDasharray={dimDash} />
                    )}
                    {isActive('pos-0') && (
                      <g fontSize={2.8} fontFamily="var(--font-mono)" fontWeight={600} fill={BLUE}>
                        {sA > 0.3 && (
                          <text x={(A.x + G.x) / 2} y={A.y + 4.4} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                            a = {solution.draftingMm.a.toFixed(1)} мм
                          </text>
                        )}
                        {sC > 0.4 && (
                          <text x={G.x + 2.5} y={(A.y + G.y) / 2 + 1} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                            c={solution.draftingMm.c.toFixed(1)}
                          </text>
                        )}
                        {sE > 0.4 && (
                          <text x={G.x - 1} y={G.y - 2.6} textAnchor="end" style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                            e={solution.draftingMm.e.toFixed(1)}→
                          </text>
                        )}
                        {sD > 0.4 && (
                          <text x={F.x + 2.5} y={(G.y + F.y) / 2 + 1} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                            d={solution.draftingMm.d.toFixed(1)}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })()}
              <JointDot p={A} label="A" dx={-3.5} dy={-2} anchor="end" />
              {p0 > 0.5 && <JointDot p={G} label="G" dx={3.4} dy={-1.8} anchor="start" />}
              {p0 > 0.88 && <JointDot p={F} label="F" dx={3.2} dy={-1.8} anchor="start" />}
            </g>
          )}

          {/* Step pos-1: Crank AB under 80° */}
          {p1 > 0 && (
            <g>
              {isActive('pos-1') && (
                <line x1={A.x} y1={A.y} x2={A.x + 28} y2={A.y} stroke={BLUE} strokeWidth={0.35} strokeDasharray="1.8 1.2" />
              )}
              {(() => {
                const drawT = phase(p1, 0.48, 0.95);
                const endB = lerpPt(A, B, drawT);
                return (
                  <>
                    <line x1={A.x} y1={A.y} x2={endB.x} y2={endB.y} stroke={BLUE} strokeWidth={1.05} strokeLinecap="round" />
                    {drawT >= 0.95 && <JointDot p={B} label="B" dx={-3.6} dy={0.8} anchor="end" color={BLUE} />}
                  </>
                );
              })()}
              {/* Permanent angle arc after pos-1 */}
              {isDone('pos-1') && (
                <g>
                  <line x1={A.x} y1={A.y} x2={A.x + 16} y2={A.y} stroke="#94A3B8" strokeWidth={0.3} strokeDasharray="1.2 1" />
                  <path
                    d={arcPathD(A, 11, -80, 0)}
                    fill="none"
                    stroke={BLUE}
                    strokeWidth={0.38}
                  />
                  <text x={A.x + 12.5} y={A.y - 6} fontSize={2.6} fontFamily="var(--font-mono)" fill={BLUE}>
                    φ₂=80°
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Step pos-2: Compass arcs to intersect at C */}
          {p2 > 0 && (
            <g>
              {(() => {
                const arc1 = phase(p2, 0.08, 0.46);
                const arc2 = phase(p2, 0.52, 0.92);
                const s1 = angBC - 26;
                const e1 = lerp(s1, angBC + 18, arc1);
                const s2 = angGC + 14;
                const e2 = lerp(s2, angGC - 14, arc2);
                return (
                  <g>
                    {arc1 > 0 && (
                      <path
                        d={arcPathD(B, rBC, s1, e1)}
                        fill="none"
                        stroke={isActive('pos-2') ? BLUE : '#CBD5E1'}
                        strokeWidth={isActive('pos-2') ? 0.5 : 0.28}
                        strokeDasharray="2 1.2"
                      />
                    )}
                    {arc2 > 0 && (
                      <path
                        d={arcPathD(G, rCG, s2, e2)}
                        fill="none"
                        stroke={isActive('pos-2') ? GREEN : '#CBD5E1'}
                        strokeWidth={isActive('pos-2') ? 0.5 : 0.28}
                        strokeDasharray="2 1.2"
                      />
                    )}
                    {p2 > 0.9 && (
                      <JointDot p={C} label="C" dx={-3.5} dy={-2.5} anchor="end" r={1.15} />
                    )}
                  </g>
                );
              })()}
            </g>
          )}

          {/* Step pos-3: Solid links BC & CG + ground hatches */}
          {p3 > 0 && (
            <g>
              <line
                x1={B.x} y1={B.y}
                x2={lerp(B.x, C.x, phase(p3, 0, 0.45))}
                y2={lerp(B.y, C.y, phase(p3, 0, 0.45))}
                stroke={INK} strokeWidth={0.95} strokeLinecap="round"
              />
              {p3 > 0.35 && (
                <line
                  x1={G.x} y1={G.y}
                  x2={lerp(G.x, C.x, phase(p3, 0.35, 0.9))}
                  y2={lerp(G.y, C.y, phase(p3, 0.35, 0.9))}
                  stroke={INK} strokeWidth={0.95} strokeLinecap="round"
                />
              )}
              <GroundSupportMm x={A.x} y={A.y} />
              <GroundSupportMm x={G.x} y={G.y} />
              <GroundSupportMm x={F.x} y={F.y} />
            </g>
          )}

          {/* Step pos-4: Compass arc from F to locate slider D, E + draw EF & block */}
          {p4 > 0 && (
            <g>
              {(() => {
                const arcT = phase(p4, 0.06, 0.55);
                const sA = angFE - 14;
                const eA = lerp(sA, angFE + 14, arcT);
                const drawEF = phase(p4, 0.55, 0.92);
                return (
                  <>
                    <path
                      d={arcPathD(F, rEF, sA, eA)}
                      fill="none"
                      stroke={isActive('pos-4') ? AMBER : '#CBD5E1'}
                      strokeWidth={isActive('pos-4') ? 0.5 : 0.28}
                      strokeDasharray="2 1.2"
                    />
                    {drawEF > 0 && (
                      <line
                        x1={F.x} y1={F.y}
                        x2={lerp(F.x, E.x, drawEF)}
                        y2={lerp(F.y, E.y, drawEF)}
                        stroke={INK} strokeWidth={0.95} strokeLinecap="round"
                      />
                    )}
                    {p4 > 0.72 && (
                      <g transform={`translate(${E.x.toFixed(2)}, ${E.y.toFixed(2)}) rotate(${sliderAngleDeg.toFixed(2)})`}>
                        <rect x={-5.2} y={-2.8} width={10.4} height={5.6} rx={0.6} fill={PAPER_BG} stroke={INK} strokeWidth={0.65} />
                        <line x1={-5.2} y1={0} x2={5.2} y2={0} stroke="#CBD5E1" strokeWidth={0.3} strokeDasharray="1 0.8" />
                      </g>
                    )}
                    {p4 > 0.82 && (
                      <JointDot p={E} label="D,E,S₅" dx={0} dy={7.2} anchor="middle" r={1.05} size={2.9} />
                    )}
                  </>
                );
              })()}
            </g>
          )}

          {/* Re-draw clean hinge circles above link strokes */}
          {p3 > 0 && <JointDot p={A} r={1.0} />}
          {p3 > 0 && <JointDot p={B} r={1.0} color={BLUE} />}
          {p3 > 0 && <JointDot p={C} r={1.0} />}
          {p3 > 0 && <JointDot p={G} r={1.0} />}
          {p3 > 0 && <JointDot p={F} r={1.0} />}

          {/* Step pos-5: Centers of mass S2..S6 and vB arrow */}
          {p5 > 0 && (
            <g>
              {[
                { pt: S2, label: 'S₂', dx: -3.2, dy: 0.6 },
                { pt: S3, label: 'S₃', dx: -3.5, dy: 0.6 },
                { pt: S4, label: 'S₄', dx: 0, dy: 4.5 },
                { pt: S6, label: 'S₆', dx: 0, dy: -3.5 },
              ].map((s, idx) => (
                p5 > idx * 0.16 && (
                  <JointDot key={s.label} p={s.pt} label={s.label} dx={s.dx} dy={s.dy} r={0.8} filled color={GRAPHITE} size={2.7} />
                )
              ))}
              <PaperArrow from={B} to={vBOnFig2Tip} color={GREEN} width={0.55} progress={phase(p5, 0.55, 1)} />
              {p5 > 0.8 && (
                <text x={vBOnFig2Tip.x - 1.5} y={vBOnFig2Tip.y - 2} fontSize={2.7} fontFamily="var(--font-mono)" fontWeight={600} fill={GREEN} textAnchor="end">
                  vB
                </text>
              )}
            </g>
          )}

          {/* Step vel-4: Transferred omega arcs & vED arrow back onto Fig. 2 */}
          {v4 > 0 && (
            <g>
              <OmegaArcMm center={B} r={10} startDeg={72} omega={solution.omega.CB} label="ωCB" labelOffset={{ x: 2.5, y: 1 }} progress={phase(v4, 0.25, 0.7)} />
              <OmegaArcMm center={G} r={15} startDeg={135} omega={solution.omega.CG} label="ωCG" labelOffset={{ x: 2, y: -1 }} progress={phase(v4, 0.4, 0.85)} />
              <OmegaArcMm center={F} r={15} startDeg={186} omega={solution.omega.EF} label="ωEF" labelOffset={{ x: -1, y: -1 }} progress={phase(v4, 0.5, 0.95)} />
              {(() => {
                const edDir = { x: C.x - G.x, y: C.y - G.y };
                const edLen = Math.hypot(edDir.x, edDir.y) || 1;
                const sgn = solution.vEDScalar >= 0 ? 1 : -1;
                const tip = {
                  x: E.x + (edDir.x / edLen) * 14 * sgn,
                  y: E.y + (edDir.y / edLen) * 14 * sgn,
                };
                return (
                  <>
                    <PaperArrow from={E} to={tip} color={GREEN} width={0.55} dashed progress={phase(v4, 0.65, 1)} />
                    {v4 > 0.88 && (
                      <text x={tip.x - 2} y={tip.y - 2} fontSize={2.6} fontFamily="var(--font-mono)" fontWeight={600} fill={GREEN} textAnchor="end" style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                        vED
                      </text>
                    )}
                  </>
                );
              })()}
            </g>
          )}

          {/* Fig. 2 caption matching handwritten Sheet 5 */}
          <text x={112} y={175} textAnchor="middle" fontSize={3.6} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
            Рисунок 2. План положений; направления скоростей и центры масс
          </text>
          <line x1={28} y1={186} x2={196} y2={186} stroke="#E2E8F0" strokeWidth={0.35} strokeDasharray="3 2" />
        </g>

        {/* ===== FIG. 3: VELOCITY PLAN (TRUE SCALE ON SHEET 5) ===== */}
        <g>
          {v0 > 0 && (
            <g>
              <JointDot p={p} label="p,a,f,g" dx={3} dy={4.5} anchor="start" r={1.0} filled color={INK} size={2.9} />
              <PaperArrow from={p} to={b} color={GREEN} width={0.8} progress={v0Draw} />
              {v0Draw > 0.92 && (
                <JointDot p={b} label="b" dx={-3} dy={0.8} anchor="end" r={0.95} filled color={GREEN} size={3.1} />
              )}
            </g>
          )}

          {v1 > 0 && (
            <g>
              {isActive('vel-1') && (
                <>
                  {v1aDraw > 0 && (
                    <line
                      x1={bcRay1.x} y1={bcRay1.y}
                      x2={lerp(bcRay1.x, bcRay2.x, v1aDraw)}
                      y2={lerp(bcRay1.y, bcRay2.y, v1aDraw)}
                      stroke={BLUE} strokeWidth={0.42} strokeDasharray="1.8 1.2"
                    />
                  )}
                  {v1bDraw > 0 && (
                    <line
                      x1={cgRay1.x} y1={cgRay1.y}
                      x2={lerp(cgRay1.x, cgRay2.x, v1bDraw)}
                      y2={lerp(cgRay1.y, cgRay2.y, v1bDraw)}
                      stroke={AMBER} strokeWidth={0.42} strokeDasharray="1.8 1.2"
                    />
                  )}
                </>
              )}
              {v1 > 0.9 && (
                <>
                  <PaperArrow from={b} to={c} color={INK} width={0.62} progress={1} />
                  <PaperArrow from={p} to={c} color={INK} width={0.62} progress={1} />
                  <JointDot p={c} label="c" dx={2.8} dy={-2.2} anchor="start" r={0.95} filled color={INK} size={3.1} />
                </>
              )}
            </g>
          )}

          {v2 > 0 && (
            <g>
              {isActive('vel-2') && (
                <line x1={p.x} y1={p.y} x2={lerp(p.x, d.x, phase(v2, 0.2, 0.85))} y2={lerp(p.y, d.y, phase(v2, 0.2, 0.85))} stroke={BLUE} strokeWidth={1.1} opacity={0.4} />
              )}
              {v2 > 0.72 && (
                <JointDot p={d} label="d" dx={3.0} dy={2.4} anchor="start" r={0.9} filled color={BLUE} size={2.9} />
              )}
            </g>
          )}

          {v3 > 0 && (
            <g>
              {isActive('vel-3') && (
                <>
                  {v3aDraw > 0 && (
                    <line
                      x1={cgPar1.x} y1={cgPar1.y}
                      x2={lerp(cgPar1.x, cgPar2.x, v3aDraw)}
                      y2={lerp(cgPar1.y, cgPar2.y, v3aDraw)}
                      stroke={AMBER} strokeWidth={0.42} strokeDasharray="1.8 1.2"
                    />
                  )}
                  {v3bDraw > 0 && (
                    <line
                      x1={efRay1.x} y1={efRay1.y}
                      x2={lerp(efRay1.x, efRay2.x, v3bDraw)}
                      y2={lerp(efRay1.y, efRay2.y, v3bDraw)}
                      stroke={BLUE} strokeWidth={0.42} strokeDasharray="1.8 1.2"
                    />
                  )}
                </>
              )}
              {v3 > 0.88 && (
                <>
                  <PaperArrow from={d} to={e} color={AMBER} width={0.62} progress={1} />
                  <PaperArrow from={p} to={e} color={INK} width={0.62} progress={1} />
                  <JointDot p={e} label="e,s₅" dx={-1.8} dy={-3.2} anchor="end" r={0.95} filled color={INK} size={2.9} />
                </>
              )}
            </g>
          )}

          {v4 > 0 && (
            <g>
              {[
                { pt: s2, label: 's₂', dx: 0, dy: -2.8 },
                { pt: s3, label: 's₃', dx: 0, dy: 4 },
                { pt: s4, label: 's₄', dx: 3.2, dy: 3.0 },
                { pt: s6, label: 's₆', dx: -3.2, dy: 0 },
              ].map((s, idx) => (
                v4 > idx * 0.1 && (
                  <JointDot key={s.label} p={s.pt} label={s.label} dx={s.dx} dy={s.dy} r={0.75} filled color={BLUE} size={2.5} />
                )
              ))}
            </g>
          )}

          {/* Fig. 3 caption */}
          <text x={112} y={252} textAnchor="middle" fontSize={3.6} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
            Рисунок 3. План скоростей (μv = {params.muV} (м/с)/мм)
          </text>
        </g>

        {/* ===== LIVE TRANSFERRING INSTRUMENTS & GHOST RAYS (SHEET 5) ===== */}
        {showInstruments && (
          <g>
            {/* pos-0: Ruler along A->G then G->F */}
            {isActive('pos-0') && (() => {
              if (p0 < 0.45) {
                return <RulerTool origin={A} angleDeg={0} length={solution.draftingMm.a} label={`a=${solution.draftingMm.a.toFixed(1)} мм`} />;
              }
              if (p0 < 0.72) {
                return <RulerTool origin={AGcorner} angleDeg={-90} length={solution.draftingMm.c + 6} label={`c=${solution.draftingMm.c.toFixed(1)}`} />;
              }
              return <RulerTool origin={GFcorner} angleDeg={-90} length={solution.draftingMm.d + 6} label={`d=${solution.draftingMm.d.toFixed(1)}`} />;
            })()}

            {/* pos-1: Protractor sweeps 80° at A, then ruler draws AB */}
            {isActive('pos-1') && (
              <>
                <ProtractorTool center={A} targetDeg={80} progress={phase(p1, 0.05, 0.48)} opacity={p1 < 0.72 ? 0.94 : 0.35} radius={22} />
                {p1 >= 0.42 && (
                  <>
                    <RulerTool origin={A} angleDeg={segAngleDeg(A, B)} length={solution.draftingMm.AB} label="AB=40 мм" />
                    <PencilTip at={lerpPt(A, B, phase(p1, 0.48, 0.95))} color={BLUE} />
                  </>
                )}
              </>
            )}

            {/* pos-2: Compass at B then G */}
            {isActive('pos-2') && (() => {
              if (p2 < 0.5) {
                const aDeg = lerp(angBC - 26, angBC + 18, phase(p2, 0.08, 0.46));
                const tip = { x: B.x + rBC * Math.cos((aDeg * Math.PI) / 180), y: B.y + rBC * Math.sin((aDeg * Math.PI) / 180) };
                return <CompassTool center={B} tip={tip} label={`R₁=${solution.draftingMm.BC.toFixed(1)}`} />;
              }
              const aDeg = lerp(angGC + 14, angGC - 14, phase(p2, 0.52, 0.92));
              const tip = { x: G.x + rCG * Math.cos((aDeg * Math.PI) / 180), y: G.y + rCG * Math.sin((aDeg * Math.PI) / 180) };
              return <CompassTool center={G} tip={tip} label={`R₂=${solution.draftingMm.CG.toFixed(1)}`} />;
            })()}

            {/* pos-3: Ruler connecting B-C and G-C */}
            {isActive('pos-3') && (
              p3 < 0.48 ? (
                <>
                  <RulerTool origin={B} angleDeg={segAngleDeg(B, C)} length={rBC} label="BC" />
                  <PencilTip at={lerpPt(B, C, phase(p3, 0, 0.45))} />
                </>
              ) : (
                <>
                  <RulerTool origin={G} angleDeg={segAngleDeg(G, C)} length={rCG} label="CG" />
                  <PencilTip at={lerpPt(G, C, phase(p3, 0.35, 0.9))} />
                </>
              )
            )}

            {/* pos-4: Compass from F sweeping R3 = EF */}
            {isActive('pos-4') && (() => {
              const aDeg = lerp(angFE - 14, angFE + 14, phase(p4, 0.06, 0.55));
              const tip = { x: F.x + rEF * Math.cos((aDeg * Math.PI) / 180), y: F.y + rEF * Math.sin((aDeg * Math.PI) / 180) };
              return p4 < 0.6 ? (
                <CompassTool center={F} tip={tip} label={`R₃=${solution.draftingMm.EF.toFixed(0)}`} />
              ) : (
                <>
                  <RulerTool origin={F} angleDeg={segAngleDeg(F, E)} length={rEF} label="EF" />
                  <PencilTip at={lerpPt(F, E, phase(p4, 0.55, 0.92))} />
                </>
              );
            })()}

            {/* vel-0: TRANSFERRING set-square from AB (Fig. 2) DOWN to pole p (Fig. 3) */}
            {isActive('vel-0') && (() => {
              const midAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
              const startAng = segAngleDeg(A, B);
              const endAng = segAngleDeg(p, b);
              const ang = v0Align < 1 ? startAng : lerp(startAng, endAng, Math.min(1, v0Slide * 1.4));
              const curOrigin = lerpPt(midAB, p, v0Slide);
              return (
                <>
                  <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={BLUE} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midAB} to={p} progress={v0Slide} color={BLUE} label="⊥ AB → полюс p" />
                  <SetSquareTool origin={curOrigin} angleDeg={ang} size={44} label="⊥ AB" accent={GREEN} />
                  {v0Draw > 0 && <PencilTip at={lerpPt(p, b, v0Draw)} color={GREEN} />}
                </>
              );
            })()}

            {/* vel-1: Set-square transfers ⊥ BC -> b, then ⊥ CG -> p */}
            {isActive('vel-1') && (() => {
              if (v1 < 0.52) {
                const midBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
                const targetAng = segAngleDeg(b, c);
                const curOrigin = lerpPt(midBC, b, v1aSlide);
                return (
                  <>
                    <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke={BLUE} strokeWidth={2.2} opacity={0.45} />
                    <TransferGuideRay from={midBC} to={b} progress={v1aSlide} color={BLUE} label="⊥ BC → точка b" />
                    <SetSquareTool origin={curOrigin} angleDeg={targetAng} size={46} label="⊥ BC" accent={BLUE} />
                    {v1aDraw > 0 && <PencilTip at={lerpPt(bcRay1, bcRay2, v1aDraw)} color={BLUE} />}
                  </>
                );
              }
              const midCG = { x: (G.x + C.x) / 2, y: (G.y + C.y) / 2 };
              const targetAng = segAngleDeg(p, c);
              const curOrigin = lerpPt(midCG, p, v1bSlide);
              return (
                <>
                  <line x1={G.x} y1={G.y} x2={C.x} y2={C.y} stroke={AMBER} strokeWidth={2.2} opacity={0.45} />
                  <TransferGuideRay from={midCG} to={p} progress={v1bSlide} color={AMBER} label="⊥ CG → полюс p" />
                  <SetSquareTool origin={curOrigin} angleDeg={targetAng} size={36} label="⊥ CG" accent={AMBER} flip />
                  {v1bDraw > 0 && <PencilTip at={lerpPt(cgRay1, cgRay2, v1bDraw)} color={AMBER} />}
                </>
              );
            })()}

            {/* vel-2: Ruler measuring pd along pc */}
            {isActive('vel-2') && (
              <>
                <RulerTool origin={p} angleDeg={segAngleDeg(p, c)} length={Math.hypot(c.x - p.x, c.y - p.y) + 8} label={`pd=${solution.draftingMm.gd_v.toFixed(1)}`} accent={BLUE} />
                <PencilTip at={lerpPt(p, d, phase(v2, 0.2, 0.85))} color={BLUE} />
              </>
            )}

            {/* vel-3: Set-square transfers ∥ CG -> d, then ⊥ EF -> p */}
            {isActive('vel-3') && (() => {
              if (v3 < 0.52) {
                const midCG = { x: (G.x + C.x) / 2, y: (G.y + C.y) / 2 };
                const targetAng = segAngleDeg(G, C);
                const curOrigin = lerpPt(midCG, d, v3aSlide);
                return (
                  <>
                    <line x1={G.x} y1={G.y} x2={C.x} y2={C.y} stroke={AMBER} strokeWidth={2.2} opacity={0.45} />
                    <TransferGuideRay from={midCG} to={d} progress={v3aSlide} color={AMBER} label="∥ CG → точка d" />
                    <SetSquareTool origin={curOrigin} angleDeg={targetAng} size={36} label="∥ CG" accent={AMBER} />
                    {v3aDraw > 0 && <PencilTip at={lerpPt(cgPar1, cgPar2, v3aDraw)} color={AMBER} />}
                  </>
                );
              }
              const midEF = { x: (E.x + F.x) / 2, y: (E.y + F.y) / 2 };
              const targetAng = segAngleDeg(p, e);
              const curOrigin = lerpPt(midEF, p, v3bSlide);
              return (
                <>
                  <line x1={E.x} y1={E.y} x2={F.x} y2={F.y} stroke={BLUE} strokeWidth={2.2} opacity={0.45} />
                  <TransferGuideRay from={midEF} to={p} progress={v3bSlide} color={BLUE} label="⊥ EF → полюс p" />
                  <SetSquareTool origin={curOrigin} angleDeg={targetAng} size={36} label="⊥ EF" accent={BLUE} flip />
                  {v3bDraw > 0 && <PencilTip at={lerpPt(efRay1, efRay2, v3bDraw)} color={BLUE} />}
                </>
              );
            })()}

            {/* vel-4: Transfer rays shooting UP from Fig. 3 back onto Fig. 2! */}
            {isActive('vel-4') && (
              <>
                <TransferGuideRay from={s3} to={B} progress={phase(v4, 0.05, 0.45)} color={BLUE} label="ωCB ↻" />
                <TransferGuideRay from={s4} to={G} progress={phase(v4, 0.15, 0.55)} color={BLUE} label="ωCG ↻" />
                <TransferGuideRay from={s6} to={F} progress={phase(v4, 0.25, 0.65)} color={BLUE} label="ωEF ↻" />
                <TransferGuideRay from={d} to={E} progress={phase(v4, 0.3, 0.7)} color={GREEN} label="vED ↖" />
              </>
            )}
          </g>
        )}
      </svg>
    );
  }

  // ===== SHEET 6: ACCELERATION PLAN (Рис. 4) WITH DONOR MINI-FIG. 2 =====
  const { donor, acc, muA } = buildSheet6Layout(solution, params);
  const { pi, b, nCB, nCG, c, d, kED, nEF, e, s2, s3, s4, s6 } = acc;

  const a0 = pOf('acc-0');
  const a1 = pOf('acc-1');
  const a2 = pOf('acc-2');
  const a3 = pOf('acc-3');
  const a4 = pOf('acc-4');
  const a5 = pOf('acc-5');

  const [bcPerp1, bcPerp2] = rayEndpoints(nCB, perpScreen({ x: donor.C.x - donor.B.x, y: donor.C.y - donor.B.y }), 10, 108);
  const [cgPerp1, cgPerp2] = rayEndpoints(nCG, perpScreen({ x: donor.C.x - donor.G.x, y: donor.C.y - donor.G.y }), 6, 220);
  const [cgParAcc1, cgParAcc2] = rayEndpoints(kED, { x: donor.C.x - donor.G.x, y: donor.C.y - donor.G.y }, 14, 150);
  const [efPerp1, efPerp2] = rayEndpoints(nEF, perpScreen({ x: donor.E.x - donor.F.x, y: donor.E.y - donor.F.y }), 10, 240);

  return (
    <svg
      viewBox={`0 0 ${A4_W} ${A4_H}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label="Лист 6 формата А4 с анимацией построения плана ускорений"
      data-testid="paper-sheet-6"
    >
      <SheetFrame
        sheetNumber={6}
        showGrid={showMillimeterGrid}
        title="План ускорений механизма (Рис. 4)"
      />

      <text x={26} y={12.5} fontSize={3} fontFamily="var(--font-mono)" fill="#64748B">
        Масштаб: μa = {muA.toFixed(2)} (м/с²)/мм · {muA >= 0.08 ? 'комфортно на А4 (63,6 × 115,4 мм)' : 'впритык по высоте А4 (127,3 × 230,8 мм)'}
      </text>

      {/* Compact donor copy of Fig. 2 in empty upper-left paper space */}
      <g>
        <rect
          x={24}
          y={16}
          width={76}
          height={58}
          rx={1.5}
          fill="rgba(255,255,255,0.72)"
          stroke="#CBD5E1"
          strokeWidth={0.4}
          strokeDasharray="1.8 1.2"
        />
        <text x={27} y={20.5} fontSize={2.5} fontFamily="var(--font-mono)" fill="#64748B">
          Рис. 2 (направления для переноса)
        </text>
        <line x1={donor.A.x} y1={donor.A.y} x2={donor.B.x} y2={donor.B.y} stroke={BLUE} strokeWidth={0.85} />
        <line x1={donor.B.x} y1={donor.B.y} x2={donor.C.x} y2={donor.C.y} stroke={INK} strokeWidth={0.8} />
        <line x1={donor.G.x} y1={donor.G.y} x2={donor.C.x} y2={donor.C.y} stroke={INK} strokeWidth={0.8} />
        <line x1={donor.F.x} y1={donor.F.y} x2={donor.E.x} y2={donor.E.y} stroke={INK} strokeWidth={0.8} />
        {[
          { pt: donor.A, l: 'A', dx: -2.4, dy: 0 },
          { pt: donor.B, l: 'B', dx: -2.6, dy: 0 },
          { pt: donor.C, l: 'C', dx: -2.2, dy: -2 },
          { pt: donor.E, l: 'D,E', dx: 0, dy: 4 },
          { pt: donor.G, l: 'G', dx: 2.2, dy: -1.2 },
          { pt: donor.F, l: 'F', dx: 2.2, dy: -1.2 },
        ].map((j) => (
          <JointDot key={j.l} p={j.pt} label={j.l} dx={j.dx} dy={j.dy} r={0.75} size={2.2} />
        ))}
      </g>

      {/* ===== FIG. 4: ACCELERATION PLAN (TRUE SCALE ON SHEET 6, clipped inside GOST frame) ===== */}
      <g clipPath="url(#gost-clip-6)">
        {a0 > 0 && (
          <g>
            <JointDot p={pi} label="π,a,f,g" dx={3.2} dy={1.2} anchor="start" r={1.05} filled color={INK} size={3.1} />
            <PaperArrow from={pi} to={b} color={RED} width={0.8} progress={phase(a0, 0.56, 1)} />
            {a0 > 0.9 && (
              <JointDot p={b} label="b" dx={3.0} dy={1.2} anchor="start" r={0.95} filled color={RED} size={3.1} />
            )}
          </g>
        )}

        {a1 > 0 && (
          <g>
            <PaperArrow from={b} to={nCB} color={RED} width={0.7} progress={phase(a1, 0.36, 0.65)} />
            {a1 > 0.6 && (
              <JointDot p={nCB} label="nCB" dx={3.0} dy={0.8} anchor="start" r={0.8} filled color={RED} size={2.6} />
            )}
            {isActive('acc-1') && a1 > 0.65 && (
              <line
                x1={bcPerp1.x} y1={bcPerp1.y}
                x2={lerp(bcPerp1.x, bcPerp2.x, phase(a1, 0.65, 0.98))}
                y2={lerp(bcPerp1.y, bcPerp2.y, phase(a1, 0.65, 0.98))}
                stroke={BLUE} strokeWidth={0.45} strokeDasharray="2 1.3"
              />
            )}
          </g>
        )}

        {a2 > 0 && (
          <g>
            <PaperArrow from={pi} to={nCG} color={RED} width={0.6} progress={phase(a2, 0.25, 0.42)} />
            {isActive('acc-2') && (
              <>
                <line x1={bcPerp1.x} y1={bcPerp1.y} x2={bcPerp2.x} y2={bcPerp2.y} stroke={BLUE} strokeWidth={0.32} strokeDasharray="1.8 1.3" opacity={0.55} />
                {a2 > 0.45 && (
                  <line
                    x1={cgPerp1.x} y1={cgPerp1.y}
                    x2={lerp(cgPerp1.x, cgPerp2.x, phase(a2, 0.45, 0.88))}
                    y2={lerp(cgPerp1.y, cgPerp2.y, phase(a2, 0.45, 0.88))}
                    stroke={AMBER} strokeWidth={0.45} strokeDasharray="2 1.3"
                  />
                )}
              </>
            )}
            {a2 > 0.85 && (
              <>
                <PaperArrow from={b} to={c} color={INK} width={0.65} progress={1} />
                <PaperArrow from={pi} to={c} color={INK} width={0.75} progress={1} />
                <JointDot p={c} label="c" dx={-3.2} dy={1.2} anchor="end" r={1.0} filled color={INK} size={3.2} />
              </>
            )}
          </g>
        )}

        {a3 > 0 && (
          <g>
            {isActive('acc-3') && (
              <line x1={pi.x} y1={pi.y} x2={lerp(pi.x, d.x, phase(a3, 0.2, 0.85))} y2={lerp(pi.y, d.y, phase(a3, 0.2, 0.85))} stroke={BLUE} strokeWidth={1.3} opacity={0.35} />
            )}
            {a3 > 0.72 && (
              <JointDot p={d} label="d" dx={-3.0} dy={-1.6} anchor="end" r={0.95} filled color={BLUE} size={3.1} />
            )}
          </g>
        )}

        {a4 > 0 && (
          <g>
            {/* Animated Coriolis 90° rotation helper arc on acc-4 */}
            {isActive('acc-4') && a4 < 0.55 && (() => {
              const r = 10;
              const startAng = segAngleDeg(donor.G, donor.C) + 180; // vED points toward C (up-left)
              const endAng = startAng + 90 * phase(a4, 0.08, 0.45); // rotate CW (ωCG < 0)
              return (
                <g>
                  <path d={arcPathD(d, r, startAng, endAng)} fill="none" stroke={AMBER} strokeWidth={0.55} />
                  <text x={d.x - 2} y={d.y - 10} textAnchor="end" fontSize={2.7} fontFamily="var(--font-mono)" fontWeight={700} fill={AMBER} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 1.0 }}>
                    vED ↻ 90°
                  </text>
                </g>
              );
            })()}
            <PaperArrow from={d} to={kED} color={AMBER} width={0.85} progress={phase(a4, 0.35, 0.58)} />
            {a4 > 0.56 && (
              <JointDot p={kED} label="kED" dx={3.0} dy={-1.5} anchor="start" r={0.8} filled color={AMBER} size={2.6} />
            )}
            {isActive('acc-4') && a4 > 0.58 && (
              <line
                x1={cgParAcc1.x} y1={cgParAcc1.y}
                x2={lerp(cgParAcc1.x, cgParAcc2.x, phase(a4, 0.58, 0.96))}
                y2={lerp(cgParAcc1.y, cgParAcc2.y, phase(a4, 0.58, 0.96))}
                stroke={AMBER} strokeWidth={0.45} strokeDasharray="2 1.3"
              />
            )}
          </g>
        )}

        {a5 > 0 && (
          <g>
            <PaperArrow from={pi} to={nEF} color={RED} width={0.65} progress={phase(a5, 0.25, 0.42)} />
            {isActive('acc-5') && (
              <>
                <line x1={cgParAcc1.x} y1={cgParAcc1.y} x2={cgParAcc2.x} y2={cgParAcc2.y} stroke={AMBER} strokeWidth={0.32} strokeDasharray="1.8 1.3" opacity={0.55} />
                {a5 > 0.44 && (
                  <line
                    x1={efPerp1.x} y1={efPerp1.y}
                    x2={lerp(efPerp1.x, efPerp2.x, phase(a5, 0.44, 0.8))}
                    y2={lerp(efPerp1.y, efPerp2.y, phase(a5, 0.44, 0.8))}
                    stroke={BLUE} strokeWidth={0.45} strokeDasharray="2 1.3"
                  />
                )}
              </>
            )}
            {a5 > 0.78 && (
              <>
                <PaperArrow from={kED} to={e} color={AMBER} width={0.62} progress={1} />
                <PaperArrow from={pi} to={e} color={INK} width={0.78} progress={1} />
                <JointDot p={e} label="e,s₅" dx={3.0} dy={2.6} anchor="start" r={1.0} filled color={INK} size={3.1} />
                {[
                  { pt: s2, label: 's₂', dx: -3.2, dy: 0 },
                  { pt: s3, label: 's₃', dx: 0, dy: -2.8 },
                  { pt: s4, label: 's₄', dx: -3.2, dy: 0 },
                  { pt: s6, label: 's₆', dx: 3.4, dy: 0 },
                ].map((s) => (
                  <JointDot key={s.label} p={s.pt} label={s.label} dx={s.dx} dy={s.dy} r={0.8} filled color={BLUE} size={2.6} />
                ))}
              </>
            )}
          </g>
        )}

        <text x={112} y={268} textAnchor="middle" fontSize={3.6} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
          Рисунок 4. План ускорений (μa = {muA.toFixed(2)} (м/с²)/мм)
        </text>
      </g>

      {/* ===== LIVE TRANSFERRING INSTRUMENTS FROM DONOR FIG. 2 -> FIG. 4 ===== */}
      {showInstruments && (
        <g>
          {isActive('acc-0') && (() => {
            const mid = { x: (donor.A.x + donor.B.x) / 2, y: (donor.A.y + donor.B.y) / 2 };
            const slide = phase(a0, 0.14, 0.54);
            const curOrigin = lerpPt(mid, pi, slide);
            return (
              <>
                <line x1={donor.A.x} y1={donor.A.y} x2={donor.B.x} y2={donor.B.y} stroke={RED} strokeWidth={2.0} opacity={0.45} />
                <TransferGuideRay from={mid} to={pi} progress={slide} color={RED} label="∥ AB (B→A) → π" />
                <SetSquareTool origin={curOrigin} angleDeg={segAngleDeg(pi, b)} size={36} label="∥ AB" accent={RED} />
                {a0 > 0.56 && <PencilTip at={lerpPt(pi, b, phase(a0, 0.56, 1))} color={RED} />}
              </>
            );
          })()}

          {isActive('acc-1') && (() => {
            const mid = { x: (donor.B.x + donor.C.x) / 2, y: (donor.B.y + donor.C.y) / 2 };
            const slide = phase(a1, 0.08, 0.36);
            const curOrigin = a1 < 0.65 ? lerpPt(mid, b, slide) : nCB;
            const ang = a1 < 0.65 ? segAngleDeg(b, nCB) : segAngleDeg(bcPerp1, bcPerp2);
            return (
              <>
                <line x1={donor.B.x} y1={donor.B.y} x2={donor.C.x} y2={donor.C.y} stroke={RED} strokeWidth={2.0} opacity={0.45} />
                <TransferGuideRay from={mid} to={b} progress={slide} color={RED} label="∥ BC → b" />
                <SetSquareTool origin={curOrigin} angleDeg={ang} size={36} label={a1 < 0.65 ? '∥ BC' : '⊥ BC'} accent={a1 < 0.65 ? RED : BLUE} />
                {a1 > 0.65 && <PencilTip at={lerpPt(bcPerp1, bcPerp2, phase(a1, 0.65, 0.98))} color={BLUE} />}
              </>
            );
          })()}

          {isActive('acc-2') && (() => {
            const mid = { x: (donor.G.x + donor.C.x) / 2, y: (donor.G.y + donor.C.y) / 2 };
            const slide = phase(a2, 0.06, 0.25);
            const curOrigin = a2 < 0.44 ? lerpPt(mid, pi, slide) : nCG;
            const ang = a2 < 0.44 ? segAngleDeg(donor.C, donor.G) : segAngleDeg(cgPerp1, cgPerp2);
            return (
              <>
                <line x1={donor.G.x} y1={donor.G.y} x2={donor.C.x} y2={donor.C.y} stroke={AMBER} strokeWidth={2.0} opacity={0.45} />
                <TransferGuideRay from={mid} to={pi} progress={slide} color={AMBER} label="∥ CG → π" />
                <SetSquareTool origin={curOrigin} angleDeg={ang} size={34} label={a2 < 0.44 ? '∥ CG' : '⊥ CG'} accent={AMBER} />
                {a2 > 0.45 && a2 < 0.9 && <PencilTip at={lerpPt(cgPerp1, cgPerp2, phase(a2, 0.45, 0.88))} color={AMBER} />}
              </>
            );
          })()}

          {isActive('acc-3') && (
            <>
              <RulerTool origin={pi} angleDeg={segAngleDeg(pi, c)} length={Math.hypot(c.x - pi.x, c.y - pi.y) + 6} label="πd = 90.5%" accent={BLUE} />
              <PencilTip at={lerpPt(pi, d, phase(a3, 0.2, 0.85))} color={BLUE} />
            </>
          )}

          {isActive('acc-4') && (() => {
            const mid = { x: (donor.G.x + donor.C.x) / 2, y: (donor.G.y + donor.C.y) / 2 };
            if (a4 < 0.58) {
              return (
                <>
                  <line x1={donor.G.x} y1={donor.G.y} x2={donor.C.x} y2={donor.C.y} stroke={AMBER} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={mid} to={d} progress={phase(a4, 0.06, 0.35)} color={AMBER} label="⊥ CG (Кориолис) → d" />
                  <SetSquareTool origin={lerpPt(mid, d, phase(a4, 0.06, 0.35))} angleDeg={segAngleDeg(d, kED)} size={34} label="⊥ CG" accent={AMBER} />
                </>
              );
            }
            return (
              <>
                <SetSquareTool origin={kED} angleDeg={segAngleDeg(donor.G, donor.C)} size={36} label="∥ CG" accent={AMBER} />
                <PencilTip at={lerpPt(cgParAcc1, cgParAcc2, phase(a4, 0.58, 0.96))} color={AMBER} />
              </>
            );
          })()}

          {isActive('acc-5') && (() => {
            const mid = { x: (donor.E.x + donor.F.x) / 2, y: (donor.E.y + donor.F.y) / 2 };
            const slide = phase(a5, 0.06, 0.25);
            const curOrigin = a5 < 0.44 ? lerpPt(mid, pi, slide) : nEF;
            const ang = a5 < 0.44 ? segAngleDeg(donor.E, donor.F) : segAngleDeg(efPerp1, efPerp2);
            const toolFade = a5 > 0.82 ? Math.max(0, 1 - (a5 - 0.82) / 0.16) : 0.9;
            return (
              <g opacity={toolFade}>
                <line x1={donor.E.x} y1={donor.E.y} x2={donor.F.x} y2={donor.F.y} stroke={BLUE} strokeWidth={2.0} opacity={0.45} />
                <TransferGuideRay from={mid} to={pi} progress={slide} color={BLUE} label="∥ EF → π" />
                <SetSquareTool origin={curOrigin} angleDeg={ang} size={34} label={a5 < 0.44 ? '∥ EF' : '⊥ EF'} accent={BLUE} opacity={0.85} />
                {a5 > 0.44 && a5 < 0.82 && <PencilTip at={lerpPt(efPerp1, efPerp2, phase(a5, 0.44, 0.8))} color={BLUE} />}
              </g>
            );
          })()}
        </g>
      )}
    </svg>
  );
}
