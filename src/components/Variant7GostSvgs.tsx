import React from 'react';
import { Vec2, vecLen } from '../kinematics/solver';
import { Variant7Solution } from '../kinematics/variant7Solver';

const fmt = (n: number, d = 1) => {
  const clean = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return clean.toFixed(d).replace('.', ',');
};

function GroundSupport({ x, y, ink = '#0F172A' }: { x: number; y: number; ink?: string }) {
  return (
    <g stroke={ink} strokeWidth="1.6" fill="none">
      <path d={`M ${x - 13} ${y + 13} L ${x} ${y} L ${x + 13} ${y + 13} Z`} fill="#FFFFFF" />
      <line x1={x - 19} y1={y + 13} x2={x + 19} y2={y + 13} strokeWidth="1.8" />
      {[-14, -7, 0, 7, 14].map((dx) => (
        <line key={dx} x1={x + dx} y1={y + 13} x2={x + dx - 5} y2={y + 19} strokeWidth="1.2" />
      ))}
    </g>
  );
}

function CurvedArcArrow({
  center,
  r,
  startDeg,
  sweepDeg,
  ccw,
  color,
  label,
  labelPos,
  labelAnchor = 'middle',
}: {
  center: Vec2;
  r: number;
  startDeg: number; // math CCW from +X
  sweepDeg: number;
  ccw: boolean;
  color: string;
  label: string;
  labelPos: Vec2;
  labelAnchor?: 'start' | 'middle' | 'end';
}) {
  const endDeg = startDeg + (ccw ? sweepDeg : -sweepDeg);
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
  const h = 8.5;

  return (
    <g>
      <path
        d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r} ${r} 0 0 ${flag} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
        fill="none"
        stroke={color}
        strokeWidth="1.9"
      />
      <polygon
        points={`${ex},${ey} ${ex - ux * h + px * h * 0.42},${ey - uy * h + py * h * 0.42} ${ex - ux * h - px * h * 0.42},${ey - uy * h - py * h * 0.42}`}
        fill={color}
      />
      <text
        x={labelPos.x}
        y={labelPos.y}
        textAnchor={labelAnchor}
        className="font-mono text-[10.5px] font-semibold"
        fill={color}
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        {label}
      </text>
    </g>
  );
}

function VecArrow({
  from,
  to,
  color,
  width = 2.1,
  dashed = false,
}: {
  from: Vec2;
  to: Vec2;
  color: string;
  width?: number;
  dashed?: boolean;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(9.5, Math.max(5.5, len * 0.25));
  const px = -uy;
  const py = ux;
  return (
    <g>
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dashed ? '5 3.5' : undefined}
        strokeLinecap="round"
      />
      <polygon
        points={`${to.x},${to.y} ${to.x - ux * head + px * head * 0.38},${to.y - uy * head + py * head * 0.38} ${to.x - ux * head - px * head * 0.38},${to.y - uy * head - py * head * 0.38}`}
        fill={color}
      />
    </g>
  );
}

interface Variant7SchemeSvgProps {
  solution: Variant7Solution;
  mode: 'fig1' | 'fig2';
}

export function Variant7SchemeSvg({ solution: sol, mode }: Variant7SchemeSvgProps) {
  const { params: p, points: pt, forces: f, reactions: r, mm } = sol;
  const width = 560;
  const height = mode === 'fig1' ? 424 : 448;
  const scale = mode === 'fig1' ? 780 : 770;
  const ox = mode === 'fig1' ? 215 : 234;
  const oy = mode === 'fig1' ? 242 : 254;

  const toSvg = (v: Vec2): Vec2 => ({
    x: ox + v.x * scale,
    y: oy - v.y * scale,
  });

  const A = toSvg(pt.A);
  const B = toSvg(pt.B);
  const C = toSvg(pt.C);
  const D = toSvg(pt.D);
  const SCB = toSvg(pt.SCB);
  const SCD = toSvg(pt.SCD);

  const arrowEnd = (start: Vec2, vec: Vec2, pxPerUnit: number, minPx: number, maxPx: number): Vec2 => {
    const m = vecLen(vec);
    if (m < 1e-6) return start;
    const len = Math.max(minPx, Math.min(maxPx, m * pxPerUnit));
    return { x: start.x + (vec.x / m) * len, y: start.y - (vec.y / m) * len };
  };

  const mmF = (v: Vec2) => fmt(vecLen(v) / p.muF, 1);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none bg-white"
      role="img"
      aria-label={
        mode === 'fig1'
          ? 'Кинематическая схема шарнирного четырёхзвенника ABCD'
          : 'План положений ABCD с силами, реакциями, скоростями и моментами'
      }
      data-testid={`var7-${mode}-svg`}
    >
      {/* Subtle engineering grid */}
      <g aria-hidden="true" stroke="#EDF1F6" strokeWidth="1">
        {Array.from({ length: Math.ceil(width / 28) }, (_, i) => (
          <line key={`v-${i}`} x1={i * 28} y1={0} x2={i * 28} y2={height} />
        ))}
        {Array.from({ length: Math.ceil(height / 28) }, (_, i) => (
          <line key={`h-${i}`} x1={0} y1={i * 28} x2={width} y2={i * 28} />
        ))}
      </g>

      {/* Reference horizontal axes through A and D */}
      <line x1={A.x - 56} y1={A.y} x2={D.x + 28} y2={A.y} stroke="#94A3B8" strokeWidth="1.1" strokeDasharray="5 4" />
      {mode === 'fig1' && (
        <line x1={A.x - 56} y1={D.y} x2={D.x + 28} y2={D.y} stroke="#94A3B8" strokeWidth="1.1" strokeDasharray="5 4" />
      )}

      {/* Right angle mark at A (phi = 90°) */}
      <path
        d={`M ${A.x + 15} ${A.y} L ${A.x + 15} ${A.y - 15} L ${A.x} ${A.y - 15}`}
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="1.3"
      />
      <text x={A.x + 20} y={A.y - 16} className="font-mono text-[10px] font-semibold fill-[#1D4ED8]">
        φ = 90°
      </text>

      {/* Fig 1 dimensions matching assignment card № 7 */}
      {mode === 'fig1' && (
        <g stroke="#475569" strokeWidth="1.05" fill="#334155">
          {/* d horizontal dimension below supports */}
          <line x1={A.x} y1={A.y + 22} x2={A.x} y2={372} strokeDasharray="3 3" stroke="#94A3B8" />
          <line x1={D.x} y1={D.y + 22} x2={D.x} y2={372} strokeDasharray="3 3" stroke="#94A3B8" />
          <VecArrow from={{ x: (A.x + D.x) / 2, y: 364 }} to={{ x: A.x + 1, y: 364 }} color="#475569" width={1.1} />
          <VecArrow from={{ x: (A.x + D.x) / 2, y: 364 }} to={{ x: D.x - 1, y: 364 }} color="#475569" width={1.1} />
          <text
            x={(A.x + D.x) / 2}
            y={383}
            textAnchor="middle"
            stroke="none"
            className="font-mono text-[10px] font-semibold fill-[#334155]"
          >
            d = 0,12 м ({fmt(mm.d, 0)} мм)
          </text>

          {/* h vertical dimension on the left of A */}
          <VecArrow from={{ x: A.x - 42, y: (A.y + D.y) / 2 }} to={{ x: A.x - 42, y: A.y + 1 }} color="#475569" width={1.1} />
          <VecArrow from={{ x: A.x - 42, y: (A.y + D.y) / 2 }} to={{ x: A.x - 42, y: D.y - 1 }} color="#475569" width={1.1} />
          <text
            x={A.x - 50}
            y={(A.y + D.y) / 2 + 4}
            textAnchor="end"
            stroke="none"
            className="font-mono text-[10px] font-semibold fill-[#334155]"
          >
            h = 0,10 м ({fmt(mm.h, 0)} мм)
          </text>

          {/* Link length callouts */}
          <text
            x={A.x - 12}
            y={(A.y + B.y) / 2 - 8}
            textAnchor="end"
            stroke="none"
            className="font-mono text-[10px] font-semibold fill-[#1D4ED8]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            LAB = {fmt(mm.AB, 0)} мм
          </text>
          <text
            x={(B.x + C.x) / 2 - 12}
            y={(B.y + C.y) / 2 - 10}
            textAnchor="end"
            stroke="none"
            className="font-mono text-[10px] font-semibold fill-[#0F172A]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            LBC = {fmt(mm.BC, 0)} мм
          </text>
          <text
            x={C.x + 14}
            y={(C.y + D.y) / 2 + 4}
            textAnchor="start"
            stroke="none"
            className="font-mono text-[10px] font-semibold fill-[#0F172A]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            LCD = {fmt(mm.CD, 0)} мм
          </text>
        </g>
      )}

      {/* Ground supports */}
      <GroundSupport x={A.x} y={A.y} />
      <GroundSupport x={D.x} y={D.y} />

      {/* Mechanism links */}
      <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#1D4ED8" strokeWidth="3.6" strokeLinecap="round" />
      <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#0F172A" strokeWidth="3.0" strokeLinecap="round" />
      <line x1={D.x} y1={D.y} x2={C.x} y2={C.y} stroke="#0F172A" strokeWidth="3.0" strokeLinecap="round" />

      {/* Angular velocity / torque on Fig 1 */}
      <CurvedArcArrow
        center={A}
        r={mode === 'fig1' ? 30 : 25}
        startDeg={40}
        sweepDeg={mode === 'fig1' ? 105 : 92}
        ccw={true}
        color="#1D4ED8"
        label={mode === 'fig1' ? 'ωAB = 10 с⁻¹ ↺' : 'ωAB ↺'}
        labelPos={mode === 'fig1' ? { x: A.x - 36, y: A.y - 22 } : { x: A.x - 28, y: A.y - 18 }}
        labelAnchor="end"
      />
      {mode === 'fig1' && (
        <CurvedArcArrow
          center={SCD}
          r={48}
          startDeg={55}
          sweepDeg={100}
          ccw={false}
          color="#7C3AED"
          label="Mпс = 40 Н·м ↻"
          labelPos={{ x: SCD.x + 54, y: SCD.y - 30 }}
          labelAnchor="start"
        />
      )}

      {/* Fig 2: Full velocities, centers of mass, forces, reactions & torques */}
      {mode === 'fig2' && (
        <g>
          {/* vB and vC */}
          <VecArrow from={B} to={{ x: B.x - 62, y: B.y }} color="#047857" width={2.1} />
          <text
            x={B.x - 68}
            y={B.y - 5}
            textAnchor="end"
            className="font-mono text-[10px] font-semibold fill-[#047857]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            vB (50,0)
          </text>

          <VecArrow from={C} to={{ x: C.x - 62, y: C.y }} color="#047857" width={2.1} />
          <text
            x={C.x - 68}
            y={C.y - 5}
            textAnchor="end"
            className="font-mono text-[10px] font-semibold fill-[#047857]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            vC (50,0)
          </text>

          {/* omega_CD on left of CD, clear of Mу */}
          <CurvedArcArrow
            center={D}
            r={38}
            startDeg={98}
            sweepDeg={64}
            ccw={true}
            color="#047857"
            label="ωCD ↺"
            labelPos={{ x: D.x - 38, y: D.y - 20 }}
            labelAnchor="end"
          />

          {/* Forces on SCB */}
          {(() => {
            const tGCB = arrowEnd(SCB, f.GCB, 0.9, 36, 48);
            const tPiCB = arrowEnd(SCB, f.PiCB, 1.45, 48, 54);
            const tGCD = arrowEnd(SCD, f.GCD, 1.0, 34, 42);
            const tPiCD = arrowEnd(SCD, f.PiCD, 2.2, 28, 36);
            const tR23 = arrowEnd(B, r.R23, 0.34, 52, 66);
            const tR43 = arrowEnd(C, r.R43, 0.32, 50, 66);
            const tR14 = arrowEnd(D, r.R14, 0.32, 52, 66);
            return (
              <g>
                <VecArrow from={SCB} to={tGCB} color="#B91C1C" width={2.0} />
                <text
                  x={tGCB.x - 6}
                  y={tGCB.y + 12}
                  textAnchor="end"
                  className="font-mono text-[9.5px] font-semibold fill-[#B91C1C]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  GCB ({mmF(f.GCB)})
                </text>

                <VecArrow from={SCB} to={tPiCB} color="#B45309" width={2.0} />
                <text
                  x={tPiCB.x - 6}
                  y={tPiCB.y - 5}
                  textAnchor="end"
                  className="font-mono text-[9.5px] font-semibold fill-[#B45309]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  PиCB ({mmF(f.PiCB)})
                </text>

                <VecArrow from={SCD} to={tGCD} color="#B91C1C" width={2.0} />
                <text
                  x={tGCD.x + 8}
                  y={tGCD.y + 6}
                  textAnchor="start"
                  className="font-mono text-[9.5px] font-semibold fill-[#B91C1C]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  GCD ({mmF(f.GCD)})
                </text>

                <VecArrow from={SCD} to={tPiCD} color="#B45309" width={2.0} />
                <text
                  x={tPiCD.x + 6}
                  y={tPiCD.y + 3}
                  textAnchor="start"
                  className="font-mono text-[9.5px] font-semibold fill-[#B45309]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  PиCD ({mmF(f.PiCD)})
                </text>

                <CurvedArcArrow
                  center={SCD}
                  r={72}
                  startDeg={68}
                  sweepDeg={92}
                  ccw={false}
                  color="#7C3AED"
                  label="Mпс = 40 Н·м ↻"
                  labelPos={{ x: SCD.x + 74, y: SCD.y - 46 }}
                  labelAnchor="start"
                />

                <VecArrow from={B} to={tR23} color="#7C3AED" width={2.3} />
                <text
                  x={tR23.x - 7}
                  y={tR23.y - 5}
                  textAnchor="end"
                  className="font-mono text-[9.5px] font-semibold fill-[#7C3AED]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  R23 ({mmF(r.R23)})
                </text>

                <VecArrow from={C} to={tR43} color="#7C3AED" width={2.3} />
                <text
                  x={tR43.x + 7}
                  y={tR43.y + 4}
                  textAnchor="start"
                  className="font-mono text-[9.5px] font-semibold fill-[#7C3AED]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  R43 ({mmF(r.R43)})
                </text>

                <VecArrow from={D} to={tR14} color="#7C3AED" width={2.3} />
                <text
                  x={tR14.x + 7}
                  y={tR14.y + 4}
                  textAnchor="start"
                  className="font-mono text-[9.5px] font-semibold fill-[#7C3AED]"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                >
                  R14 ({mmF(r.R14)})
                </text>

                <CurvedArcArrow
                  center={A}
                  r={48}
                  startDeg={152}
                  sweepDeg={68}
                  ccw={true}
                  color="#047857"
                  label={`Mу = ${fmt(r.Mu, 2)} Н·м ↺`}
                  labelPos={{ x: A.x - 54, y: A.y + 22 }}
                  labelAnchor="end"
                />
              </g>
            );
          })()}

          {/* Centers of mass */}
          <circle cx={SCB.x} cy={SCB.y} r={3.6} fill="#334155" stroke="#FFFFFF" strokeWidth="1.2" />
          <text
            x={SCB.x - 10}
            y={SCB.y - 8}
            textAnchor="end"
            className="font-mono text-[9.5px] font-semibold fill-[#334155]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            SCB
          </text>
          <circle cx={SCD.x} cy={SCD.y} r={3.6} fill="#334155" stroke="#FFFFFF" strokeWidth="1.2" />
          <text
            x={SCD.x - 10}
            y={SCD.y + 4}
            textAnchor="end"
            className="font-mono text-[9.5px] font-semibold fill-[#334155]"
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
          >
            SCD
          </text>
        </g>
      )}

      {/* Hinges A, B, C, D */}
      {[
        { pt: A, label: 'A', dx: -13, dy: 18, anchor: 'end' as const, stroke: '#0F172A' },
        { pt: B, label: 'B', dx: -10, dy: -11, anchor: 'end' as const, stroke: '#1D4ED8' },
        { pt: C, label: 'C', dx: 11, dy: -10, anchor: 'start' as const, stroke: '#0F172A' },
        { pt: D, label: 'D', dx: 14, dy: 18, anchor: 'start' as const, stroke: '#0F172A' },
      ].map((j) => (
        <g key={j.label}>
          <circle cx={j.pt.x} cy={j.pt.y} r={4.6} fill="#FFFFFF" stroke={j.stroke} strokeWidth="2.1" />
          <text
            x={j.pt.x + j.dx}
            y={j.pt.y + j.dy}
            textAnchor={j.anchor}
            className="font-mono text-[12px] font-bold"
            fill={j.stroke}
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
          >
            {j.label}
          </text>
        </g>
      ))}

      {/* Bottom scale bar */}
      <text x={14} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
        {mode === 'fig1'
          ? `μl = ${p.muL} м/мм · AB = ${fmt(mm.AB, 0)} · BC = ${fmt(mm.BC, 0)} · CD = ${fmt(mm.CD, 0)} мм`
          : `μl = ${p.muL} м/мм · μF = ${fmt(p.muF, 0)} Н/мм (в скобках — точная длина стрелки в мм)`}
      </text>
    </svg>
  );
}

export function Variant7VelocitySvg({ solution: sol }: { solution: Variant7Solution }) {
  const { params: p, mm } = sol;
  const width = 460;
  const height = 200;
  const pole: Vec2 = { x: 344, y: 100 };
  const bc: Vec2 = { x: 104, y: 100 }; // 240 px -> 50 mm
  const sCD: Vec2 = { x: 224, y: 100 }; // midpoint -> 25 mm

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none bg-white"
      role="img"
      aria-label="План скоростей варианта № 7"
      data-testid="var7-vel-svg"
    >
      {/* Subtle grid */}
      <g aria-hidden="true" stroke="#EDF1F6" strokeWidth="1">
        {Array.from({ length: Math.ceil(width / 24) }, (_, i) => (
          <line key={`vx-${i}`} x1={i * 24} y1={0} x2={i * 24} y2={height} />
        ))}
        {Array.from({ length: Math.ceil(height / 24) }, (_, i) => (
          <line key={`vy-${i}`} x1={0} y1={i * 24} x2={width} y2={i * 24} />
        ))}
      </g>

      {/* Main velocity vector pb = pc */}
      <VecArrow from={pole} to={bc} color="#047857" width={2.8} />

      {/* Segment label above */}
      <text
        x={(pole.x + bc.x) / 2}
        y={pole.y - 24}
        textAnchor="middle"
        className="font-mono text-[10.5px] font-semibold fill-[#047857]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        vB = vC = vSCB = 1,00 м/с ({fmt(mm.pb, 1)} мм)
      </text>

      {/* Special note below */}
      <text
        x={(pole.x + bc.x) / 2}
        y={pole.y + 34}
        textAnchor="middle"
        className="font-mono text-[10px] fill-[#475569]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        bc = 0 · vCB = 0 · ωCB = 0 (точки b, c, sCB совпадают)
      </text>

      {/* Center of mass sCD */}
      <circle cx={sCD.x} cy={sCD.y} r={3.6} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={sCD.x}
        y={sCD.y + 16}
        textAnchor="middle"
        className="font-mono text-[10px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        sCD (25,0 мм)
      </text>

      {/* Pole p,a,d */}
      <circle cx={pole.x} cy={pole.y} r={4.6} fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={pole.x + 12}
        y={pole.y + 4}
        textAnchor="start"
        className="font-mono text-[11px] font-semibold fill-[#0F172A]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        p, a, d
      </text>

      {/* Point b,c,sCB */}
      <circle cx={bc.x} cy={bc.y} r={4.2} fill="#047857" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={bc.x - 10}
        y={bc.y + 4}
        textAnchor="end"
        className="font-mono text-[11px] font-semibold fill-[#047857]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        b, c, sCB
      </text>

      <text x={14} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
        μv = {fmt(p.muV, 2)} (м/с)/мм · ωCD = {fmt(sol.omega.CD, 3)} с⁻¹ (↺)
      </text>
    </svg>
  );
}

export function Variant7AccelerationSvg({ solution: sol }: { solution: Variant7Solution }) {
  const { params: p, mm } = sol;
  const width = 480;
  const height = 385;
  const pxPerMm = 5.4;

  const Pi: Vec2 = { x: 356, y: 66 };
  const B: Vec2 = { x: Pi.x, y: Pi.y + mm.pi_b * pxPerMm }; // 50 mm down -> 336
  const NCD: Vec2 = { x: Pi.x, y: Pi.y + mm.pi_nCD * pxPerMm }; // 17.24 mm down -> 159.1
  const C: Vec2 = { x: NCD.x - mm.nCD_c * pxPerMm, y: NCD.y }; // 24.57 mm left -> 223.3
  const SCB: Vec2 = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
  const SCD: Vec2 = { x: (Pi.x + C.x) / 2, y: (Pi.y + C.y) / 2 };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none bg-white"
      role="img"
      aria-label="План ускорений варианта № 7"
      data-testid="var7-acc-svg"
    >
      {/* Subtle grid */}
      <g aria-hidden="true" stroke="#EDF1F6" strokeWidth="1">
        {Array.from({ length: Math.ceil(width / 27) }, (_, i) => (
          <line key={`ax-${i}`} x1={i * 27} y1={0} x2={i * 27} y2={height} />
        ))}
        {Array.from({ length: Math.ceil(height / 27) }, (_, i) => (
          <line key={`ay-${i}`} x1={0} y1={i * 27} x2={width} y2={i * 27} />
        ))}
      </g>

      {/* Right-angle marker at nCD */}
      <path
        d={`M ${NCD.x - 11} ${NCD.y} L ${NCD.x - 11} ${NCD.y - 11} L ${NCD.x} ${NCD.y - 11}`}
        fill="none"
        stroke="#64748B"
        strokeWidth="1.2"
      />

      {/* Primary vectors from pole pi */}
      <VecArrow from={Pi} to={B} color="#B91C1C" width={2.3} />
      <VecArrow from={Pi} to={NCD} color="#B91C1C" width={2.1} dashed />
      <VecArrow from={Pi} to={C} color="#0F172A" width={2.3} />

      {/* Components */}
      <VecArrow from={NCD} to={C} color="#B45309" width={2.1} />
      <VecArrow from={B} to={C} color="#1D4ED8" width={2.1} />

      {/* Subtle ray to sCB */}
      <line x1={Pi.x} y1={Pi.y} x2={SCB.x} y2={SCB.y} stroke="#94A3B8" strokeWidth="1.1" strokeDasharray="3 3" />

      {/* Segment dimension labels (mm) */}
      <text
        x={Pi.x + 12}
        y={(NCD.y + B.y) / 2 + 4}
        textAnchor="start"
        className="font-mono text-[9.5px] font-semibold fill-[#B91C1C]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        πb = {fmt(mm.pi_b, 1)} мм
      </text>
      <text
        x={Pi.x + 12}
        y={(Pi.y + NCD.y) / 2 + 3}
        textAnchor="start"
        className="font-mono text-[9px] font-semibold fill-[#B91C1C]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        πnCD ({fmt(mm.pi_nCD, 1)})
      </text>
      <text
        x={(NCD.x + C.x) / 2}
        y={NCD.y + 15}
        textAnchor="middle"
        className="font-mono text-[9px] font-semibold fill-[#B45309]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        aCDτ ({fmt(mm.nCD_c, 1)} мм)
      </text>
      <text
        x={(B.x + C.x) / 2 - 14}
        y={(B.y + C.y) / 2 + 12}
        textAnchor="end"
        className="font-mono text-[9px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        aCBτ ({fmt(mm.b_c, 1)} мм)
      </text>
      <text
        x={(Pi.x + C.x) / 2 - 14}
        y={(Pi.y + C.y) / 2 - 14}
        textAnchor="end"
        className="font-mono text-[9.5px] font-semibold fill-[#0F172A]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        aC ({fmt(mm.pi_c, 1)} мм)
      </text>

      {/* Centers of mass */}
      <circle cx={SCB.x} cy={SCB.y} r={3.6} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={SCB.x + 11}
        y={SCB.y - 3}
        textAnchor="start"
        className="font-mono text-[9.5px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        sCB ({fmt(mm.pi_sCB, 1)})
      </text>

      <circle cx={SCD.x} cy={SCD.y} r={3.6} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={SCD.x + 6}
        y={SCD.y + 16}
        textAnchor="start"
        className="font-mono text-[9.5px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        sCD ({fmt(mm.pi_sCD, 1)})
      </text>

      {/* Vertices */}
      <circle cx={Pi.x} cy={Pi.y} r={4.6} fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={Pi.x + 12}
        y={Pi.y + 4}
        className="font-mono text-[11px] font-semibold fill-[#0F172A]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        π, a, d
      </text>

      <circle cx={NCD.x} cy={NCD.y} r={3.2} fill="#B91C1C" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={NCD.x + 11}
        y={NCD.y + 4}
        className="font-mono text-[10px] font-semibold fill-[#B91C1C]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        nCD
      </text>

      <circle cx={B.x} cy={B.y} r={3.8} fill="#B91C1C" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={B.x + 12}
        y={B.y + 4}
        className="font-mono text-[11px] font-semibold fill-[#B91C1C]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        b
      </text>

      <circle cx={C.x} cy={C.y} r={4.0} fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.2" />
      <text
        x={C.x - 11}
        y={C.y + 4}
        textAnchor="end"
        className="font-mono text-[11px] font-semibold fill-[#0F172A]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}
      >
        c
      </text>

      <text x={14} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
        μa = {fmt(p.muA, 2)} (м/с²)/мм · в скобках — длина от π или компонента в мм
      </text>
    </svg>
  );
}
