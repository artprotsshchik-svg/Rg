import React from 'react';
import { KinematicSolution, MechanismParams, Vec2, vecAdd } from '../kinematics/solver';

export type GuidePart = 'pos' | 'vel' | 'acc';

interface GuideDiagramSvgProps {
  part: GuidePart;
  stepIndex: number; // 0-based within part
  solution: KinematicSolution;
  params: MechanismParams;
}

export function GuideDiagramSvg({
  part,
  stepIndex,
  solution,
  params,
}: GuideDiagramSvgProps) {
  const width = 620;
  const height = 410;

  if (part === 'pos') {
    const minX = -0.072;
    const maxX = Math.max(params.la + params.le + 0.048, 0.218);
    const minY = -0.062;
    const maxY = Math.max(params.lc + params.ld + 0.052, 0.186);
    const padL = 42;
    const padR = 54;
    const padT = 38;
    const padB = 46;
    const scale = Math.min((width - padL - padR) / (maxX - minX), (height - padT - padB) / (maxY - minY));
    const ox = padL + (width - padL - padR - (maxX - minX) * scale) / 2;
    const oy = padT + (height - padT - padB - (maxY - minY) * scale) / 2;
    const toSvg = (p: Vec2): Vec2 => ({
      x: ox + (p.x - minX) * scale,
      y: oy + (maxY - p.y) * scale,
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
    const cgAngleDeg = -((solution.angles.CG * 180) / Math.PI);

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none bg-white"
        role="img"
        aria-label={`Схема шага ${stepIndex + 1} построения плана положений`}
        data-testid="guide-diagram-svg"
      >
        <defs>
          <marker id="g-arr-vel" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 7 4 L 0 7 z" fill="#047857" />
          </marker>
        </defs>

        {/* Faint reference grid */}
        <g stroke="#F1F5F9" strokeWidth="1" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={`x-${i}`} x1={i * 36} y1={0} x2={i * 36} y2={height} />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={`y-${i}`} x1={0} y1={i * 36} x2={width} y2={i * 36} />
          ))}
        </g>

        {/* Faint completed ghost */}
        <g stroke="#E2E8F0" strokeWidth="2" fill="none">
          <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} />
          <line x1={pB.x} y1={pB.y} x2={pC.x} y2={pC.y} />
          <line x1={pG.x} y1={pG.y} x2={pC.x} y2={pC.y} />
          <line x1={pF.x} y1={pF.y} x2={pE.x} y2={pE.y} />
        </g>

        {/* Step 0: Coordinates & fixed joints A, G, F */}
        <g>
          <line
            x1={pA.x}
            y1={pA.y}
            x2={pG.x}
            y2={pA.y}
            stroke={stepIndex === 0 ? '#1D4ED8' : '#CBD5E1'}
            strokeWidth={stepIndex === 0 ? 1.6 : 1}
            strokeDasharray="4 3"
          />
          <line
            x1={pG.x}
            y1={pA.y}
            x2={pG.x}
            y2={pG.y}
            stroke={stepIndex === 0 ? '#1D4ED8' : '#CBD5E1'}
            strokeWidth={stepIndex === 0 ? 1.6 : 1}
            strokeDasharray="4 3"
          />
          <line
            x1={pG.x}
            y1={pG.y}
            x2={pF.x}
            y2={pG.y}
            stroke={stepIndex === 0 ? '#1D4ED8' : '#CBD5E1'}
            strokeWidth={stepIndex === 0 ? 1.6 : 1}
            strokeDasharray="4 3"
          />
          <line
            x1={pF.x}
            y1={pG.y}
            x2={pF.x}
            y2={pF.y}
            stroke={stepIndex === 0 ? '#1D4ED8' : '#CBD5E1'}
            strokeWidth={stepIndex === 0 ? 1.6 : 1}
            strokeDasharray="4 3"
          />
          {stepIndex === 0 && (
            <g className="font-mono text-[10.5px] font-semibold fill-[#1D4ED8]">
              <text x={(pA.x + pG.x) / 2} y={pA.y + 16} textAnchor="middle">
                a = {solution.draftingMm.a.toFixed(1)} мм →
              </text>
              <text x={pG.x + 8} y={(pA.y + pG.y) / 2 + 4}>
                ↑ c = {solution.draftingMm.c.toFixed(1)}
              </text>
              <text
                x={(pG.x + pF.x) / 2 - 4}
                y={pG.y - 10}
                textAnchor="end"
                style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 4 }}
              >
                e = {solution.draftingMm.e.toFixed(1)} →
              </text>
              <text x={pF.x + 8} y={(pG.y + pF.y) / 2 + 4}>
                ↑ d = {solution.draftingMm.d.toFixed(1)}
              </text>
            </g>
          )}
          {[
            { pt: pA, label: 'A', dx: -14, dy: -8 },
            { pt: pG, label: 'G', dx: 15, dy: 12 },
            { pt: pF, label: 'F', dx: 15, dy: -6 },
          ].map((j) => (
            <g key={j.label}>
              <circle cx={j.pt.x} cy={j.pt.y} r={5} fill="#FFFFFF" stroke={stepIndex === 0 ? '#1D4ED8' : '#0F172A'} strokeWidth="2.2" />
              <text x={j.pt.x + j.dx} y={j.pt.y + j.dy} className="font-mono text-[12px] font-bold fill-[#0F172A]">
                {j.label}
              </text>
            </g>
          ))}
        </g>

        {/* Step 1+: Crank AB at angle phi2 */}
        {stepIndex >= 1 && (
          <g>
            {stepIndex === 1 && (
              <>
                <line x1={pA.x} y1={pA.y} x2={pA.x + 70} y2={pA.y} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
                {(() => {
                  const r = 42;
                  const phi = solution.phi2Rad;
                  const ex = pA.x + r * Math.cos(phi);
                  const ey = pA.y - r * Math.sin(phi);
                  return (
                    <>
                      <path
                        d={`M ${pA.x + r} ${pA.y} A ${r} ${r} 0 0 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="1.6"
                      />
                      <text x={pA.x + 48} y={pA.y - 24} className="font-mono text-[11px] font-bold fill-[#1D4ED8]">
                        φ₂ = {Math.round(solution.phi2Deg)}°
                      </text>
                    </>
                  );
                })()}
                <text x={(pA.x + pB.x) / 2 - 36} y={(pA.y + pB.y) / 2} className="font-mono text-[10.5px] font-semibold fill-[#1D4ED8]">
                  {solution.draftingMm.AB.toFixed(0)} мм
                </text>
              </>
            )}
            <line
              x1={pA.x}
              y1={pA.y}
              x2={pB.x}
              y2={pB.y}
              stroke={stepIndex === 1 ? '#1D4ED8' : '#0F172A'}
              strokeWidth={stepIndex === 1 ? 3.5 : 2.6}
            />
            <circle cx={pB.x} cy={pB.y} r={4.5} fill="#FFFFFF" stroke={stepIndex === 1 ? '#1D4ED8' : '#0F172A'} strokeWidth="2" />
            <text x={pB.x - 16} y={pB.y + 4} className="font-mono text-[12px] font-bold fill-[#0F172A]">
              B
            </text>
          </g>
        )}

        {/* Step 2: Compass arcs for C */}
        {stepIndex === 2 && (
          <g>
            <circle
              cx={pB.x}
              cy={pB.y}
              r={params.lBC * scale}
              fill="none"
              stroke="#047857"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <circle
              cx={pG.x}
              cy={pG.y}
              r={params.lCG * scale}
              fill="none"
              stroke="#B45309"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <text x={pB.x + 28} y={pB.y - params.lBC * scale + 20} className="font-mono text-[10.5px] font-semibold fill-[#047857]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
              R₁ = {solution.draftingMm.BC.toFixed(1)} мм (из B)
            </text>
            <text x={pG.x - 62} y={pC.y - 24} className="font-mono text-[10.5px] font-semibold fill-[#B45309]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
              R₂ = {solution.draftingMm.CG.toFixed(1)} мм (из G)
            </text>
            <circle cx={pC.x} cy={pC.y} r={5.5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.6" />
            <text x={pC.x - 18} y={pC.y - 8} className="font-mono text-[13px] font-bold fill-[#1D4ED8]">
              C
            </text>
          </g>
        )}

        {/* Step 3+: Draw BC and CG */}
        {stepIndex >= 3 && (
          <g>
            <line x1={pB.x} y1={pB.y} x2={pC.x} y2={pC.y} stroke={stepIndex === 3 ? '#1D4ED8' : '#0F172A'} strokeWidth={stepIndex === 3 ? 3.2 : 2.6} />
            <line x1={pG.x} y1={pG.y} x2={pC.x} y2={pC.y} stroke={stepIndex === 3 ? '#1D4ED8' : '#0F172A'} strokeWidth={stepIndex === 3 ? 3.2 : 2.6} />
            <circle cx={pC.x} cy={pC.y} r={4.5} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <text x={pC.x - 16} y={pC.y - 8} className="font-mono text-[12px] font-bold fill-[#0F172A]">
              C
            </text>
          </g>
        )}

        {/* Step 4: Compass arc from F to find D, E */}
        {stepIndex === 4 && (
          <g>
            <circle
              cx={pF.x}
              cy={pF.y}
              r={params.lEF * scale}
              fill="none"
              stroke="#B91C1C"
              strokeWidth="1.6"
              strokeDasharray="6 4"
            />
            <text x={pF.x - params.lEF * scale + 28} y={pF.y + 42} className="font-mono text-[10.5px] font-semibold fill-[#B91C1C]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
              R₃ = {solution.draftingMm.EF.toFixed(1)} мм (из F)
            </text>
          </g>
        )}

        {/* Step 4+: Draw EF and slider */}
        {stepIndex >= 4 && (
          <g>
            <line x1={pF.x} y1={pF.y} x2={pE.x} y2={pE.y} stroke={stepIndex === 4 ? '#B91C1C' : '#0F172A'} strokeWidth={stepIndex === 4 ? 3 : 2.6} />
            <g transform={`translate(${pE.x.toFixed(2)}, ${pE.y.toFixed(2)}) rotate(${cgAngleDeg.toFixed(2)})`}>
              <rect x={-16} y={-9} width={32} height={18} rx={2} fill="#FFFFFF" stroke={stepIndex === 4 ? '#B91C1C' : '#0F172A'} strokeWidth="2" />
            </g>
            <circle cx={pE.x} cy={pE.y} r={4.2} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <text x={pE.x + 8} y={pE.y - 18} className="font-mono text-[11px] font-bold fill-[#0F172A]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
              D,E,S₅
            </text>
          </g>
        )}

        {/* Step 5: Centers of mass */}
        {stepIndex >= 5 && (
          <g className="font-mono text-[10.5px] font-bold fill-[#1D4ED8]">
            {[
              { pt: pS2, label: 'S₂', dx: -16, dy: 4 },
              { pt: pS3, label: 'S₃', dx: -16, dy: 4 },
              { pt: pS4, label: 'S₄', dx: 0, dy: 16 },
              { pt: pS6, label: 'S₆', dx: 0, dy: -12 },
            ].map((s) => (
              <g key={s.label}>
                <circle cx={s.pt.x} cy={s.pt.y} r={4} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={s.pt.x + s.dx} y={s.pt.y + s.dy} textAnchor="middle" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
                  {s.label}
                </text>
              </g>
            ))}
            {/* vB arrow reminder */}
            <line
              x1={pB.x}
              y1={pB.y}
              x2={pB.x + (solution.vel.B.x / 0.5) * 44}
              y2={pB.y - (solution.vel.B.y / 0.5) * 44}
              stroke="#047857"
              strokeWidth="2"
              markerEnd="url(#g-arr-vel)"
            />
            <text x={pB.x + (solution.vel.B.x / 0.5) * 56} y={pB.y - (solution.vel.B.y / 0.5) * 50} className="fill-[#047857]">
              vB
            </text>
          </g>
        )}
      </svg>
    );
  }

  if (part === 'vel') {
    const pts = {
      p: { x: 0, y: 0 },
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
    const pad = 64;
    const scale = Math.min((width - pad * 2) / Math.max(maxX - minX, 0.2), (height - pad * 2) / Math.max(maxY - minY, 0.2));
    const ox = pad + (width - pad * 2 - (maxX - minX) * scale) / 2;
    const oy = pad + (height - pad * 2 - (maxY - minY) * scale) / 2;
    const toSvg = (v: Vec2): Vec2 => ({ x: ox + (v.x - minX) * scale, y: oy + (maxY - v.y) * scale });

    const P = toSvg(pts.p);
    const B = toSvg(pts.b);
    const C = toSvg(pts.c);
    const D = toSvg(pts.d);
    const E = toSvg(pts.e);
    const S2 = toSvg(pts.s2);
    const S3 = toSvg(pts.s3);
    const S4 = toSvg(pts.s4);
    const S6 = toSvg(pts.s6);

    const ext = (from: Vec2, through: Vec2, mult = 1.6): [Vec2, Vec2] => {
      const dx = through.x - from.x;
      const dy = through.y - from.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const span = len * mult;
      return [
        { x: from.x - ux * 40, y: from.y - uy * 40 },
        { x: from.x + ux * span, y: from.y + uy * span },
      ];
    };

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none bg-white"
        role="img"
        aria-label={`Схема шага ${stepIndex + 1} построения плана скоростей`}
        data-testid="guide-diagram-svg"
      >
        <defs>
          <marker id="gv-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 7 4 L 0 7 z" fill="#047857" />
          </marker>
          <marker id="gv-arr-blue" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 7 4 L 0 7 z" fill="#1D4ED8" />
          </marker>
        </defs>

        <g stroke="#F1F5F9" strokeWidth="1" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={`x-${i}`} x1={i * 36} y1={0} x2={i * 36} y2={height} />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={`y-${i}`} x1={0} y1={i * 36} x2={width} y2={i * 36} />
          ))}
        </g>

        {/* Faint finished polygon */}
        <g stroke="#E2E8F0" strokeWidth="1.6" fill="none">
          <line x1={P.x} y1={P.y} x2={B.x} y2={B.y} />
          <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} />
          <line x1={P.x} y1={P.y} x2={C.x} y2={C.y} />
          <line x1={P.x} y1={P.y} x2={E.x} y2={E.y} />
          <line x1={D.x} y1={D.y} x2={E.x} y2={E.y} />
        </g>

        {/* Step 0: Pole + pb */}
        <line x1={P.x} y1={P.y} x2={B.x} y2={B.y} stroke="#047857" strokeWidth={stepIndex === 0 ? 3 : 2.2} markerEnd="url(#gv-arr)" />
        <circle cx={P.x} cy={P.y} r={4.5} fill="#0F172A" />
        <text
          x={P.x + 12}
          y={P.y + 20}
          textAnchor="middle"
          className="font-mono text-[11.5px] font-bold fill-[#0F172A]"
          style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 4 }}
        >
          p,a,f,g
        </text>
        <circle cx={B.x} cy={B.y} r={3.8} fill="#047857" />
        <text x={B.x - 16} y={B.y + 4} className="font-mono text-[12px] font-bold fill-[#0F172A]">b</text>
        {stepIndex === 0 && (
          <text x={(P.x + B.x) / 2} y={(P.y + B.y) / 2 - 12} textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#047857]">
            pb = {solution.draftingMm.pb.toFixed(1)} мм (⊥ AB)
          </text>
        )}

        {/* Step 1: Construction lines to find c */}
        {stepIndex === 1 && (() => {
          const [b1, b2] = ext(B, C, 1.18);
          const [p1, p2] = ext(P, C, 1.45);
          return (
            <g>
              <line x1={b1.x} y1={b1.y} x2={b2.x} y2={b2.y} stroke="#1D4ED8" strokeWidth="1.5" strokeDasharray="6 4" />
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#B45309" strokeWidth="1.5" strokeDasharray="6 4" />
              <text x={(B.x + C.x) / 2} y={(B.y + C.y) / 2 - 12} textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#1D4ED8]">
                ⊥ BC (из b)
              </text>
              <text x={(P.x + C.x) / 2 + 24} y={(P.y + C.y) / 2 + 12} className="font-mono text-[10.5px] font-bold fill-[#B45309]">
                ⊥ CG (из p)
              </text>
            </g>
          );
        })()}

        {stepIndex >= 1 && (
          <g>
            <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#1D4ED8" strokeWidth={stepIndex === 1 ? 2.6 : 1.8} markerEnd="url(#gv-arr-blue)" />
            <line x1={P.x} y1={P.y} x2={C.x} y2={C.y} stroke="#047857" strokeWidth={stepIndex === 1 ? 2.6 : 1.9} markerEnd="url(#gv-arr)" />
            <circle cx={C.x} cy={C.y} r={4} fill="#047857" />
            <text x={C.x + 12} y={C.y - 4} className="font-mono text-[12px] font-bold fill-[#0F172A]">c</text>
          </g>
        )}

        {/* Step 2+: Point d on pc */}
        {stepIndex >= 2 && (
          <g>
            <circle cx={D.x} cy={D.y} r={stepIndex === 2 ? 5.5 : 3.5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
            <text x={D.x + 13} y={D.y + 10} className="font-mono text-[11.5px] font-bold fill-[#1D4ED8]">d</text>
            {stepIndex === 2 && (
              <text x={D.x - 10} y={D.y + 32} textAnchor="end" className="font-mono text-[10.5px] font-bold fill-[#1D4ED8]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
                pd = {solution.draftingMm.gd_v.toFixed(2)} мм ({(solution.sliderRatio * 100).toFixed(1)}% от pc)
              </text>
            )}
          </g>
        )}

        {/* Step 3: Lines to find e */}
        {stepIndex === 3 && (() => {
          const [d1, d2] = ext(D, E, 1.8);
          const [p1, p2] = ext(P, E, 1.35);
          return (
            <g>
              <line x1={d1.x} y1={d1.y} x2={d2.x} y2={d2.y} stroke="#1D4ED8" strokeWidth="1.5" strokeDasharray="6 4" />
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#B45309" strokeWidth="1.5" strokeDasharray="6 4" />
              <text x={E.x + 20} y={E.y + 8} className="font-mono text-[10px] font-bold fill-[#1D4ED8]">∥ CG (из d)</text>
              <text x={P.x - 8} y={(P.y + E.y) / 2} textAnchor="end" className="font-mono text-[10px] font-bold fill-[#B45309]">⊥ EF (из p)</text>
            </g>
          );
        })()}

        {stepIndex >= 3 && (
          <g>
            <line x1={D.x} y1={D.y} x2={E.x} y2={E.y} stroke="#1D4ED8" strokeWidth="2" strokeDasharray="4 2.5" markerEnd="url(#gv-arr-blue)" />
            <line x1={P.x} y1={P.y} x2={E.x} y2={E.y} stroke="#047857" strokeWidth="2.4" markerEnd="url(#gv-arr)" />
            <circle cx={E.x} cy={E.y} r={4} fill="#047857" />
            <text x={E.x} y={E.y - 12} textAnchor="middle" className="font-mono text-[11.5px] font-bold fill-[#0F172A]">e,s₅</text>
          </g>
        )}

        {/* Step 4: Centers of mass */}
        {stepIndex >= 4 && (
          <g className="font-mono text-[10.5px] font-bold fill-[#334155]">
            <line x1={P.x} y1={P.y} x2={S3.x} y2={S3.y} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 3" />
            {[
              { pt: S2, label: 's₂', dx: 0, dy: 14 },
              { pt: S3, label: 's₃', dx: 0, dy: 14 },
              { pt: S4, label: 's₄', dx: 14, dy: 4 },
              { pt: S6, label: 's₆', dx: -14, dy: 2 },
            ].map((s) => (
              <g key={s.label}>
                <circle cx={s.pt.x} cy={s.pt.y} r={3.8} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.4" />
                <text x={s.pt.x + s.dx} y={s.pt.y + s.dy} textAnchor="middle" className="fill-[#1D4ED8]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
                  {s.label}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    );
  }

  // PART 'acc'
  const nCB = vecAdd(solution.acc.B, solution.acc.CB_n);
  const nCG = solution.acc.CG_n;
  const kED = vecAdd(solution.acc.D, solution.acc.ED_cor);
  const nEF = solution.acc.EF_n;
  const pts = {
    pi: { x: 0, y: 0 },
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
  const pad = 54;
  const scale = Math.min((width - pad * 2) / Math.max(maxX - minX, 2), (height - pad * 2) / Math.max(maxY - minY, 2));
  const ox = pad + (width - pad * 2 - (maxX - minX) * scale) / 2;
  const oy = pad + (height - pad * 2 - (maxY - minY) * scale) / 2;
  const toSvg = (v: Vec2): Vec2 => ({ x: ox + (v.x - minX) * scale, y: oy + (maxY - v.y) * scale });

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

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none bg-white"
      role="img"
      aria-label={`Схема шага ${stepIndex + 1} построения плана ускорений`}
      data-testid="guide-diagram-svg"
    >
      <defs>
        <marker id="ga-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B91C1C" />
        </marker>
        <marker id="ga-cor" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#B45309" />
        </marker>
      </defs>

      <g stroke="#F1F5F9" strokeWidth="1" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <line key={`x-${i}`} x1={i * 36} y1={0} x2={i * 36} y2={height} />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`y-${i}`} x1={0} y1={i * 36} x2={width} y2={i * 36} />
        ))}
      </g>

      {/* Faint ghost */}
      <g stroke="#E2E8F0" strokeWidth="1.5" fill="none">
        <line x1={Pi.x} y1={Pi.y} x2={B.x} y2={B.y} />
        <line x1={Pi.x} y1={Pi.y} x2={C.x} y2={C.y} />
        <line x1={Pi.x} y1={Pi.y} x2={E.x} y2={E.y} />
        <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} />
      </g>

      {/* Step 0: πb */}
      <line x1={Pi.x} y1={Pi.y} x2={B.x} y2={B.y} stroke="#B91C1C" strokeWidth={stepIndex === 0 ? 3 : 2.1} markerEnd="url(#ga-arr)" />
      <circle cx={Pi.x} cy={Pi.y} r={4.5} fill="#0F172A" />
      <text x={Pi.x} y={Pi.y - 14} textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#0F172A]">π,a,f,g</text>
      <circle cx={B.x} cy={B.y} r={3.8} fill="#B91C1C" />
      <text x={B.x + 12} y={B.y + 4} className="font-mono text-[12px] font-bold fill-[#0F172A]">b</text>
      {stepIndex === 0 && (
        <text x={(Pi.x + B.x) / 2 + 12} y={(Pi.y + B.y) / 2} className="font-mono text-[10.5px] font-bold fill-[#B91C1C]">
          πb = {solution.draftingMm.pi_b.toFixed(1)} мм (от B к A)
        </text>
      )}

      {/* Step 1+: nCB from b */}
      {stepIndex >= 1 && (
        <g>
          <line x1={B.x} y1={B.y} x2={NCB.x} y2={NCB.y} stroke="#1D4ED8" strokeWidth={stepIndex === 1 ? 2.5 : 1.3} strokeDasharray={stepIndex === 1 ? undefined : '4 3'} />
          <circle cx={NCB.x} cy={NCB.y} r={3.2} fill="#1D4ED8" />
          <text x={NCB.x + 4} y={NCB.y + 15} textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#1D4ED8]">nCB</text>
          <line x1={NCB.x} y1={NCB.y} x2={C.x} y2={C.y} stroke={stepIndex === 1 ? '#1D4ED8' : '#64748B'} strokeWidth="1.4" strokeDasharray="4 3" />
          {stepIndex === 1 && (
            <text x={NCB.x + 12} y={(B.y + NCB.y) / 2} className="font-mono text-[10px] font-bold fill-[#1D4ED8]">
              {solution.draftingMm.b_nCB.toFixed(1)} мм
            </text>
          )}
        </g>
      )}

      {/* Step 2+: nCG and point c */}
      {stepIndex >= 2 && (
        <g>
          <line x1={Pi.x} y1={Pi.y} x2={NCG.x} y2={NCG.y} stroke="#B45309" strokeWidth="1.8" />
          <line x1={NCG.x} y1={NCG.y} x2={C.x} y2={C.y} stroke={stepIndex === 2 ? '#B45309' : '#64748B'} strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1={Pi.x} y1={Pi.y} x2={C.x} y2={C.y} stroke="#B91C1C" strokeWidth={stepIndex === 2 ? 2.6 : 1.9} markerEnd="url(#ga-arr)" />
          <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="#334155" strokeWidth="1.4" />
          <circle cx={C.x} cy={C.y} r={4} fill="#B91C1C" />
          <text x={C.x - 14} y={C.y + 8} className="font-mono text-[12px] font-bold fill-[#0F172A]">c</text>
          {stepIndex === 2 && (
            <text x={C.x - 4} y={C.y + 26} className="font-mono text-[10px] font-bold fill-[#B91C1C]">
              gc = {solution.draftingMm.g_c.toFixed(1)} мм
            </text>
          )}
        </g>
      )}

      {/* Step 3+: Point d */}
      {stepIndex >= 3 && (
        <g>
          <circle cx={D.x} cy={D.y} r={stepIndex === 3 ? 5 : 3.2} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.4" />
          <text x={D.x - 16} y={D.y - 4} className="font-mono text-[11px] font-bold fill-[#1D4ED8]">d</text>
          {stepIndex === 3 && (
            <text x={D.x - 14} y={D.y - 20} textAnchor="end" className="font-mono text-[10px] font-bold fill-[#1D4ED8]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
              πd = {solution.draftingMm.g_d.toFixed(1)} мм
            </text>
          )}
        </g>
      )}

      {/* Step 4+: Coriolis kED + sliding line */}
      {stepIndex >= 4 && (
        <g>
          <line x1={D.x} y1={D.y} x2={KED.x} y2={KED.y} stroke="#B45309" strokeWidth="2.8" markerEnd="url(#ga-cor)" />
          <line x1={KED.x} y1={KED.y} x2={E.x} y2={E.y} stroke={stepIndex === 4 ? '#B45309' : '#64748B'} strokeWidth="1.5" strokeDasharray="4 3" />
          <text x={KED.x + 12} y={KED.y - 8} className="font-mono text-[10px] font-bold fill-[#B45309]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
            kED ({solution.draftingMm.d_kED.toFixed(1)} мм)
          </text>
        </g>
      )}

      {/* Step 5: nEF, e, and centers of mass */}
      {stepIndex >= 5 && (
        <g>
          <line x1={Pi.x} y1={Pi.y} x2={NEF.x} y2={NEF.y} stroke="#64748B" strokeWidth="1.5" />
          <line x1={NEF.x} y1={NEF.y} x2={E.x} y2={E.y} stroke="#64748B" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1={Pi.x} y1={Pi.y} x2={E.x} y2={E.y} stroke="#B91C1C" strokeWidth="2.4" markerEnd="url(#ga-arr)" />
          <circle cx={E.x} cy={E.y} r={4} fill="#B91C1C" />
          <text x={E.x} y={E.y + 18} textAnchor="middle" className="font-mono text-[11.5px] font-bold fill-[#0F172A]">e,s₅</text>
          {[
            { pt: S2, label: 's₂', dx: -14, dy: 2 },
            { pt: S3, label: 's₃', dx: 0, dy: 14 },
            { pt: S4, label: 's₄', dx: -14, dy: -2 },
            { pt: S6, label: 's₆', dx: 14, dy: 2 },
          ].map((s) => (
            <g key={s.label}>
              <circle cx={s.pt.x} cy={s.pt.y} r={3.6} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.3" />
              <text x={s.pt.x + s.dx} y={s.pt.y + s.dy} textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#1D4ED8]" style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}>
                {s.label}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
