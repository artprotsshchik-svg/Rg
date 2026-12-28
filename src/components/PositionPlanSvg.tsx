import React from 'react';
import { KinematicSolution, MechanismParams, Vec2, vecLen } from '../kinematics/solver';

export interface PositionOverlayOptions {
  showVelocities: boolean;
  showAccelerations: boolean;
  showCentersOfMass: boolean;
  showDimensions: boolean;
  showCrankCircle: boolean;
  showAngles: boolean;
}

interface PositionPlanSvgProps {
  solution: KinematicSolution;
  params: MechanismParams;
  overlays: PositionOverlayOptions;
  mode?: 'fig1' | 'fig2';
  className?: string;
}

const ARROW_IDS = {
  vel: 'pos-arrow-vel',
  acc: 'pos-arrow-acc',
  cor: 'pos-arrow-cor',
  omega: 'pos-arrow-omega',
};

function GroundSupport({ x, y, label, labelOffset = { x: 0, y: 26 } }: { x: number; y: number; label?: string; labelOffset?: Vec2 }) {
  const hatches = [-12, -6, 0, 6, 12];
  return (
    <g>
      <polygon
        points={`${x},${y} ${x - 10},${y + 13} ${x + 10},${y + 13}`}
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.4"
      />
      <line x1={x - 16} y1={y + 13} x2={x + 16} y2={y + 13} stroke="#0F172A" strokeWidth="1.6" />
      {hatches.map((dx) => (
        <line
          key={dx}
          x1={x + dx}
          y1={y + 13}
          x2={x + dx - 4.5}
          y2={y + 19}
          stroke="#475569"
          strokeWidth="1"
        />
      ))}
      {label && (
        <text
          x={x + labelOffset.x}
          y={y + labelOffset.y}
          textAnchor="middle"
          className="font-mono text-[11px] font-semibold fill-[#0F172A]"
        >
          {label}
        </text>
      )}
    </g>
  );
}

function VectorArrow({
  x1,
  y1,
  dx,
  dy,
  color,
  markerId,
  label,
  labelSide = 'left',
  labelShift,
  dashed = false,
  strokeWidth = 1.6,
}: {
  x1: number;
  y1: number;
  dx: number;
  dy: number;
  color: string;
  markerId: string;
  label?: string;
  labelSide?: 'left' | 'right' | 'end';
  labelShift?: Vec2;
  dashed?: boolean;
  strokeWidth?: number;
}) {
  const len = Math.hypot(dx, dy);
  if (len < 6) return null;
  const x2 = x1 + dx;
  const y2 = y1 + dy;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  let lx = x2 + ux * 11;
  let ly = y2 + uy * 11;
  if (labelSide === 'left') {
    lx = x1 + dx * 0.62 + nx * 13;
    ly = y1 + dy * 0.62 + ny * 13;
  } else if (labelSide === 'right') {
    lx = x1 + dx * 0.62 - nx * 13;
    ly = y1 + dy * 0.62 - ny * 13;
  }
  if (labelShift) {
    lx += labelShift.x;
    ly += labelShift.y;
  }

  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '4 2.5' : undefined}
        markerEnd={`url(#${markerId})`}
      />
      {label && (
        <text
          x={lx}
          y={ly}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          className="font-mono text-[9.5px] font-semibold"
          style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function OmegaArc({
  cx,
  cy,
  radius,
  startDeg,
  omega,
  color,
  label,
}: {
  cx: number;
  cy: number;
  radius: number;
  startDeg: number;
  omega: number;
  color: string;
  label: string;
}) {
  if (Math.abs(omega) < 0.02) return null;
  const sweepDeg = omega > 0 ? 48 : -48; // +omega = CCW in physics => CCW in SVG (y flipped handled outside)
  const r0 = (startDeg * Math.PI) / 180;
  const r1 = ((startDeg + sweepDeg) * Math.PI) / 180;
  // Convert physics CCW angles to SVG coords (y down)
  const x0 = cx + radius * Math.cos(r0);
  const y0 = cy - radius * Math.sin(r0);
  const x1 = cx + radius * Math.cos(r1);
  const y1 = cy - radius * Math.sin(r1);
  const sweepFlag = omega > 0 ? 0 : 1;

  const midRad = ((startDeg + sweepDeg * 0.5) * Math.PI) / 180;
  const lx = cx + (radius + 14) * Math.cos(midRad);
  const ly = cy - (radius + 14) * Math.sin(midRad);

  return (
    <g>
      <path
        d={`M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${radius} ${radius} 0 0 ${sweepFlag} ${x1.toFixed(1)} ${y1.toFixed(1)}`}
        fill="none"
        stroke={color}
        strokeWidth="1.3"
        markerEnd={`url(#${ARROW_IDS.omega})`}
      />
      <text
        x={lx}
        y={ly}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={color}
        className="font-mono text-[9.5px] font-semibold"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        {label}
      </text>
    </g>
  );
}

export function PositionPlanSvg({
  solution,
  params,
  overlays,
  mode = 'fig2',
  className = '',
}: PositionPlanSvgProps) {
  const isFig1 = mode === 'fig1';
  const width = 620;
  const height = isFig1 ? 340 : 400;

  // Tighter framing so mechanism and vectors have generous breathing room
  const minX = -0.072;
  const maxX = Math.max(params.la + params.le + 0.048, 0.218);
  const minY = -0.062;
  const maxY = Math.max(params.lc + params.ld + 0.052, 0.186);

  const worldW = maxX - minX;
  const worldH = maxY - minY;
  const padL = 36;
  const padR = isFig1 ? 66 : 36;
  const padT = isFig1 ? 34 : 38;
  const padB = isFig1 ? 44 : 26;
  const scale = Math.min((width - padL - padR) / worldW, (height - padT - padB) / worldH);
  const offsetX = padL + (width - padL - padR - worldW * scale) / 2;
  const offsetY = padT + (height - padT - padB - worldH * scale) / 2;

  const toSvg = (p: Vec2): Vec2 => ({
    x: offsetX + (p.x - minX) * scale,
    y: offsetY + (maxY - p.y) * scale,
  });

  const { A, B, C, E, F, G, S2, S3, S4, S6 } = solution.points;
  const pA = toSvg(A);
  const pB = toSvg(B);
  const pC = toSvg(C);
  const pE = toSvg(E);
  const pF = toSvg(F);
  const pG = toSvg(G);
  const pS2 = toSvg(S2);
  const pS3 = toSvg(S3);
  const pS4 = toSvg(S4);
  const pS6 = toSvg(S6);

  // Slider block rotation along CG
  const cgAngleDeg = -((solution.angles.CG * 180) / Math.PI);

  // Scale helper for velocity and acceleration arrows on Fig 2 (visual clarity, clamped)
  const vScale = 98;
  const aScale = 5.2;
  const toVecSvg = (v: Vec2, s: number, maxPx = 62, minPx = 24): Vec2 => {
    const raw = vecLen(v) * s;
    if (raw < 0.05) return { x: 0, y: 0 };
    const clamped = Math.max(minPx, Math.min(maxPx, raw));
    const k = clamped / vecLen(v);
    return { x: v.x * k, y: -v.y * k };
  };

  const gridStepM = 0.02;
  const gridX: number[] = [];
  for (let gx = Math.floor(minX / gridStepM) * gridStepM; gx <= maxX; gx += gridStepM) {
    gridX.push(offsetX + (gx - minX) * scale);
  }
  const gridY: number[] = [];
  for (let gy = Math.floor(minY / gridStepM) * gridStepM; gy <= maxY; gy += gridStepM) {
    gridY.push(offsetY + (maxY - gy) * scale);
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full h-auto block select-none bg-white ${className}`}
      role="img"
      aria-label={
        isFig1
          ? 'Кинематическая схема шестизвенного кулисного механизма'
          : `План положений механизма при угле φ₂ = ${solution.phi2Deg.toFixed(0)}°`
      }
      data-testid={isFig1 ? 'fig1-svg' : 'fig2-svg'}
    >
      <defs>
        <marker id={ARROW_IDS.vel} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#047857" />
        </marker>
        <marker id={ARROW_IDS.acc} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B91C1C" />
        </marker>
        <marker id={ARROW_IDS.cor} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B45309" />
        </marker>
        <marker id={ARROW_IDS.omega} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1.2 L 7 4 L 0 6.8 z" fill="#1D4ED8" />
        </marker>
      </defs>

      {/* Millimeter drafting grid */}
      {!isFig1 && (
        <g aria-hidden="true">
          {gridX.map((x, i) => (
            <line key={`gx-${i}`} x1={x} y1={0} x2={x} y2={height} stroke="#EDF1F6" strokeWidth="1" />
          ))}
          {gridY.map((y, i) => (
            <line key={`gy-${i}`} x1={0} y1={y} x2={width} y2={y} stroke="#EDF1F6" strokeWidth="1" />
          ))}
        </g>
      )}

      {/* Crank trajectory circle */}
      {overlays.showCrankCircle && !isFig1 && (
        <circle
          cx={pA.x}
          cy={pA.y}
          r={params.lAB * scale}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      )}

      {/* Reference horizontal axis & crank angle φ₂ arc */}
      {overlays.showAngles && (
        <g>
          <line
            x1={pA.x - 16}
            y1={pA.y}
            x2={pA.x + 62}
            y2={pA.y}
            stroke="#94A3B8"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          {(() => {
            const r = 34;
            const phi = solution.phi2Rad;
            const ex = pA.x + r * Math.cos(phi);
            const ey = pA.y - r * Math.sin(phi);
            const large = ((solution.phi2Deg % 360) + 360) % 360 > 180 ? 1 : 0;
            const labelAngle = Math.min(phi * 0.42, 0.55);
            return (
              <>
                <path
                  d={`M ${(pA.x + r).toFixed(1)} ${pA.y.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="1.2"
                />
                <text
                  x={pA.x + (r + 22) * Math.cos(labelAngle)}
                  y={pA.y - (r + 22) * Math.sin(labelAngle)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="font-mono text-[10px] font-semibold fill-[#1D4ED8]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
                >
                  φ₂={Math.round(solution.phi2Deg)}°
                </text>
              </>
            );
          })()}
        </g>
      )}

      {/* Dimension lines (Fig 1 & optional on Fig 2) */}
      {(isFig1 || overlays.showDimensions) && (
        <g className="font-mono text-[10.5px] fill-[#334155]">
          {/* la: A -> G horizontally */}
          <line x1={pA.x} y1={pA.y + 24} x2={pA.x} y2={pA.y + 42} stroke="#94A3B8" strokeWidth="0.9" />
          <line x1={pG.x} y1={pG.y + 24} x2={pG.x} y2={pA.y + 42} stroke="#94A3B8" strokeWidth="0.9" />
          <line x1={pA.x} y1={pA.y + 37} x2={pG.x} y2={pA.y + 37} stroke="#475569" strokeWidth="1" />
          <text x={(pA.x + pG.x) / 2} y={pA.y + 33} textAnchor="middle">
            la = {params.la} м
          </text>

          {/* lc: vertical A -> G on right side */}
          <line x1={pA.x} y1={pA.y} x2={pF.x + 42} y2={pA.y} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={pG.x} y1={pG.y} x2={pF.x + 42} y2={pG.y} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={pF.x + 36} y1={pA.y} x2={pF.x + 36} y2={pG.y} stroke="#475569" strokeWidth="1" />
          <text x={pF.x + 42} y={(pA.y + pG.y) / 2 + 3} className="text-[10px]">
            lc
          </text>

          {/* ld: vertical G -> F */}
          <line x1={pF.x} y1={pF.y} x2={pF.x + 42} y2={pF.y} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={pF.x + 36} y1={pG.y} x2={pF.x + 36} y2={pF.y} stroke="#475569" strokeWidth="1" />
          <text x={pF.x + 42} y={(pG.y + pF.y) / 2 + 3} className="text-[10px]">
            ld
          </text>

          {/* le: horizontal G -> F placed clearly above F */}
          <line x1={pG.x} y1={pG.y} x2={pG.x} y2={pF.y - 36} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={pF.x} y1={pF.y} x2={pF.x} y2={pF.y - 36} stroke="#94A3B8" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={pG.x} y1={pF.y - 31} x2={pF.x} y2={pF.y - 31} stroke="#475569" strokeWidth="1" />
          <text x={(pG.x + pF.x) / 2} y={pF.y - 36} textAnchor="middle" className="text-[10px]">
            le
          </text>
        </g>
      )}

      {/* Ground supports */}
      <GroundSupport x={pA.x} y={pA.y} label="1" labelOffset={{ x: -24, y: 12 }} />
      <GroundSupport x={pG.x} y={pG.y} />
      <GroundSupport x={pF.x} y={pF.y} />

      {/* Mechanism Links */}
      <line x1={pG.x} y1={pG.y} x2={pC.x} y2={pC.y} stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
      <line x1={pF.x} y1={pF.y} x2={pE.x} y2={pE.y} stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
      <line x1={pB.x} y1={pB.y} x2={pC.x} y2={pC.y} stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
      <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke="#1D4ED8" strokeWidth="3.2" strokeLinecap="round" />

      {/* Link 5: Slider block at D, E aligned with rocker CG */}
      <g transform={`translate(${pE.x.toFixed(2)}, ${pE.y.toFixed(2)}) rotate(${cgAngleDeg.toFixed(2)})`}>
        <rect
          x={-16}
          y={-9}
          width={32}
          height={18}
          rx={2}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="1.9"
        />
        <line x1={-16} y1={0} x2={16} y2={0} stroke="#CBD5E1" strokeWidth="0.9" strokeDasharray="3 2" />
      </g>

      {/* Angular velocity curved arrows */}
      {!isFig1 && overlays.showVelocities && (
        <g>
          <OmegaArc
            cx={pA.x}
            cy={pA.y}
            radius={38}
            startDeg={solution.phi2Deg + 18}
            omega={solution.omega.AB}
            color="#1D4ED8"
            label="ω₂"
          />
          <OmegaArc
            cx={pB.x}
            cy={pB.y}
            radius={30}
            startDeg={(solution.angles.BC * 180) / Math.PI - 12}
            omega={solution.omega.CB}
            color="#1D4ED8"
            label="ωCB"
          />
          <OmegaArc
            cx={pG.x}
            cy={pG.y}
            radius={42}
            startDeg={(solution.angles.CG * 180) / Math.PI - 16}
            omega={solution.omega.CG}
            color="#1D4ED8"
            label="ωCG"
          />
          <OmegaArc
            cx={pF.x}
            cy={pF.y}
            radius={44}
            startDeg={(solution.angles.EF * 180) / Math.PI + 8}
            omega={solution.omega.EF}
            color="#1D4ED8"
            label="ωEF"
          />
        </g>
      )}

      {/* Velocity vector overlays on Fig 2 (with staggered offsets near C and E) */}
      {!isFig1 && overlays.showVelocities && (
        <g>
          {(() => {
            const vb = toVecSvg(solution.vel.B, vScale, 54, 24);
            const vcb = toVecSvg(solution.vel.CB, vScale, 60, 28);
            const vcg = toVecSvg(solution.vel.CG, vScale, 54, 28);
            const ved = toVecSvg(solution.vel.ED, vScale, 42, 24);
            const vef = toVecSvg(solution.vel.EF, vScale, 56, 30);
            return (
              <>
                <VectorArrow x1={pB.x} y1={pB.y} dx={vb.x} dy={vb.y} color="#047857" markerId={ARROW_IDS.vel} label="vB" labelSide="end" />
                <VectorArrow x1={pC.x} y1={pC.y} dx={vcb.x} dy={vcb.y} color="#047857" markerId={ARROW_IDS.vel} label="vCB" labelSide="end" labelShift={{ x: 10, y: 2 }} />
                <VectorArrow x1={pC.x} y1={pC.y} dx={vcg.x} dy={vcg.y} color="#047857" markerId={ARROW_IDS.vel} label="vCG" labelSide="end" labelShift={{ x: -24, y: -12 }} />
                <VectorArrow x1={pE.x} y1={pE.y} dx={ved.x} dy={ved.y} color="#047857" markerId={ARROW_IDS.vel} label="vED" labelSide="end" labelShift={{ x: -28, y: 2 }} dashed />
                <VectorArrow x1={pE.x} y1={pE.y} dx={vef.x} dy={vef.y} color="#047857" markerId={ARROW_IDS.vel} label="vEF" labelSide="end" labelShift={{ x: 18, y: -12 }} />
              </>
            );
          })()}
        </g>
      )}

      {/* Acceleration vector overlays on Fig 2 */}
      {!isFig1 && overlays.showAccelerations && (
        <g>
          {(() => {
            const abn = toVecSvg(solution.acc.B_n, aScale, 36, 20);
            const acbn = toVecSvg(solution.acc.CB_n, aScale, 42, 24);
            const acgn = toVecSvg(solution.acc.CG_n, aScale, 38, 22);
            const aedCor = toVecSvg(solution.acc.ED_cor, aScale * 4, 54, 32);
            const aefn = toVecSvg(solution.acc.EF_n, aScale * 4, 42, 26);
            return (
              <>
                <VectorArrow x1={pB.x} y1={pB.y} dx={abn.x} dy={abn.y} color="#B91C1C" markerId={ARROW_IDS.acc} label="aBn" labelSide="right" strokeWidth={1.4} />
                <VectorArrow x1={pC.x} y1={pC.y} dx={acbn.x} dy={acbn.y} color="#B91C1C" markerId={ARROW_IDS.acc} label="aCBn" labelSide="end" labelShift={{ x: -18, y: 2 }} strokeWidth={1.4} />
                <VectorArrow x1={pC.x} y1={pC.y} dx={acgn.x} dy={acgn.y} color="#B91C1C" markerId={ARROW_IDS.acc} label="aCGn" labelSide="end" labelShift={{ x: -12, y: 12 }} strokeWidth={1.4} />
                <VectorArrow x1={pE.x} y1={pE.y} dx={aefn.x} dy={aefn.y} color="#B91C1C" markerId={ARROW_IDS.acc} label="aEFn" labelSide="end" labelShift={{ x: 6, y: 12 }} strokeWidth={1.4} />
                <VectorArrow x1={pE.x} y1={pE.y} dx={aedCor.x} dy={aedCor.y} color="#B45309" markerId={ARROW_IDS.cor} label="aEDкор" labelSide="end" labelShift={{ x: 18, y: -4 }} strokeWidth={1.65} />
              </>
            );
          })()}
        </g>
      )}

      {/* Link number labels on Fig 1 */}
      {isFig1 && (
        <g className="font-mono text-[11px] font-semibold fill-[#1E293B]">
          <text x={(pA.x + pB.x) / 2 - 14} y={(pA.y + pB.y) / 2 - 4}>2</text>
          <text x={(pB.x + pC.x) / 2 - 15} y={(pB.y + pC.y) / 2 + 2}>3</text>
          <text x={(pG.x + pC.x) / 2 - 8} y={(pG.y + pC.y) / 2 + 16}>4</text>
          <text x={pE.x + 8} y={pE.y + 27}>5</text>
          <text x={(pE.x + pF.x) / 2 + 4} y={(pE.y + pF.y) / 2 - 11}>6</text>
        </g>
      )}

      {/* Centers of mass S2..S6 */}
      {!isFig1 && overlays.showCentersOfMass && (
        <g className="font-mono text-[10px] font-semibold fill-[#334155]">
          {[
            { pt: pS2, label: 'S₂', ox: -14, oy: 2 },
            { pt: pS3, label: 'S₃', ox: -15, oy: 2 },
            { pt: pS4, label: 'S₄', ox: 0, oy: 15 },
            { pt: pS6, label: 'S₆', ox: 0, oy: -12 },
          ].map(({ pt, label, ox, oy }) => (
            <g key={label}>
              <circle cx={pt.x} cy={pt.y} r={3.2} fill="#334155" stroke="#FFFFFF" strokeWidth="1.2" />
              <text
                x={pt.x + ox}
                y={pt.y + oy}
                textAnchor="middle"
                style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
              >
                {label}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Hinged joints */}
      {[
        { pt: pA, label: 'A', ox: -15, oy: -8 },
        { pt: pB, label: 'B', ox: -15, oy: 6 },
        { pt: pC, label: 'C', ox: -18, oy: -10 },
        { pt: pE, label: isFig1 ? 'D,E' : 'D,E,S₅', ox: isFig1 ? 12 : 10, oy: isFig1 ? -22 : 34 },
        { pt: pF, label: 'F', ox: 0, oy: -15 },
        { pt: pG, label: 'G', ox: 16, oy: -8 },
      ].map(({ pt, label, ox, oy }) => (
        <g key={label}>
          <circle cx={pt.x} cy={pt.y} r={4.5} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <text
            x={pt.x + ox}
            y={pt.y + oy}
            textAnchor="middle"
            className="font-mono text-[11px] font-semibold fill-[#0F172A]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
          >
            {label}
          </text>
        </g>
      ))}

      {/* Subtle scale legend */}
      {!isFig1 && (
        <text x={12} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
          μl = {params.muL} м/мм · GD = {solution.draftingMm.GD.toFixed(1)} мм
        </text>
      )}
    </svg>
  );
}
