/**
 * Real-millimeter SVG drafting instruments rendered directly on the A4 paper sheet
 * (1 SVG unit = 1 mm). Designed for crisp visibility without obscuring pencil lines.
 */

import React from 'react';
import { Vec2 } from '../kinematics/solver';

interface SetSquareProps {
  /** Point on paper where the triangle's active drawing edge origin rests */
  origin: Vec2;
  /** Orientation angle of the active drawing edge in SVG degrees (+Y down) */
  angleDeg: number;
  /** Visual opacity 0..1 */
  opacity?: number;
  /** Length of the base drawing edge in mm */
  size?: number;
  /** Small crisp label drawn on the tool body */
  label?: string;
  /** Highlight color for active edge */
  accent?: string;
  /** Flip triangle body to opposite side of the edge */
  flip?: boolean;
}

export function SetSquareTool({
  origin,
  angleDeg,
  opacity = 0.9,
  size = 42,
  label,
  accent = '#1D4ED8',
  flip = false,
}: SetSquareProps) {
  if (opacity <= 0.01) return null;
  const h = size * 0.62;
  const sign = flip ? -1 : 1;
  // Base runs along x in [-size*0.35, size*0.65], y = 0
  const x0 = -size * 0.35;
  const x1 = size * 0.65;
  const xm = size * 0.02;
  const ticks: number[] = [];
  for (let x = Math.ceil(x0 / 5) * 5; x <= x1; x += 5) ticks.push(x);

  return (
    <g
      transform={`translate(${origin.x.toFixed(2)}, ${origin.y.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`}
      opacity={opacity}
      pointerEvents="none"
    >
      {/* Subtle paper shadow under acrylic triangle */}
      <path
        d={`M ${x0} ${sign * 0.8} L ${x1} ${sign * 0.8} L ${xm} ${sign * (h + 0.8)} Z`}
        fill="#0F172A"
        opacity={0.07}
      />
      {/* Translucent frosted acrylic body */}
      <path
        d={`M ${x0} 0 L ${x1} 0 L ${xm} ${sign * h} Z`}
        fill="rgba(219, 234, 254, 0.34)"
        stroke={accent}
        strokeWidth={0.45}
        strokeLinejoin="round"
      />
      {/* Inner cutout hole */}
      <path
        d={`M ${x0 + 8} ${sign * 4.5} L ${x1 - 12} ${sign * 4.5} L ${xm + 1} ${sign * (h - 9.5)} Z`}
        fill="rgba(255,255,255,0.45)"
        stroke={accent}
        strokeWidth={0.22}
        opacity={0.65}
      />
      {/* Active drawing edge highlight */}
      <line x1={x0} y1={0} x2={x1} y2={0} stroke={accent} strokeWidth={0.8} />
      {/* Millimeter graduation ticks along drawing edge */}
      {ticks.map((tx) => (
        <line
          key={tx}
          x1={tx}
          y1={0}
          x2={tx}
          y2={sign * (tx % 10 === 0 ? 2.6 : 1.5)}
          stroke={accent}
          strokeWidth={0.22}
          opacity={0.8}
        />
      ))}
      {label && (
        <g transform={`translate(${(x0 + x1) * 0.34}, ${sign * 9.5}) rotate(${Math.abs(angleDeg) > 95 ? 180 : 0})`}>
          <text
            textAnchor="middle"
            dominantBaseline="middle"
            fill={accent}
            fontSize={3.2}
            fontFamily="var(--font-mono)"
            fontWeight={600}
            style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 0.9 }}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

interface RulerProps {
  origin: Vec2;
  angleDeg: number;
  length?: number;
  opacity?: number;
  label?: string;
  accent?: string;
}

export function RulerTool({
  origin,
  angleDeg,
  length = 64,
  opacity = 0.9,
  label,
  accent = '#1D4ED8',
}: RulerProps) {
  if (opacity <= 0.01) return null;
  const ticks: number[] = [];
  for (let x = 0; x <= length; x += 5) ticks.push(x);

  return (
    <g
      transform={`translate(${origin.x.toFixed(2)}, ${origin.y.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`}
      opacity={opacity}
      pointerEvents="none"
    >
      <rect x={-3} y={0.8} width={length + 6} height={9} rx={0.8} fill="#0F172A" opacity={0.07} />
      <rect
        x={-3}
        y={0}
        width={length + 6}
        height={9}
        rx={0.8}
        fill="rgba(254, 249, 195, 0.42)"
        stroke={accent}
        strokeWidth={0.4}
      />
      <line x1={-3} y1={0} x2={length + 3} y2={0} stroke={accent} strokeWidth={0.75} />
      {ticks.map((tx) => (
        <line
          key={tx}
          x1={tx}
          y1={0}
          x2={tx}
          y2={tx % 10 === 0 ? 3.2 : 1.9}
          stroke="#475569"
          strokeWidth={0.22}
        />
      ))}
      {label && (
        <g transform={`translate(${length * 0.5}, 6) rotate(${Math.abs(angleDeg) > 95 ? 180 : 0})`}>
          <text
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#0F172A"
            fontSize={3}
            fontFamily="var(--font-mono)"
            fontWeight={600}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

interface CompassProps {
  center: Vec2;
  /** Current position of the pencil lead tip on the arc */
  tip: Vec2;
  opacity?: number;
  label?: string;
}

export function CompassTool({ center, tip, opacity = 0.92, label }: CompassProps) {
  if (opacity <= 0.01) return null;
  const mx = (center.x + tip.x) / 2;
  const my = (center.y + tip.y) / 2;
  // Pivot head floats slightly "above" the chord midpoint (towards top of screen)
  const dx = tip.x - center.x;
  const dy = tip.y - center.y;
  const d = Math.hypot(dx, dy) || 1;
  // Slight offset so compass legs form a crisp V
  const nx = -dy / d;
  const ny = dx / d;
  const sign = ny <= 0 ? 1 : -1;
  const headX = mx + nx * 16 * sign;
  const headY = my + ny * 16 * sign - 8;

  return (
    <g opacity={opacity} pointerEvents="none">
      {/* Subtle drop shadow */}
      <line x1={center.x} y1={center.y + 0.8} x2={headX} y2={headY + 1.2} stroke="#0F172A" strokeWidth={1.1} opacity={0.1} />
      <line x1={tip.x} y1={tip.y + 0.8} x2={headX} y2={headY + 1.2} stroke="#0F172A" strokeWidth={1.1} opacity={0.1} />
      {/* Steel needle leg */}
      <line x1={center.x} y1={center.y} x2={headX} y2={headY} stroke="#334155" strokeWidth={0.95} strokeLinecap="round" />
      <circle cx={center.x} cy={center.y} r={0.9} fill="#0F172A" />
      {/* Graphite leg */}
      <line x1={tip.x} y1={tip.y} x2={headX} y2={headY} stroke="#1D4ED8" strokeWidth={0.95} strokeLinecap="round" />
      {/* Hinge head */}
      <circle cx={headX} cy={headY} r={1.8} fill="#FFFFFF" stroke="#0F172A" strokeWidth={0.65} />
      <line x1={headX} y1={headY - 1.8} x2={headX} y2={headY - 5.2} stroke="#0F172A" strokeWidth={1.15} strokeLinecap="round" />
      {label && (
        <text
          x={headX}
          y={headY - 7}
          textAnchor="middle"
          fontSize={3}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill="#1D4ED8"
          style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 0.9 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

interface ProtractorProps {
  center: Vec2;
  targetDeg: number; // math angle CCW from +X (e.g. 80)
  progress: number; // 0..1 sweep
  opacity?: number;
  radius?: number;
}

export function ProtractorTool({
  center,
  targetDeg,
  progress,
  opacity = 0.92,
  radius = 22,
}: ProtractorProps) {
  if (opacity <= 0.01) return null;
  const curDeg = targetDeg * Math.max(0, Math.min(1, progress));
  const curRad = (curDeg * Math.PI) / 180;
  const ex = center.x + radius * Math.cos(curRad);
  const ey = center.y - radius * Math.sin(curRad);

  const ticks: number[] = [];
  for (let a = 0; a <= 180; a += 10) ticks.push(a);

  return (
    <g opacity={opacity} pointerEvents="none">
      {/* Semicircle acrylic body */}
      <path
        d={`M ${center.x - radius} ${center.y} A ${radius} ${radius} 0 0 1 ${center.x + radius} ${center.y} Z`}
        fill="rgba(219, 234, 254, 0.36)"
        stroke="#1D4ED8"
        strokeWidth={0.42}
      />
      {/* Highlighted swept sector */}
      {curDeg > 0.5 && (
        <path
          d={`M ${center.x} ${center.y} L ${center.x + radius} ${center.y} A ${radius} ${radius} 0 0 0 ${ex} ${ey} Z`}
          fill="rgba(29, 78, 216, 0.14)"
          stroke="#1D4ED8"
          strokeWidth={0.5}
        />
      )}
      {ticks.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const inner = deg % 30 === 0 ? radius - 2.6 : radius - 1.4;
        return (
          <line
            key={deg}
            x1={center.x + inner * Math.cos(rad)}
            y1={center.y - inner * Math.sin(rad)}
            x2={center.x + radius * Math.cos(rad)}
            y2={center.y - radius * Math.sin(rad)}
            stroke={deg <= curDeg + 0.5 ? '#1D4ED8' : '#64748B'}
            strokeWidth={deg % 30 === 0 ? 0.35 : 0.18}
          />
        );
      })}
      <circle cx={center.x} cy={center.y} r={0.8} fill="#1D4ED8" />
      <text
        x={center.x + (radius + 4) * Math.cos(curRad * 0.5)}
        y={center.y - (radius + 4) * Math.sin(curRad * 0.5)}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={3.1}
        fontFamily="var(--font-mono)"
        fontWeight={700}
        fill="#1D4ED8"
        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 0.9 }}
      >
        {Math.round(curDeg)}°
      </text>
    </g>
  );
}

export function PencilTip({
  at,
  visible = true,
  color = '#0F172A',
}: {
  at: Vec2;
  visible?: boolean;
  color?: string;
}) {
  if (!visible) return null;
  return (
    <g transform={`translate(${at.x.toFixed(2)}, ${at.y.toFixed(2)})`} pointerEvents="none">
      {/* Subtle lead glow ring */}
      <circle cx={0} cy={0} r={1.8} fill={color} opacity={0.18} />
      {/* Tilted pencil shaft */}
      <g transform="rotate(-38)">
        <polygon points="0,0 1.4,-4.2 -1.4,-4.2" fill="#FDE68A" stroke="#78350F" strokeWidth={0.22} />
        <polygon points="0,0 0.5,-1.5 -0.5,-1.5" fill={color} />
        <rect x={-1.4} y={-20} width={2.8} height={15.8} rx={0.4} fill="#F59E0B" stroke="#78350F" strokeWidth={0.22} />
        <rect x={-1.4} y={-22.2} width={2.8} height={2.2} rx={0.3} fill="#CBD5E1" stroke="#475569" strokeWidth={0.2} />
      </g>
    </g>
  );
}

export function TransferGuideRay({
  from,
  to,
  progress,
  color = '#1D4ED8',
  label,
}: {
  from: Vec2;
  to: Vec2;
  progress: number;
  color?: string;
  label?: string;
}) {
  if (progress <= 0.01) return null;
  const cx = from.x + (to.x - from.x) * progress;
  const cy = from.y + (to.y - from.y) * progress;
  const mx = (from.x + cx) / 2;
  const my = (from.y + cy) / 2;

  return (
    <g pointerEvents="none">
      <line
        x1={from.x}
        y1={from.y}
        x2={cx}
        y2={cy}
        stroke={color}
        strokeWidth={0.5}
        strokeDasharray="2.2 1.8"
        opacity={0.72}
      />
      <circle cx={from.x} cy={from.y} r={1.1} fill={color} opacity={0.75} />
      {label && progress > 0.35 && (
        <text
          x={mx}
          y={my - 2}
          textAnchor="middle"
          fontSize={2.8}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill={color}
          style={{ paintOrder: 'stroke', stroke: '#FCFBF7', strokeWidth: 1.0 }}
        >
          {label}
        </text>
      )}
    </g>
  );
}
