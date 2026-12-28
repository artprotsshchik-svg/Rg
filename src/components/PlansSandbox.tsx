import React from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import {
  KinematicResult,
  MechanismParams,
  REFERENCE_PHI2_DEG,
  dirLabel,
  vecLen,
} from '../kinematics/solver';
import { PositionOverlayOptions, PositionPlanSvg } from './PositionPlanSvg';
import { VelocityPlanSvg } from './VelocityPlanSvg';
import { AccelerationPlanSvg } from './AccelerationPlanSvg';

interface PlansSandboxProps {
  result: KinematicResult;
  params: MechanismParams;
  phi2Deg: number;
  isPlaying: boolean;
  overlays: PositionOverlayOptions;
  onChangePhi: (phi: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onChangeMuA: (muA: number) => void;
  onToggleOverlay: (key: keyof PositionOverlayOptions) => void;
  onOpenSheets: () => void;
}

export function PlansSandbox({
  result,
  params,
  phi2Deg,
  isPlaying,
  overlays,
  onChangePhi,
  onTogglePlay,
  onReset,
  onChangeMuA,
  onToggleOverlay,
  onOpenSheets,
}: PlansSandboxProps) {
  const sol = result.ok ? result : null;

  return (
    <div className="space-y-6">
      {/* Compact top intro strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#DCE2EA]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] text-balance">
            Шестизвенный кулисный механизм — φ₂ = {Math.round(phi2Deg)}°
          </h1>
          <p className="text-sm text-[#475569] mt-1 font-mono tabular-nums">
            l<sub>a</sub> = {params.la} м · l<sub>c</sub> = {params.lc} м · l<sub>d</sub> = {params.ld} м · l<sub>e</sub> = {params.le} м · ω₂ = {params.omega2} с⁻¹
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {Math.round(phi2Deg) !== 80 && (
            <button
              type="button"
              onClick={() => onChangePhi(80)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] text-[#334155] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Вернуть φ₂ = 80°
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSheets}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#1D4ED8]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Открыть листы 1–6
          </button>
        </div>
      </div>

      {/* Main Two-Zone Sandbox */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Interactive Diagrams (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {!sol ? (
            <div className="bg-[#FEF2F2] border border-[#DC2626]/30 rounded-lg p-6 text-sm text-[#991B1B]">
              <div className="font-semibold mb-1">Положение механизма не существует</div>
              <p>{result.ok ? '' : result.message}</p>
              <button
                type="button"
                onClick={onReset}
                className="mt-3 px-3 py-1.5 text-xs font-medium rounded bg-[#DC2626] text-white cursor-pointer"
              >
                Вернуть φ₂ = {REFERENCE_PHI2_DEG}°
              </button>
            </div>
          ) : (
            <>
              {/* Position Plan (Fig 2) */}
              <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Рисунок 2. План положений и векторы
                  </span>
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">
                    GD = {sol.draftingMm.GD.toFixed(2)} мм ({(sol.sliderRatio * 100).toFixed(1)}%)
                  </span>
                </div>
                <PositionPlanSvg
                  solution={sol}
                  params={params}
                  overlays={overlays}
                  mode="fig2"
                />
              </section>

              {/* Velocity & Acceleration Polygons side by side */}
              <div className="grid md:grid-cols-2 gap-6">
                <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">
                      Рисунок 3. План скоростей
                    </span>
                    <span className="text-xs font-mono text-[#047857] tabular-nums">
                      μv = {params.muV}
                    </span>
                  </div>
                  <VelocityPlanSvg
                    solution={sol}
                    params={params}
                    showCenters={overlays.showCentersOfMass}
                  />
                </section>

                <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">
                      Рисунок 4. План ускорений
                    </span>
                    <span className="text-xs font-mono text-[#B91C1C] tabular-nums">
                      μa = {params.muA}
                    </span>
                  </div>
                  <AccelerationPlanSvg
                    solution={sol}
                    params={params}
                    showCenters={overlays.showCentersOfMass}
                  />
                </section>
              </div>
            </>
          )}
        </div>

        {/* RIGHT: Control & Readout Deck (4 cols) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Playback & Crank Angle Control */}
          <section className="bg-white border border-[#DCE2EA] rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="phi2-slider" className="text-sm font-semibold text-[#0F172A]">
                Угол кривошипа φ₂
              </label>
              <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                {Math.round(phi2Deg)}°
              </span>
            </div>

            <input
              id="phi2-slider"
              type="range"
              min={0}
              max={360}
              step={1}
              value={Math.round(phi2Deg)}
              onChange={(e) => onChangePhi(Number(e.target.value))}
              className="drafting-slider"
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Пауза' : 'Анимация'}
              </button>
              <button
                type="button"
                onClick={() => onChangePhi((Math.round(phi2Deg) - 5 + 360) % 360)}
                aria-label="Уменьшить угол на 5 градусов"
                className="p-2 rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangePhi((Math.round(phi2Deg) + 5) % 360)}
                aria-label="Увеличить угол на 5 градусов"
                className="p-2 rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="Сбросить угол к 80 градусам"
                className="p-2 rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Acceleration scale switch */}
            <div className="pt-3 border-t border-[#EDF1F6] space-y-2">
              <div className="text-xs font-medium text-[#475569]">
                Масштаб плана ускорений μa
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#E9EEF5] rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeMuA(0.05)}
                  className={`px-2 py-1.5 text-xs font-mono rounded-md cursor-pointer ${
                    Math.abs(params.muA - 0.05) < 1e-4
                      ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  0,05 (как в фото)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMuA(0.1)}
                  className={`px-2 py-1.5 text-xs font-mono rounded-md cursor-pointer ${
                    Math.abs(params.muA - 0.1) < 1e-4
                      ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  0,10 (удобно А4)
                </button>
              </div>
            </div>

            {/* Display layers */}
            <div className="pt-3 border-t border-[#EDF1F6] space-y-2">
              <div className="text-xs font-medium text-[#475569]">Слои на чертеже</div>
              <div className="grid grid-cols-2 gap-y-2 gap-x-2 text-xs text-[#334155]">
                {(
                  [
                    ['showVelocities', 'Скорости (v, ω)'],
                    ['showAccelerations', 'Ускорения (a)'],
                    ['showCentersOfMass', 'Центры масс S'],
                    ['showDimensions', 'Размеры la–le'],
                    ['showCrankCircle', 'Траектория B'],
                    ['showAngles', 'Угол φ₂'],
                  ] as [keyof PositionOverlayOptions, string][]
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={overlays[key]}
                      onChange={() => onToggleOverlay(key)}
                      className="rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Key numeric readouts */}
          {sol && (
            <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
                Сводка при φ₂ = {Math.round(sol.phi2Deg)}°
              </div>
              <div className="divide-y divide-[#EDF1F6] text-xs font-mono tabular-nums">
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#475569]">ωCB (шатун 3)</span>
                  <span className="font-semibold text-[#0F172A]">
                    {Math.abs(sol.omega.CB).toFixed(2)} с⁻¹ · {dirLabel(sol.omega.CB)}
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#475569]">ωCG (кулиса 4)</span>
                  <span className="font-semibold text-[#0F172A]">
                    {Math.abs(sol.omega.CG).toFixed(2)} с⁻¹ · {dirLabel(sol.omega.CG)}
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#475569]">ωEF (звено 6)</span>
                  <span className="font-semibold text-[#0F172A]">
                    {Math.abs(sol.omega.EF).toFixed(2)} с⁻¹ · {dirLabel(sol.omega.EF)}
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#047857]">vED (скольжение)</span>
                  <span className="font-semibold text-[#047857]">
                    {vecLen(sol.vel.ED).toFixed(3)} м/с ({sol.vEDScalar >= 0 ? '↖ к C' : '↘ к G'})
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#B45309]">aEDкор (Кориолиса)</span>
                  <span className="font-semibold text-[#B45309]">
                    {vecLen(sol.acc.ED_cor).toFixed(4)} м/с² ({sol.draftingMm.d_kED.toFixed(2)} мм)
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#B91C1C]">aC / aE</span>
                  <span className="font-semibold text-[#B91C1C]">
                    {vecLen(sol.acc.C).toFixed(2)} / {vecLen(sol.acc.E).toFixed(2)} м/с²
                  </span>
                </div>
                <div className="px-4 py-2 flex justify-between gap-2">
                  <span className="text-[#475569]">εCB / εCG / εEF</span>
                  <span className="font-semibold text-[#0F172A]">
                    {sol.epsilon.CB.toFixed(1)} / {sol.epsilon.CG.toFixed(1)} / {sol.epsilon.EF.toFixed(1)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Centers of mass summary */}
          {sol && (
            <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
                Центры масс звеньев (S₂–S₆)
              </div>
              <table className="w-full text-xs font-mono tabular-nums">
                <thead className="bg-[#F8FAFC] text-[#64748B] font-sans border-b border-[#DCE2EA]">
                  <tr>
                    <th className="text-left px-4 py-1.5 font-medium">Звено</th>
                    <th className="text-right px-2 py-1.5 font-medium">v, м/с</th>
                    <th className="text-right px-4 py-1.5 font-medium">a, м/с²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F6]">
                  {[
                    ['S₂ (AB)', sol.vel.S2, sol.acc.S2],
                    ['S₃ (BC)', sol.vel.S3, sol.acc.S3],
                    ['S₄ (CG)', sol.vel.S4, sol.acc.S4],
                    ['S₅ (D,E)', sol.vel.S5, sol.acc.S5],
                    ['S₆ (EF)', sol.vel.S6, sol.acc.S6],
                  ].map(([name, v, a]) => (
                    <tr key={name as string}>
                      <td className="px-4 py-1.5 text-[#334155] font-sans">{name as string}</td>
                      <td className="px-2 py-1.5 text-right text-[#047857]">
                        {vecLen(v as { x: number; y: number }).toFixed(3)}
                      </td>
                      <td className="px-4 py-1.5 text-right text-[#B91C1C]">
                        {vecLen(a as { x: number; y: number }).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
