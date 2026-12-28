import React from 'react';
import { KinematicSolution, MechanismParams, Vec2, vecAdd } from '../kinematics/solver';

interface AccelerationPlanSvgProps {
  solution: KinematicSolution;
  params: MechanismParams;
  showCenters?: boolean;
  className?: string;
}

export function AccelerationPlanSvg({
  solution,
  params,
  showCenters = true,
  className = '',
}: AccelerationPlanSvgProps) {
  const width = 460;
  const height = 400;

  const pole: Vec2 = { x: 0, y: 0 };
  const nCB = vecAdd(solution.acc.B, solution.acc.CB_n);
  const nCG = solution.acc.CG_n;
  const kED = vecAdd(solution.acc.D, solution.acc.ED_cor);
  const nEF = solution.acc.EF_n;

  const pts = {
    pi: pole,
    b: solution.acc.B,
    nCB,
    c: solution.acc.C,
    nCG,
    d: solution.acc.D,
    kED,
    nEF,
    e: solution.acc.E,
    s2: solution.acc.S2,
    s3: solution.acc.S3,
    s4: solution.acc.S4,
    s6: solution.acc.S6,
  };

  const all = Object.values(pts);
  const minX = Math.min(...all.map((p) => p.x));
  const maxX = Math.max(...all.map((p) => p.x));
  const minY = Math.min(...all.map((p) => p.y));
  const maxY = Math.max(...all.map((p) => p.y));

  const spanX = Math.max(maxX - minX, 2);
  const spanY = Math.max(maxY - minY, 2);
  const pad = 54;
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const ox = pad + (width - pad * 2 - (maxX - minX) * scale) / 2;
  const oy = pad + (height - pad * 2 - (maxY - minY) * scale) / 2;

  const toSvg = (v: Vec2): Vec2 => ({
    x: ox + (v.x - minX) * scale,
    y: oy + (maxY - v.y) * scale,
  });

  const Pi = toSvg(pts.pi);
  const B = toSvg(pts.b);
  const NCB = toSvg(pts.nCB);
  const C = toSvg(pts.c);
  const NCG = toSvg(pts.nCG);
  const D = toSvg(pts.d);
  const KED = toSvg(pts.kED);
  const NEF = toSvg(pts.nEF);
  const E = toSvg(pts.e);
  const S2 = toSvg(pts.s2);
  const S3 = toSvg(pts.s3);
  const S4 = toSvg(pts.s4);
  const S6 = toSvg(pts.s6);

  const centroid = {
    x: (Pi.x + B.x + C.x + E.x) / 4,
    y: (Pi.y + B.y + C.y + E.y) / 4,
  };
  const labelOut = (pt: Vec2, dist = 14): Vec2 => {
    const dx = pt.x - centroid.x;
    const dy = pt.y - centroid.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: pt.x + (dx / len) * dist, y: pt.y + (dy / len) * dist };
  };

  const piL = labelOut(Pi, 18);
  const bL = labelOut(B, 13);
  const cL = { x: C.x - 12, y: C.y + 8 };
  const dL = { x: D.x - 13, y: D.y - 6 };
  const eL = labelOut(E, 15);
  const ncbL = labelOut(NCB, 18);

  const gridStep = 28;
  const vLines: number[] = [];
  for (let x = Pi.x % gridStep; x <= width; x += gridStep) vLines.push(x);
  const hLines: number[] = [];
  for (let y = Pi.y % gridStep; y <= height; y += gridStep) hLines.push(y);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full h-auto block select-none bg-white ${className}`}
      role="img"
      aria-label={`План ускорений при угле φ₂ = ${solution.phi2Deg.toFixed(0)}°`}
      data-testid="fig4-svg"
    >
      <defs>
        <marker id="acc-poly-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B91C1C" />
        </marker>
        <marker id="acc-poly-cor" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B45309" />
        </marker>
      </defs>

      {/* Subtle grid */}
      <g aria-hidden="true">
        {vLines.map((x, i) => (
          <line key={`ax-${i}`} x1={x} y1={0} x2={x} y2={height} stroke="#EDF1F6" strokeWidth="1" />
        ))}
        {hLines.map((y, i) => (
          <line key={`ay-${i}`} x1={0} y1={y} x2={width} y2={y} stroke="#EDF1F6" strokeWidth="1" />
        ))}
      </g>

      {/* Construction chains (normal + tangential/sliding components) */}
      <g stroke="#64748B" strokeWidth="1.25" strokeDasharray="3.5 2.5" fill="none">
        {/* B -> nCB -> C */}
        <line x1={B.x} y1={B.y} x2={NCB.x} y2={NCB.y} />
        <line x1={NCB.x} y1={NCB.y} x2={C.x} y2={C.y} />
        {/* pi -> nCG -> C */}
        <line x1={Pi.x} y1={Pi.y} x2={NCG.x} y2={NCG.y} />
        <line x1={NCG.x} y1={NCG.y} x2={C.x} y2={C.y} />
        {/* kED -> E (sliding acceleration) */}
        <line x1={KED.x} y1={KED.y} x2={E.x} y2={E.y} />
        {/* pi -> nEF -> E */}
        <line x1={Pi.x} y1={Pi.y} x2={NEF.x} y2={NEF.y} />
        <line x1={NEF.x} y1={NEF.y} x2={E.x} y2={E.y} />
      </g>

      {/* Coupler segment bc (for s3) */}
      <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#334155" strokeWidth="1.5" />

      {/* Coriolis vector d -> kED */}
      <line
        x1={D.x}
        y1={D.y}
        x2={KED.x}
        y2={KED.y}
        stroke="#B45309"
        strokeWidth="2.1"
        markerEnd="url(#acc-poly-cor)"
      />

      {/* Primary acceleration vectors from pole π */}
      <line x1={Pi.x} y1={Pi.y} x2={B.x} y2={B.y} stroke="#B91C1C" strokeWidth="2.2" markerEnd="url(#acc-poly-arrow)" />
      <line x1={Pi.x} y1={Pi.y} x2={C.x} y2={C.y} stroke="#B91C1C" strokeWidth="2.0" markerEnd="url(#acc-poly-arrow)" />
      <line x1={Pi.x} y1={Pi.y} x2={E.x} y2={E.y} stroke="#B91C1C" strokeWidth="2.0" markerEnd="url(#acc-poly-arrow)" />

      {/* Rays to centers of mass */}
      {showCenters && (
        <g stroke="#94A3B8" strokeWidth="0.95" strokeDasharray="2.5 2.5">
          <line x1={Pi.x} y1={Pi.y} x2={S3.x} y2={S3.y} />
        </g>
      )}

      {/* Centers of mass markers */}
      {showCenters && (
        <g className="font-mono text-[9.5px] font-semibold fill-[#334155]">
          {[
            { pt: S2, label: 's₂', dx: -13, dy: 2 },
            { pt: S3, label: 's₃', dx: 1, dy: 13 },
            { pt: S4, label: 's₄', dx: -14, dy: -2 },
            { pt: S6, label: 's₆', dx: 13, dy: 2 },
          ].map(({ pt, label, dx, dy }) => (
            <g key={label}>
              <circle cx={pt.x} cy={pt.y} r={2.8} fill="#334155" stroke="#FFFFFF" strokeWidth="1" />
              <text
                x={pt.x + dx}
                y={pt.y + dy}
                textAnchor="middle"
                style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
              >
                {label}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Key vertices */}
      {[
        { pt: Pi, r: 4.2, fill: '#0F172A' },
        { pt: B, r: 3.3, fill: '#B91C1C' },
        { pt: NCB, r: 2.5, fill: '#64748B' },
        { pt: C, r: 3.3, fill: '#B91C1C' },
        { pt: D, r: 3.0, fill: '#B45309' },
        { pt: KED, r: 2.5, fill: '#B45309' },
        { pt: E, r: 3.3, fill: '#B91C1C' },
      ].map((v, idx) => (
        <circle key={idx} cx={v.pt.x} cy={v.pt.y} r={v.r} fill={v.fill} stroke="#FFFFFF" strokeWidth="1.2" />
      ))}

      {/* Labels */}
      <g className="font-mono text-[10.5px] font-semibold fill-[#0F172A]">
        <text x={piL.x} y={piL.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          π,a,f,g
        </text>
        <text x={bL.x} y={bL.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          b
        </text>
        <text x={ncbL.x} y={ncbL.y} textAnchor="middle" dominantBaseline="middle" className="text-[9px] fill-[#475569]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          nCB
        </text>
        <text x={cL.x} y={cL.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          c
        </text>
        <text x={dL.x} y={dL.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          d
        </text>
        <text x={eL.x} y={eL.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          e,s₅
        </text>
        <text
          x={(D.x + KED.x) / 2 + 16}
          y={(D.y + KED.y) / 2 - 7}
          textAnchor="middle"
          className="text-[9px] fill-[#B45309]"
          style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
        >
          kED
        </text>
      </g>

      <text x={12} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
        μa = {params.muA} (м/с²)/мм · πb = {solution.draftingMm.pi_b.toFixed(1)} мм · gc = {solution.draftingMm.g_c.toFixed(1)} мм
      </text>
    </svg>
  );
}
