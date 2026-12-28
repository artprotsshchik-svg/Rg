import React, { useMemo } from 'react';
import { CyclePoint, MechanismParams, computeCycle } from '../kinematics/solver';

interface CycleChartsViewProps {
  params: MechanismParams;
  phi2Deg: number;
  onSelectPhi: (phi: number) => void;
}

interface SeriesConfig {
  key: keyof CyclePoint;
  label: string;
  color: string;
}

function CycleChart({
  title,
  unit,
  data,
  series,
  phi2Deg,
  onSelectPhi,
}: {
  title: string;
  unit: string;
  data: CyclePoint[];
  series: SeriesConfig[];
  phi2Deg: number;
  onSelectPhi: (phi: number) => void;
}) {
  const width = 560;
  const height = 240;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  let minY = Infinity;
  let maxY = -Infinity;
  for (const row of data) {
    for (const s of series) {
      const val = row[s.key];
      if (val < minY) minY = val;
      if (val > maxY) maxY = val;
    }
  }
  if (!Number.isFinite(minY)) {
    minY = 0;
    maxY = 1;
  }
  const margin = Math.max((maxY - minY) * 0.12, 0.05);
  minY -= margin;
  maxY += margin;

  const toX = (phi: number) => padL + (phi / 360) * innerW;
  const toY = (v: number) => padT + ((maxY - v) / (maxY - minY)) * innerH;

  const ticksY = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));
  const ticksX = [0, 60, 80, 120, 180, 240, 300, 360];

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const phi = Math.max(0, Math.min(360, Math.round(((relX - padL) / innerW) * 360)));
    onSelectPhi(phi);
  };

  return (
    <section className="bg-white border border-[#DCE2EA] rounded-lg p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="text-[15px] font-semibold text-[#0F172A]">{title}</h3>
        <span className="text-xs font-mono text-[#64748B]">{unit}</span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block cursor-crosshair select-none"
        onClick={handleClick}
        role="img"
        aria-label={`${title} в зависимости от угла кривошипа φ₂`}
      >
        {/* Horizontal grid */}
        {ticksY.map((val, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              y1={toY(val)}
              x2={width - padR}
              y2={toY(val)}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={toY(val) + 3.5}
              textAnchor="end"
              className="font-mono text-[9.5px] fill-[#64748B]"
            >
              {val.toFixed(Math.abs(maxY - minY) < 2 ? 2 : 1)}
            </text>
          </g>
        ))}

        {/* Zero line if visible */}
        {minY < 0 && maxY > 0 && (
          <line
            x1={padL}
            y1={toY(0)}
            x2={width - padR}
            y2={toY(0)}
            stroke="#94A3B8"
            strokeWidth="1.2"
          />
        )}

        {/* Vertical ticks */}
        {ticksX.map((phi) => {
          const isRef = phi === 80;
          return (
            <g key={phi}>
              <line
                x1={toX(phi)}
                y1={padT}
                x2={toX(phi)}
                y2={height - padB}
                stroke={isRef ? '#CBD5E1' : '#F1F5F9'}
                strokeWidth="1"
                strokeDasharray={isRef ? '3 3' : undefined}
              />
              {phi !== 80 && (
                <text
                  x={toX(phi)}
                  y={height - padB + 15}
                  textAnchor="middle"
                  className="font-mono text-[9.5px] fill-[#64748B]"
                >
                  {phi}°
                </text>
              )}
            </g>
          );
        })}

        {/* Active φ₂ vertical cursor */}
        <line
          x1={toX(phi2Deg)}
          y1={padT}
          x2={toX(phi2Deg)}
          y2={height - padB}
          stroke="#1D4ED8"
          strokeWidth="1.6"
        />
        <text
          x={toX(phi2Deg)}
          y={padT - 5}
          textAnchor="middle"
          className="font-mono text-[9.5px] font-semibold fill-[#1D4ED8]"
        >
          φ₂={Math.round(phi2Deg)}°
        </text>

        {/* Data curves */}
        {series.map((s) => {
          const d = data
            .map((row, i) => `${i === 0 ? 'M' : 'L'} ${toX(row.phi2Deg).toFixed(1)} ${toY(row[s.key]).toFixed(1)}`)
            .join(' ');
          const activeRow = data.reduce((best, cur) =>
            Math.abs(cur.phi2Deg - phi2Deg) < Math.abs(best.phi2Deg - phi2Deg) ? cur : best,
          );
          return (
            <g key={s.key}>
              <path d={d} fill="none" stroke={s.color} strokeWidth="2" />
              <circle
                cx={toX(activeRow.phi2Deg)}
                cy={toY(activeRow[s.key])}
                r={3.5}
                fill={s.color}
                stroke="#FFFFFF"
                strokeWidth="1.4"
              />
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-[#334155]">
        {series.map((s) => {
          const activeRow = data.reduce((best, cur) =>
            Math.abs(cur.phi2Deg - phi2Deg) < Math.abs(best.phi2Deg - phi2Deg) ? cur : best,
          );
          return (
            <span key={s.key} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span
                className="inline-block w-3 h-[3px] rounded-full"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              <span>{s.label}:</span>
              <span className="font-semibold text-[#0F172A]">
                {activeRow[s.key].toFixed(Math.abs(maxY - minY) < 2 ? 3 : 2)}
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

export function CycleChartsView({ params, phi2Deg, onSelectPhi }: CycleChartsViewProps) {
  const cycle = useMemo(() => computeCycle(params, 2), [params]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#DCE2EA]">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">
            Кинематические диаграммы за полный оборот кривошипа (0°–360°)
          </h2>
          <p className="text-sm text-[#64748B]">
            Нажмите на любой график, чтобы посмотреть другое положение. Пунктиром отмечен расчётный угол φ₂ = 80°.
          </p>
        </div>
        {Math.round(phi2Deg) !== 80 && (
          <button
            type="button"
            onClick={() => onSelectPhi(80)}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#1D4ED8]/5 cursor-pointer whitespace-nowrap"
          >
            Вернуть φ₂ = 80°
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <CycleChart
          title="Линейные скорости шарниров"
          unit="м/с"
          data={cycle}
          phi2Deg={phi2Deg}
          onSelectPhi={onSelectPhi}
          series={[
            { key: 'vB', label: 'vB', color: '#1D4ED8' },
            { key: 'vC', label: 'vC', color: '#047857' },
            { key: 'vE', label: 'vE', color: '#B45309' },
            { key: 'vED', label: 'vED (со знаком)', color: '#64748B' },
          ]}
        />

        <CycleChart
          title="Угловые скорости звеньев"
          unit="с⁻¹ (+ против часовой)"
          data={cycle}
          phi2Deg={phi2Deg}
          onSelectPhi={onSelectPhi}
          series={[
            { key: 'omegaCB', label: 'ωCB', color: '#1D4ED8' },
            { key: 'omegaCG', label: 'ωCG', color: '#047857' },
            { key: 'omegaEF', label: 'ωEF', color: '#B45309' },
          ]}
        />

        <CycleChart
          title="Полные ускорения шарниров и Кориолисово"
          unit="м/с²"
          data={cycle}
          phi2Deg={phi2Deg}
          onSelectPhi={onSelectPhi}
          series={[
            { key: 'aC', label: 'aC', color: '#B91C1C' },
            { key: 'aE', label: 'aE', color: '#1D4ED8' },
            { key: 'aEDCor', label: 'aEDкор', color: '#B45309' },
          ]}
        />

        <CycleChart
          title="Угловые ускорения звеньев"
          unit="с⁻² (+ против часовой)"
          data={cycle}
          phi2Deg={phi2Deg}
          onSelectPhi={onSelectPhi}
          series={[
            { key: 'epsilonCB', label: 'εCB', color: '#B91C1C' },
            { key: 'epsilonCG', label: 'εCG', color: '#047857' },
            { key: 'epsilonEF', label: 'εEF', color: '#1D4ED8' },
          ]}
        />
      </div>
    </div>
  );
}
