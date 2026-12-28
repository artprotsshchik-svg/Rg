/**
 * True-to-scale GOST A4 drafting paper sheet for Variant № 7
 * (Four-bar linkage ABCD: position plan, velocity plan, acceleration plan,
 *  and kinetostatic force/reaction/balancing-torque overlay) with live
 *  transferring instrument animations.
 */

import React from 'react';
import { Vec2, vecLen } from '../kinematics/solver';
import { Variant7Solution } from '../kinematics/variant7Solver';
import {
  A4_H,
  A4_W,
  lerp,
  lerpPt,
  perpScreen,
  phase,
  rayEndpoints,
  segAngleDeg,
  worldToPaper,
} from './draftingSheetMath';
import {
  CompassTool,
  PencilTip,
  ProtractorTool,
  RulerTool,
  SetSquareTool,
  TransferGuideRay,
} from './DraftingInstruments';

export type Variant7StepKey =
  | 'pos-0' | 'pos-1' | 'pos-2'
  | 'vel-0' | 'vel-1' | 'vel-2'
  | 'acc-0' | 'acc-1' | 'acc-2' | 'acc-3'
  | 'kin-0' | 'kin-1' | 'kin-2';

export const VARIANT7_STEP_ORDER: Variant7StepKey[] = [
  'pos-0', 'pos-1', 'pos-2',
  'vel-0', 'vel-1', 'vel-2',
  'acc-0', 'acc-1', 'acc-2', 'acc-3',
  'kin-0', 'kin-1', 'kin-2',
];

const PAPER_BG = '#FCFBF7';
const INK = '#1E293B';
const BLUE = '#1D4ED8';
const GREEN = '#047857';
const RED = '#B91C1C';
const AMBER = '#B45309';
const PURPLE = '#7C3AED';

interface Variant7PaperSheetProps {
  solution: Variant7Solution;
  activeStep: Variant7StepKey;
  progress: number;
  showMillimeterGrid: boolean;
  showInstruments: boolean;
}

function GroundSupportMm({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth={0.45} fill="none">
      <path d={`M ${x - 3.6} ${y + 3.4} L ${x} ${y} L ${x + 3.6} ${y + 3.4} Z`} fill={PAPER_BG} />
      <line x1={x - 5.2} y1={y + 3.4} x2={x + 5.2} y2={y + 3.4} strokeWidth={0.55} />
      {[-3.8, -1.9, 0, 1.9, 3.8].map((dx) => (
        <line key={dx} x1={x + dx} y1={y + 3.4} x2={x + dx - 1.3} y2={y + 5.1} strokeWidth={0.35} />
      ))}
    </g>
  );
}

function Dot({
  p,
  label,
  dx = 0,
  dy = -3.2,
  anchor = 'middle',
  color = INK,
  r = 1.0,
  size = 3.1,
  filled = false,
}: {
  p: Vec2;
  label?: string;
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
  color?: string;
  r?: number;
  size?: number;
  filled?: boolean;
}) {
  return (
    <g>
      <circle cx={p.x} cy={p.y} r={r} fill={filled ? color : PAPER_BG} stroke={color} strokeWidth={0.52} />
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

function Arrow({
  from,
  to,
  color,
  width = 0.72,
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
  if (len < 0.25) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(2.8, Math.max(1.3, len * 0.32));
  const px = -uy;
  const py = ux;

  return (
    <g>
      <line
        x1={from.x} y1={from.y}
        x2={cur.x} y2={cur.y}
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dashed ? '1.8 1.2' : undefined}
        strokeLinecap="round"
      />
      {progress > 0.25 && (
        <polygon
          points={`${cur.x},${cur.y} ${cur.x - ux * head + px * head * 0.36},${cur.y - uy * head + py * head * 0.36} ${cur.x - ux * head - px * head * 0.36},${cur.y - uy * head - py * head * 0.36}`}
          fill={color}
        />
      )}
    </g>
  );
}

function CurvedTorque({
  center,
  r,
  startDeg,
  sweepDeg = 110,
  ccw,
  color,
  label,
  labelPos,
  labelAnchor = 'middle',
  progress = 1,
}: {
  center: Vec2;
  r: number;
  startDeg: number; // math CCW from +X
  sweepDeg?: number;
  ccw: boolean;
  color: string;
  label: string;
  labelPos: Vec2;
  labelAnchor?: 'start' | 'middle' | 'end';
  progress?: number;
}) {
  if (progress <= 0.04) return null;
  const sweep = (ccw ? sweepDeg : -sweepDeg) * progress;
  const endDeg = startDeg + sweep;
  const sr = (startDeg * Math.PI) / 180;
  const er = (endDeg * Math.PI) / 180;
  const sx = center.x + r * Math.cos(sr);
  const sy = center.y - r * Math.sin(sr);
  const ex = center.x + r * Math.cos(er);
  const ey = center.y - r * Math.sin(er);
  const flag = ccw ? 0 : 1;
  const tang = er + (ccw ? Math.PI / 2 : -Math.PI / 2);
  const ux = Math.cos(tang);
  const uy = -Math.sin(tang);
  const px = -uy;
  const py = ux;
  const h = 2.4;

  return (
    <g>
      <path
        d={`M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 0 ${flag} ${ex.toFixed(2)} ${ey.toFixed(2)}`}
        fill="none"
        stroke={color}
        strokeWidth={0.7}
      />
      {progress > 0.25 && (
        <polygon
          points={`${ex},${ey} ${ex - ux * h + px * h * 0.42},${ey - uy * h + py * h * 0.42} ${ex - ux * h - px * h * 0.42},${ey - uy * h - py * h * 0.42}`}
          fill={color}
        />
      )}
      {progress > 0.55 && (
        <text
          x={labelPos.x}
          y={labelPos.y}
          textAnchor={labelAnchor}
          fontSize={3.1}
          fontFamily="var(--font-mono)"
          fontWeight={700}
          fill={color}
          style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 1.15 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function arcD(c: Vec2, r: number, startSvgDeg: number, endSvgDeg: number): string {
  const s = (startSvgDeg * Math.PI) / 180;
  const e = (endSvgDeg * Math.PI) / 180;
  const x1 = c.x + r * Math.cos(s);
  const y1 = c.y + r * Math.sin(s);
  const x2 = c.x + r * Math.cos(e);
  const y2 = c.y + r * Math.sin(e);
  const sweep = endSvgDeg >= startSvgDeg ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 ${sweep} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function Variant7PaperSheet({
  solution,
  activeStep,
  progress,
  showMillimeterGrid,
  showInstruments,
}: Variant7PaperSheetProps) {
  const curIdx = VARIANT7_STEP_ORDER.indexOf(activeStep);
  const isDone = (k: Variant7StepKey) => VARIANT7_STEP_ORDER.indexOf(k) < curIdx;
  const isActive = (k: Variant7StepKey) => activeStep === k;
  const pOf = (k: Variant7StepKey) => (isDone(k) ? 1 : isActive(k) ? progress : 0);

  const mmL = 1 / solution.params.muL; // 400 mm/m -> AB=40, BC=60, CD=116, d=48, h=40
  const mmV = 1 / solution.params.muV; // 50 mm/(m/s) -> vB=50 mm
  const mmA = 1 / solution.params.muA; // 5 mm/(m/s^2) -> aB=50 mm

  // True-to-scale A4 placement:
  // Fig 1 (upper center): A=(74, 108) -> B=(74, 68), D=(122, 148), C=(122, 32)
  const posOrigin: Vec2 = { x: 74, y: 108 };
  const A = worldToPaper(posOrigin, solution.points.A, mmL);
  const B = worldToPaper(posOrigin, solution.points.B, mmL);
  const C = worldToPaper(posOrigin, solution.points.C, mmL);
  const D = worldToPaper(posOrigin, solution.points.D, mmL);
  const SCB = worldToPaper(posOrigin, solution.points.SCB, mmL);
  const SCD = worldToPaper(posOrigin, solution.points.SCD, mmL);

  // Fig 2 (bottom-left): pole p=(88, 224) -> b,c=(38, 224), sCD=(63, 224)
  const velPole: Vec2 = { x: 88, y: 224 };
  const vp = velPole;
  const vb = worldToPaper(velPole, solution.vel.B, mmV);
  const vc = worldToPaper(velPole, solution.vel.C, mmV);
  const vsCD = worldToPaper(velPole, solution.vel.SCD, mmV);

  // Fig 3 (bottom-right): pole pi=(180, 194) -> b=(180, 244), nCD=(180, 211.2), c=(155.4, 211.2)
  const accPole: Vec2 = { x: 180, y: 194 };
  const api = accPole;
  const ab = worldToPaper(accPole, solution.acc.B, mmA);
  const anCD = worldToPaper(accPole, solution.acc.CD_n, mmA);
  const ac = worldToPaper(accPole, solution.acc.C, mmA);
  const asCB = worldToPaper(accPole, solution.acc.SCB, mmA);
  const asCD = worldToPaper(accPole, solution.acc.SCD, mmA);

  const p0 = pOf('pos-0');
  const p1 = pOf('pos-1');
  const p2 = pOf('pos-2');
  const v0 = pOf('vel-0');
  const v1 = pOf('vel-1');
  const v2 = pOf('vel-2');
  const a0 = pOf('acc-0');
  const a1 = pOf('acc-1');
  const a2 = pOf('acc-2');
  const a3 = pOf('acc-3');
  const k0 = pOf('kin-0');
  const k1 = pOf('kin-1');
  const k2 = pOf('kin-2');

  // Force arrow helper (visual scaled in mm, capped nicely on sheet)
  const vecArrowTip = (start: Vec2, f: Vec2, scaleMmPerN: number, minLen = 10, maxLen = 28): Vec2 => {
    const m = vecLen(f);
    if (m < 1e-6) return start;
    const len = Math.max(minLen, Math.min(maxLen, m * scaleMmPerN));
    return { x: start.x + (f.x / m) * len, y: start.y - (f.y / m) * len };
  };

  // Compass angles for pos-1
  const rBC = Math.hypot(C.x - B.x, C.y - B.y);
  const rCD = Math.hypot(C.x - D.x, C.y - D.y);
  const angBC = segAngleDeg(B, C);
  const angDC = segAngleDeg(D, C);

  // Rays for acc-1 and acc-2
  const [bcAcc1, bcAcc2] = rayEndpoints(ab, perpScreen({ x: C.x - B.x, y: C.y - B.y }), 8, 52);
  const [cdAcc1, cdAcc2] = rayEndpoints(anCD, { x: -1, y: 0 }, -6, 40);

  // Corner reference for A -> D orthogonal lines
  const ADcorner = { x: D.x, y: A.y };

  // Force tips on Fig. 1 during kinetostatics
  const tipGCB = vecArrowTip(SCB, solution.forces.GCB, 0.34, 14, 22);
  const tipPiCB = vecArrowTip(SCB, solution.forces.PiCB, 0.42, 14, 20);
  const tipGCD = vecArrowTip(SCD, solution.forces.GCD, 0.36, 12, 16);
  const tipPiCD = vecArrowTip(SCD, solution.forces.PiCD, 0.85, 10, 14);
  const tipR23 = vecArrowTip(B, solution.reactions.R23, 0.14, 18, 28);
  const tipR43 = vecArrowTip(C, solution.reactions.R43, 0.12, 16, 26);
  const tipR14 = vecArrowTip(D, solution.reactions.R14, 0.12, 16, 26);

  return (
    <svg
      viewBox={`0 0 ${A4_W} ${A4_H}`}
      className="w-full h-auto block select-none"
      role="img"
      aria-label="Лист А4 для варианта №7 — шарнирный четырёхзвенник ABCD"
      data-testid="variant7-paper-svg"
    >
      <defs>
        <pattern id="v7-mm-1" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#EAE6DA" strokeWidth="0.14" />
        </pattern>
        <pattern id="v7-mm-5" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="url(#v7-mm-1)" />
          <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#DFDAD0" strokeWidth="0.22" />
        </pattern>
        <pattern id="v7-mm-10" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="url(#v7-mm-5)" />
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#D1CBC0" strokeWidth="0.3" />
        </pattern>
        <clipPath id="v7-clip">
          <rect x={20} y={5} width={185} height={272} />
        </clipPath>
      </defs>

      {/* Ivory drafting paper */}
      <rect x={0} y={0} width={A4_W} height={A4_H} fill={PAPER_BG} />
      {showMillimeterGrid && <rect x={20} y={5} width={185} height={272} fill="url(#v7-mm-10)" />}
      <rect x={0.2} y={0.2} width={A4_W - 0.4} height={A4_H - 0.4} fill="none" stroke="#CBD5E1" strokeWidth={0.35} />
      <rect x={20} y={5} width={185} height={287} fill="none" stroke={INK} strokeWidth={0.7} />

      {/* Top info strip */}
      <text x={26} y={13} fontSize={2.85} fontFamily="var(--font-mono)" fill="#64748B">
        Вариант № 7 · ABCD · μl = {solution.params.muL} м/мм · μv = {solution.params.muV} (м/с)/мм · μa = {solution.params.muA} (м/с²)/мм
      </text>

      {/* GOST 15 mm bottom stamp */}
      <g transform="translate(20, 277)">
        <rect x={0} y={0} width={185} height={15} fill={PAPER_BG} stroke={INK} strokeWidth={0.65} />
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
        <text x={120} y={6.4} textAnchor="middle" fontSize={3.1} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
          Четырёхзвенник ABCD — кинематика и кинетостатика
        </text>
        <text x={120} y={11.8} textAnchor="middle" fontSize={2.55} fontFamily="var(--font-mono)" fill="#475569">
          Вариант № 7 · φ = 90° · ωAB = 10 с⁻¹ · Mпс = 40 Н·м
        </text>
        <line x1={175} y1={0} x2={175} y2={15} stroke={INK} strokeWidth={0.55} />
        <line x1={175} y1={6} x2={185} y2={6} stroke={INK} strokeWidth={0.45} />
        <text x={180} y={4.2} textAnchor="middle" fontSize={2.3} fontFamily="var(--font-sans)" fill={INK}>Лист</text>
        <text x={180} y={12.4} textAnchor="middle" fontSize={5.0} fontFamily="var(--font-mono)" fontWeight={600} fill={INK}>7</text>
      </g>

      <g clipPath="url(#v7-clip)">
        {/* ===== FIG. 1: POSITION PLAN ABCD ===== */}
        {p0 > 0 && (
          <g>
            {/* Orthogonal d and h guides */}
            <g opacity={isActive('pos-0') ? 0.95 : 0.42}>
              <line x1={A.x} y1={A.y} x2={lerp(A.x, ADcorner.x, phase(p0, 0, 0.35))} y2={A.y} stroke={isActive('pos-0') ? BLUE : '#94A3B8'} strokeWidth={0.45} strokeDasharray="2 1.3" />
              {p0 > 0.35 && (
                <line x1={ADcorner.x} y1={A.y} x2={D.x} y2={lerp(A.y, D.y, phase(p0, 0.35, 0.65))} stroke={isActive('pos-0') ? BLUE : '#94A3B8'} strokeWidth={0.45} strokeDasharray="2 1.3" />
              )}
              {isActive('pos-0') && p0 > 0.35 && (
                <text x={(A.x + D.x) / 2} y={A.y - 2.2} textAnchor="middle" fontSize={2.7} fontFamily="var(--font-mono)" fontWeight={600} fill={BLUE} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                  d = 48 мм
                </text>
              )}
              {isActive('pos-0') && p0 > 0.6 && (
                <text x={D.x + 2.8} y={(A.y + D.y) / 2 + 1} fontSize={2.7} fontFamily="var(--font-mono)" fontWeight={600} fill={BLUE} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>
                  h = 40 мм ↓
                </text>
              )}
            </g>
            {/* Crank AB vertical upward (φ = 90°) */}
            {p0 > 0.62 && (
              <line x1={A.x} y1={A.y} x2={B.x} y2={lerp(A.y, B.y, phase(p0, 0.62, 0.98))} stroke={BLUE} strokeWidth={1.15} strokeLinecap="round" />
            )}
            <Dot p={A} label="A" dx={-3.8} dy={-1.5} anchor="end" />
            {p0 > 0.6 && <Dot p={D} label="D" dx={4.0} dy={-1.5} anchor="start" />}
            {p0 > 0.92 && <Dot p={B} label="B" dx={-3.8} dy={-1.5} anchor="end" color={BLUE} />}
            {/* Permanent φ = 90° right-angle mark */}
            {isDone('pos-0') && (
              <g>
                <path d={`M ${A.x + 5.5} ${A.y} L ${A.x + 5.5} ${A.y - 5.5} L ${A.x} ${A.y - 5.5}`} fill="none" stroke={BLUE} strokeWidth={0.35} />
                <text x={A.x + 7} y={A.y - 6.5} fontSize={2.5} fontFamily="var(--font-mono)" fill={BLUE}>φ=90°</text>
              </g>
            )}
          </g>
        )}

        {/* pos-1: Compass arcs for C */}
        {p1 > 0 && (
          <g>
            {(() => {
              const a1 = phase(p1, 0.08, 0.48);
              const a2 = phase(p1, 0.52, 0.92);
              return (
                <>
                  {a1 > 0 && (
                    <path d={arcD(B, rBC, angBC - 22, lerp(angBC - 22, angBC + 20, a1))} fill="none" stroke={isActive('pos-1') ? BLUE : '#CBD5E1'} strokeWidth={isActive('pos-1') ? 0.5 : 0.28} strokeDasharray="2 1.2" />
                  )}
                  {a2 > 0 && (
                    <path d={arcD(D, rCD, angDC + 14, lerp(angDC + 14, angDC - 14, a2))} fill="none" stroke={isActive('pos-1') ? GREEN : '#CBD5E1'} strokeWidth={isActive('pos-1') ? 0.5 : 0.28} strokeDasharray="2 1.2" />
                  )}
                  {p1 > 0.9 && <Dot p={C} label="C" dx={3.8} dy={-1.5} anchor="start" r={1.1} />}
                </>
              );
            })()}
          </g>
        )}

        {/* pos-2: Solid links BC & CD, supports, centers of mass S_CB, S_CD */}
        {p2 > 0 && (
          <g>
            <line x1={B.x} y1={B.y} x2={lerp(B.x, C.x, phase(p2, 0, 0.42))} y2={lerp(B.y, C.y, phase(p2, 0, 0.42))} stroke={INK} strokeWidth={1.0} strokeLinecap="round" />
            {p2 > 0.32 && (
              <line x1={D.x} y1={D.y} x2={lerp(D.x, C.x, phase(p2, 0.32, 0.72))} y2={lerp(D.y, C.y, phase(p2, 0.32, 0.72))} stroke={INK} strokeWidth={1.0} strokeLinecap="round" />
            )}
            <GroundSupportMm x={A.x} y={A.y} />
            <GroundSupportMm x={D.x} y={D.y} />
            <Dot p={A} r={1.0} />
            <Dot p={B} r={1.0} color={BLUE} />
            <Dot p={C} r={1.0} />
            <Dot p={D} r={1.0} />
            {p2 > 0.72 && (
              <>
                <Dot p={SCB} label="SCB" dx={-3.5} dy={-2.5} anchor="end" r={0.9} filled color="#334155" size={2.7} />
                <Dot p={SCD} label="SCD" dx={-3.5} dy={0.8} anchor="end" r={0.9} filled color="#334155" size={2.7} />
              </>
            )}
            {/* vB arrow on Fig. 1 once pos-2 ends */}
            {isDone('pos-2') && (
              <>
                <Arrow from={B} to={{ x: B.x - 16, y: B.y }} color={GREEN} width={0.6} />
                <text x={B.x - 18} y={B.y - 1.5} textAnchor="end" fontSize={2.7} fontFamily="var(--font-mono)" fontWeight={600} fill={GREEN}>vB</text>
              </>
            )}
            {/* Omega AB curved arrow */}
            {isDone('pos-2') && (
              <CurvedTorque center={A} r={11.5} startDeg={40} sweepDeg={105} ccw={true} color={BLUE} label="ωAB" labelPos={{ x: A.x - 13, y: A.y - 9.5 }} labelAnchor="end" />
            )}
          </g>
        )}

        {/* v2: omega_CD transferred back up to link CD (placed left of CD to avoid R14) */}
        {v2 > 0 && (
          <CurvedTorque
            center={D}
            r={16}
            startDeg={100}
            sweepDeg={72}
            ccw={true}
            color={GREEN}
            label="ωCD ↺"
            labelPos={{ x: D.x - 18.5, y: D.y - 11 }}
            labelAnchor="end"
            progress={phase(v2, 0.35, 0.9)}
          />
        )}

        {/* Fig. 1 caption */}
        <text x={112} y={163} textAnchor="middle" fontSize={3.3} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
          Рисунок 1. План положений ABCD {k0 > 0 ? 'и силовая схема' : '(AB=40, BC=60, CD=116 мм)'}
        </text>
        {k0 > 0 && (
          <text x={112} y={167.5} textAnchor="middle" fontSize={2.25} fontFamily="var(--font-mono)" fill="#64748B">
            В скобках — точная длина стрелки в мм при μF = {solution.params.muF} Н/мм
          </text>
        )}
        <line x1={28} y1={171} x2={196} y2={171} stroke="#E2E8F0" strokeWidth={0.35} strokeDasharray="3 2" />

        {/* ===== KINETOSTATICS OVERLAYS ON FIG. 1 ===== */}
        {k0 > 0 && (() => {
          const mmF = (v: Vec2) => (vecLen(v) / solution.params.muF).toFixed(1).replace('.', ',');
          return (
            <g>
              <Arrow from={SCB} to={tipGCB} color={RED} width={0.7} progress={phase(k0, 0.05, 0.4)} />
              {k0 > 0.3 && <text x={tipGCB.x - 2.2} y={tipGCB.y + 3} textAnchor="end" fontSize={2.45} fontFamily="var(--font-mono)" fontWeight={700} fill={RED} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>GCB ({mmF(solution.forces.GCB)})</text>}
              <Arrow from={SCB} to={tipPiCB} color={AMBER} width={0.7} progress={phase(k0, 0.25, 0.6)} />
              {k0 > 0.5 && <text x={tipPiCB.x + 2.2} y={tipPiCB.y + 1.2} fontSize={2.45} fontFamily="var(--font-mono)" fontWeight={700} fill={AMBER} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>PиCB ({mmF(solution.forces.PiCB)})</text>}
              <Arrow from={SCD} to={tipGCD} color={RED} width={0.65} progress={phase(k0, 0.45, 0.75)} />
              {k0 > 0.65 && <text x={tipGCD.x + 2.4} y={tipGCD.y + 2} fontSize={2.4} fontFamily="var(--font-mono)" fontWeight={700} fill={RED} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>GCD ({mmF(solution.forces.GCD)})</text>}
              <Arrow from={SCD} to={tipPiCD} color={AMBER} width={0.65} progress={phase(k0, 0.6, 0.85)} />
              {k0 > 0.78 && <text x={tipPiCD.x + 2.5} y={tipPiCD.y + 2.8} fontSize={2.4} fontFamily="var(--font-mono)" fontWeight={700} fill={AMBER} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>PиCD ({mmF(solution.forces.PiCD)})</text>}
              <CurvedTorque
                center={SCD}
                r={18}
                startDeg={140}
                sweepDeg={100}
                ccw={false}
                color={PURPLE}
                label="Mпс = 40 Н·м ↻"
                labelPos={{ x: SCD.x + 20, y: SCD.y - 16 }}
                labelAnchor="start"
                progress={phase(k0, 0.5, 1)}
              />
            </g>
          );
        })()}

        {k1 > 0 && (() => {
          const mmF = (v: Vec2) => (vecLen(v) / solution.params.muF).toFixed(1).replace('.', ',');
          return (
            <g>
              <Arrow from={B} to={tipR23} color={PURPLE} width={0.85} progress={phase(k1, 0.05, 0.45)} />
              {k1 > 0.35 && <text x={tipR23.x - 2.2} y={tipR23.y + 3.2} textAnchor="end" fontSize={2.5} fontFamily="var(--font-mono)" fontWeight={700} fill={PURPLE} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>R23 ({mmF(solution.reactions.R23)})</text>}
              <Arrow from={C} to={tipR43} color={PURPLE} width={0.85} progress={phase(k1, 0.35, 0.72)} />
              {k1 > 0.65 && <text x={tipR43.x + 2.5} y={tipR43.y + 3} fontSize={2.5} fontFamily="var(--font-mono)" fontWeight={700} fill={PURPLE} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>R43 ({mmF(solution.reactions.R43)})</text>}
              <Arrow from={D} to={tipR14} color={PURPLE} width={0.85} progress={phase(k1, 0.6, 0.98)} />
              {k1 > 0.88 && <text x={tipR14.x + 2.5} y={tipR14.y + 2} fontSize={2.5} fontFamily="var(--font-mono)" fontWeight={700} fill={PURPLE} style={{ paintOrder: 'stroke', stroke: PAPER_BG, strokeWidth: 0.9 }}>R14 ({mmF(solution.reactions.R14)})</text>}
            </g>
          );
        })()}

        {k2 > 0 && (
          <g>
            <CurvedTorque
              center={A}
              r={16.5}
              startDeg={145}
              sweepDeg={80}
              ccw={true}
              color={GREEN}
              label={`Mу = ${solution.reactions.Mu.toFixed(2)} Н·м ↺`}
              labelPos={{ x: A.x - 19, y: A.y + 11 }}
              labelAnchor="end"
              progress={phase(k2, 0.1, 0.85)}
            />
          </g>
        )}

        {/* ===== FIG. 2: VELOCITY PLAN (BOTTOM LEFT) ===== */}
        <g>
          {v0 > 0 && (
            <>
              <Dot p={vp} label="p,a,d" dx={2.5} dy={4.2} anchor="start" filled color={INK} r={1.0} size={2.9} />
              <Arrow from={vp} to={vb} color={GREEN} width={0.85} progress={phase(v0, 0.56, 1)} />
              {v0 > 0.92 && v1 <= 0.72 && <Dot p={vb} label="b" dx={-2.5} dy={0.8} anchor="end" filled color={GREEN} r={1.0} size={3.1} />}
            </>
          )}
          {v1 > 0 && (
            <>
              {isActive('vel-1') && (
                <>
                  <line x1={vp.x + 8} y1={vp.y} x2={vb.x - 10} y2={vp.y} stroke={AMBER} strokeWidth={0.38} strokeDasharray="1.8 1.2" opacity={phase(v1, 0.15, 0.5)} />
                </>
              )}
              {v1 > 0.72 && (
                <Dot p={vc} label="b, c, sCB" dx={0} dy={-3.6} anchor="middle" filled color={GREEN} r={1.15} size={2.9} />
              )}
              {v1 > 0.88 && (
                <text x={63} y={230} textAnchor="middle" fontSize={2.45} fontFamily="var(--font-mono)" fill={GREEN}>
                  vCB = 0 · ωCB = 0
                </text>
              )}
            </>
          )}
          {v2 > 0 && (
            <Dot p={vsCD} label="sCD" dx={0} dy={-3.2} filled color={BLUE} r={0.85} size={2.6} />
          )}
          <text x={63} y={248} textAnchor="middle" fontSize={3.2} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
            Рисунок 2. План скоростей
          </text>
          <text x={63} y={253} textAnchor="middle" fontSize={2.35} fontFamily="var(--font-mono)" fill="#64748B">
            pb = pc = 50,0 мм · psCD = 25,0 мм · bc = 0
          </text>
        </g>

        {/* ===== FIG. 3: ACCELERATION PLAN (BOTTOM RIGHT) ===== */}
        <g>
          {a0 > 0 && (
            <>
              <Dot p={api} label="π,a,d" dx={2.8} dy={0.8} anchor="start" filled color={INK} r={1.0} size={2.9} />
              <Arrow from={api} to={ab} color={RED} width={0.85} progress={phase(a0, 0.52, 1)} />
              {a0 > 0.92 && <Dot p={ab} label="b" dx={3.0} dy={1.0} anchor="start" filled color={RED} r={1.0} size={3.1} />}
            </>
          )}
          {a1 > 0 && isActive('acc-1') && (
            <line
              x1={bcAcc1.x} y1={bcAcc1.y}
              x2={lerp(bcAcc1.x, bcAcc2.x, phase(a1, 0.35, 0.95))}
              y2={lerp(bcAcc1.y, bcAcc2.y, phase(a1, 0.35, 0.95))}
              stroke={BLUE} strokeWidth={0.44} strokeDasharray="1.8 1.2"
            />
          )}
          {a2 > 0 && (
            <>
              {!isDone('acc-2') && (
                <line x1={bcAcc1.x} y1={bcAcc1.y} x2={bcAcc2.x} y2={bcAcc2.y} stroke={BLUE} strokeWidth={0.3} strokeDasharray="1.6 1.2" opacity={0.5} />
              )}
              <Arrow from={api} to={anCD} color={RED} width={0.7} progress={phase(a2, 0.1, 0.42)} />
              {a2 > 0.4 && <Dot p={anCD} label="nCD" dx={3.0} dy={0.8} anchor="start" filled color={RED} r={0.8} size={2.5} />}
              {isActive('acc-2') && a2 > 0.45 && (
                <line
                  x1={cdAcc1.x} y1={cdAcc1.y}
                  x2={lerp(cdAcc1.x, cdAcc2.x, phase(a2, 0.45, 0.86))}
                  y2={lerp(cdAcc1.y, cdAcc2.y, phase(a2, 0.45, 0.86))}
                  stroke={AMBER} strokeWidth={0.45} strokeDasharray="1.8 1.2"
                />
              )}
              {a2 > 0.85 && (
                <>
                  <Arrow from={ab} to={ac} color={INK} width={0.68} progress={1} />
                  <Arrow from={anCD} to={ac} color={AMBER} width={0.62} progress={1} />
                  <Dot p={ac} label="c" dx={-3.0} dy={0.8} anchor="end" filled color={INK} r={1.0} size={3.1} />
                </>
              )}
            </>
          )}
          {a3 > 0 && (
            <>
              <Arrow from={api} to={ac} color={INK} width={0.82} progress={phase(a3, 0.05, 0.55)} />
              {a3 > 0.55 && (
                <>
                  <Dot p={asCB} label="sCB" dx={-3.0} dy={2.0} anchor="end" filled color={BLUE} r={0.82} size={2.5} />
                  <Dot p={asCD} label="sCD" dx={-2.5} dy={-2.4} anchor="end" filled color={BLUE} r={0.82} size={2.5} />
                </>
              )}
            </>
          )}
          <text x={158} y={258} textAnchor="middle" fontSize={3.2} fontFamily="var(--font-sans)" fontWeight={600} fill={INK}>
            Рисунок 3. План ускорений
          </text>
          <text x={158} y={263} textAnchor="middle" fontSize={2.25} fontFamily="var(--font-mono)" fill="#64748B">
            πb = 50,0 · πnCD = {solution.mm.pi_nCD.toFixed(1).replace('.', ',')} · nCDc = {solution.mm.nCD_c.toFixed(1).replace('.', ',')} мм
          </text>
          <text x={158} y={267.5} textAnchor="middle" fontSize={2.25} fontFamily="var(--font-mono)" fill="#64748B">
            bc = {solution.mm.b_c.toFixed(1).replace('.', ',')} · πc = {solution.mm.pi_c.toFixed(1).replace('.', ',')} · πsCB = {solution.mm.pi_sCB.toFixed(1).replace('.', ',')} · πsCD = {solution.mm.pi_sCD.toFixed(1).replace('.', ',')} мм
          </text>
        </g>

        {/* ===== LIVE TRANSFERRING INSTRUMENTS ===== */}
        {showInstruments && (
          <g>
            {isActive('pos-0') && (
              p0 < 0.38 ? (
                <RulerTool origin={A} angleDeg={0} length={48} label="d=48 мм" />
              ) : p0 < 0.65 ? (
                <RulerTool origin={ADcorner} angleDeg={90} length={40} label="h=40" />
              ) : (
                <>
                  <ProtractorTool center={A} targetDeg={90} progress={phase(p0, 0.62, 0.85)} radius={16} opacity={0.65} />
                  <RulerTool origin={A} angleDeg={-90} length={40} label="AB=40" accent={BLUE} />
                  <PencilTip at={lerpPt(A, B, phase(p0, 0.62, 0.98))} color={BLUE} />
                </>
              )
            )}

            {isActive('pos-1') && (() => {
              if (p1 < 0.5) {
                const aDeg = lerp(angBC - 22, angBC + 20, phase(p1, 0.08, 0.48));
                return <CompassTool center={B} tip={{ x: B.x + rBC * Math.cos((aDeg * Math.PI) / 180), y: B.y + rBC * Math.sin((aDeg * Math.PI) / 180) }} label="R₁=60 мм" />;
              }
              const aDeg = lerp(angDC + 14, angDC - 14, phase(p1, 0.52, 0.92));
              return <CompassTool center={D} tip={{ x: D.x + rCD * Math.cos((aDeg * Math.PI) / 180), y: D.y + rCD * Math.sin((aDeg * Math.PI) / 180) }} label="R₂=116 мм" />;
            })()}

            {isActive('pos-2') && (
              p2 < 0.45 ? (
                <>
                  <RulerTool origin={B} angleDeg={segAngleDeg(B, C)} length={rBC} label="BC" />
                  <PencilTip at={lerpPt(B, C, phase(p2, 0, 0.42))} />
                </>
              ) : (
                <>
                  <RulerTool origin={D} angleDeg={segAngleDeg(D, C)} length={rCD} label="CD" />
                  <PencilTip at={lerpPt(D, C, phase(p2, 0.32, 0.72))} />
                </>
              )
            )}

            {isActive('vel-0') && (() => {
              const midAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
              const slide = phase(v0, 0.14, 0.54);
              return (
                <>
                  <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={GREEN} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midAB} to={vp} progress={slide} color={GREEN} label="⊥ AB → полюс p" />
                  <SetSquareTool origin={lerpPt(midAB, vp, slide)} angleDeg={180} size={34} label="⊥ AB" accent={GREEN} />
                  {v0 > 0.56 && <PencilTip at={lerpPt(vp, vb, phase(v0, 0.56, 1))} color={GREEN} />}
                </>
              );
            })()}

            {isActive('vel-1') && (() => {
              const midCD = { x: (C.x + D.x) / 2, y: (C.y + D.y) / 2 };
              const slide = phase(v1, 0.08, 0.45);
              return (
                <>
                  <line x1={C.x} y1={C.y} x2={D.x} y2={D.y} stroke={AMBER} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midCD} to={vp} progress={slide} color={AMBER} label="⊥ CD (горизонталь) → p" />
                  <SetSquareTool origin={lerpPt(midCD, vp, slide)} angleDeg={180} size={34} label="⊥ CD" accent={AMBER} />
                </>
              );
            })()}

            {isActive('vel-2') && (
              <TransferGuideRay from={vsCD} to={D} progress={phase(v2, 0.1, 0.65)} color={GREEN} label="ωCD = 3,45 с⁻¹ ↺" />
            )}

            {isActive('acc-0') && (() => {
              const midAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
              const slide = phase(a0, 0.14, 0.52);
              return (
                <>
                  <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={RED} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midAB} to={api} progress={slide} color={RED} label="∥ AB (B→A) → π" />
                  <SetSquareTool origin={lerpPt(midAB, api, slide)} angleDeg={90} size={34} label="∥ AB" accent={RED} />
                  {a0 > 0.52 && <PencilTip at={lerpPt(api, ab, phase(a0, 0.52, 1))} color={RED} />}
                </>
              );
            })()}

            {isActive('acc-1') && (() => {
              const midBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
              const slide = phase(a1, 0.06, 0.36);
              return (
                <>
                  <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke={BLUE} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midBC} to={ab} progress={slide} color={BLUE} label="⊥ BC → точка b" />
                  <SetSquareTool origin={lerpPt(midBC, ab, slide)} angleDeg={segAngleDeg(bcAcc1, bcAcc2)} size={34} label="⊥ BC" accent={BLUE} />
                  {a1 > 0.35 && <PencilTip at={lerpPt(bcAcc1, bcAcc2, phase(a1, 0.35, 0.95))} color={BLUE} />}
                </>
              );
            })()}

            {isActive('acc-2') && (() => {
              const midCD = { x: (C.x + D.x) / 2, y: (C.y + D.y) / 2 };
              const slide = phase(a2, 0.1, 0.44);
              return (
                <>
                  <line x1={C.x} y1={C.y} x2={D.x} y2={D.y} stroke={AMBER} strokeWidth={2.0} opacity={0.45} />
                  <TransferGuideRay from={midCD} to={anCD} progress={slide} color={AMBER} label="⊥ CD → nCD" />
                  <SetSquareTool origin={lerpPt(midCD, anCD, slide)} angleDeg={180} size={32} label="⊥ CD" accent={AMBER} opacity={a2 > 0.85 ? 0.3 : 0.88} />
                  {a2 > 0.45 && a2 < 0.88 && <PencilTip at={lerpPt(cdAcc1, cdAcc2, phase(a2, 0.45, 0.86))} color={AMBER} />}
                </>
              );
            })()}
          </g>
        )}
      </g>
    </svg>
  );
}
