import React from 'react';
import { KinematicSolution, MechanismParams, Vec2 } from '../kinematics/solver';

interface VelocityPlanSvgProps {
  solution: KinematicSolution;
  params: MechanismParams;
  showCenters?: boolean;
  className?: string;
}

export function VelocityPlanSvg({
  solution,
  params,
  showCenters = true,
  className = '',
}: VelocityPlanSvgProps) {
  const width = 460;
  const height = 340;

  const pole: Vec2 = { x: 0, y: 0 };
  const pts = {
    p: pole,
    b: solution.vel.B,
    c: solution.vel.C,
    d: solution.vel.D,
    e: solution.vel.E,
    s2: solution.vel.S2,
    s3: solution.vel.S3,
    s4: solution.vel.S4,
    s6: solution.vel.S6,
  };

  const all = Object.values(pts);
  const minX = Math.min(...all.map((p) => p.x));
  const maxX = Math.max(...all.map((p) => p.x));
  const minY = Math.min(...all.map((p) => p.y));
  const maxY = Math.max(...all.map((p) => p.y));

  const spanX = Math.max(maxX - minX, 0.2);
  const spanY = Math.max(maxY - minY, 0.2);
  const pad = 54;
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const ox = pad + (width - pad * 2 - (maxX - minX) * scale) / 2;
  const oy = pad + (height - pad * 2 - (maxY - minY) * scale) / 2;

  const toSvg = (v: Vec2): Vec2 => ({
    x: ox + (v.x - minX) * scale,
    y: oy + (maxY - v.y) * scale,
  });

  const P = toSvg(pts.p);
  const B = toSvg(pts.b);
  const C = toSvg(pts.c);
  const D = toSvg(pts.d);
  const E = toSvg(pts.e);
  const S2 = toSvg(pts.s2);
  const S3 = toSvg(pts.s3);
  const S4 = toSvg(pts.s4);
  const S6 = toSvg(pts.s6);

  const labelAway = (pt: Vec2, dist = 13): Vec2 => {
    const cx = (P.x + B.x + C.x + E.x) / 4;
    const cy = (P.y + B.y + C.y + E.y) / 4;
    const dx = pt.x - cx;
    const dy = pt.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: pt.x + (dx / len) * dist, y: pt.y + (dy / len) * dist };
  };

  const pLbl = labelAway(P, 16);
  const bLbl = labelAway(B, 14);
  const cLbl = { x: C.x + 11, y: C.y - 6 };
  const dLbl = { x: D.x + 10, y: D.y + 12 };
  const eLbl = labelAway(E, 15);

  const gridStep = 28;
  const vLines: number[] = [];
  for (let x = P.x % gridStep; x <= width; x += gridStep) vLines.push(x);
  const hLines: number[] = [];
  for (let y = P.y % gridStep; y <= height; y += gridStep) hLines.push(y);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full h-auto block select-none bg-white ${className}`}
      role="img"
      aria-label={`План скоростей при угле φ₂ = ${solution.phi2Deg.toFixed(0)}°`}
      data-testid="fig3-svg"
    >
      <defs>
        <marker id="vel-poly-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#047857" />
        </marker>
        <marker id="vel-poly-arrow-rel" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#1D4ED8" />
        </marker>
      </defs>

      {/* Subtle grid */}
      <g aria-hidden="true">
        {vLines.map((x, i) => (
          <line key={`vx-${i}`} x1={x} y1={0} x2={x} y2={height} stroke="#EDF1F6" strokeWidth="1" />
        ))}
        {hLines.map((y, i) => (
          <line key={`hy-${i}`} x1={0} y1={y} x2={width} y2={y} stroke="#EDF1F6" strokeWidth="1" />
        ))}
      </g>

      {/* Absolute velocity vectors from pole p */}
      <line x1={P.x} y1={P.y} x2={B.x} y2={B.y} stroke="#047857" strokeWidth="2.3" markerEnd="url(#vel-poly-arrow)" />
      <line x1={P.x} y1={P.y} x2={C.x} y2={C.y} stroke="#047857" strokeWidth="2" markerEnd="url(#vel-poly-arrow)" />
      <line x1={P.x} y1={P.y} x2={E.x} y2={E.y} stroke="#047857" strokeWidth="2" markerEnd="url(#vel-poly-arrow)" />

      {/* Relative velocity vectors */}
      <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#1D4ED8" strokeWidth="1.8" markerEnd="url(#vel-poly-arrow-rel)" />
      <line x1={D.x} y1={D.y} x2={E.x} y2={E.y} stroke="#1D4ED8" strokeWidth="1.7" strokeDasharray="4 2.5" markerEnd="url(#vel-poly-arrow-rel)" />

      {/* Ray to center of mass s3 */}
      {showCenters && (
        <line x1={P.x} y1={P.y} x2={S3.x} y2={S3.y} stroke="#64748B" strokeWidth="1.1" strokeDasharray="3 3" />
      )}

      {/* Midpoint labels along key segments */}
      <text
        x={(P.x + B.x) / 2}
        y={(P.y + B.y) / 2 - 9}
        textAnchor="middle"
        className="font-mono text-[9.5px] font-semibold fill-[#047857]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        vB ({solution.draftingMm.pb.toFixed(1)})
      </text>
      <text
        x={(B.x + C.x) / 2}
        y={(B.y + C.y) / 2 - 9}
        textAnchor="middle"
        className="font-mono text-[9.5px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        vCB ({solution.draftingMm.cb.toFixed(1)})
      </text>
      <text
        x={(D.x + E.x) / 2}
        y={(D.y + E.y) / 2 - 9}
        textAnchor="middle"
        className="font-mono text-[9px] font-semibold fill-[#1D4ED8]"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
      >
        vED
      </text>

      {/* Centers of mass markers */}
      {showCenters && (
        <g className="font-mono text-[9.5px] font-semibold fill-[#334155]">
          {[
            { pt: S2, label: 's₂', ox: 0, oy: 12 },
            { pt: S3, label: 's₃', ox: 0, oy: 13 },
            { pt: S4, label: 's₄', ox: 12, oy: 3 },
            { pt: S6, label: 's₆', ox: 13, oy: 3 },
          ].map(({ pt, label, ox: dx, oy: dy }) => (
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

      {/* Vertices */}
      {[
        { pt: P, r: 4.2, fill: '#0F172A' },
        { pt: B, r: 3.4, fill: '#047857' },
        { pt: C, r: 3.4, fill: '#047857' },
        { pt: D, r: 3.0, fill: '#1D4ED8' },
        { pt: E, r: 3.4, fill: '#047857' },
      ].map((v, idx) => (
        <circle key={idx} cx={v.pt.x} cy={v.pt.y} r={v.r} fill={v.fill} stroke="#FFFFFF" strokeWidth="1.2" />
      ))}

      {/* Vertex labels */}
      <g className="font-mono text-[10.5px] font-semibold fill-[#0F172A]">
        <text x={pLbl.x} y={pLbl.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          p,a,f,g
        </text>
        <text x={bLbl.x} y={bLbl.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          b
        </text>
        <text x={cLbl.x} y={cLbl.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          c
        </text>
        <text x={dLbl.x} y={dLbl.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          d
        </text>
        <text x={eLbl.x} y={eLbl.y} textAnchor="middle" dominantBaseline="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3.5 }}>
          e,s₅
        </text>
      </g>

      <text x={12} y={height - 10} className="font-mono text-[9.5px] fill-[#64748B]">
        μv = {params.muV} (м/с)/мм · размеры в скобках — мм
      </text>
    </svg>
  );
}
