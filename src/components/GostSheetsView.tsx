import React from 'react';
import {
  KinematicSolution,
  MechanismParams,
  dirLabel,
  vecLen,
} from '../kinematics/solver';
import { GostFrame } from './GostFrame';
import { PositionPlanSvg } from './PositionPlanSvg';
import { VelocityPlanSvg } from './VelocityPlanSvg';
import { AccelerationPlanSvg } from './AccelerationPlanSvg';

interface GostSheetsViewProps {
  solution: KinematicSolution;
  params: MechanismParams;
  onSelectMuA: (muA: number) => void;
  onSelectPhi: (phi: number) => void;
  onOpenGuide?: () => void;
  onOpenBareAcc?: () => void;
}

const fmt = (n: number, digits = 2) =>
  Number.isFinite(n) ? n.toFixed(digits).replace('.', ',') : '—';

export function GostSheetsView({
  solution,
  params,
  onSelectMuA,
  onSelectPhi,
  onOpenGuide,
  onOpenBareAcc,
}: GostSheetsViewProps) {
  const mm = solution.draftingMm;
  const vB = vecLen(solution.vel.B);
  const vS2 = vecLen(solution.vel.S2);
  const vS3 = vecLen(solution.vel.S3);
  const vS4 = vecLen(solution.vel.S4);
  const vS5 = vecLen(solution.vel.S5);
  const vS6 = vecLen(solution.vel.S6);
  const vED = vecLen(solution.vel.ED);

  const aB = vecLen(solution.acc.B);
  const aCBn = vecLen(solution.acc.CB_n);
  const aCGn = vecLen(solution.acc.CG_n);
  const aEDCor = vecLen(solution.acc.ED_cor);
  const aEFn = vecLen(solution.acc.EF_n);
  const aS2 = vecLen(solution.acc.S2);
  const aS3 = vecLen(solution.acc.S3);
  const aS4 = vecLen(solution.acc.S4);
  const aS5 = vecLen(solution.acc.S5);
  const aS6 = vecLen(solution.acc.S6);

  const corAngleDeg = (Math.atan2(solution.acc.ED_cor.y, solution.acc.ED_cor.x) * 180) / Math.PI;
  const vEDAngleDeg = (Math.atan2(solution.vel.ED.y, solution.vel.ED.x) * 180) / Math.PI;

  return (
    <div className="space-y-8">
      {/* Compact toolbar */}
      <div className="no-print max-w-[900px] mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE2EA]">
        <div className="flex flex-wrap items-center gap-3 text-sm text-[#475569]">
          <span className="font-semibold text-[#0F172A]">Готовые листы 1–6 (ГОСТ)</span>
          <span aria-hidden="true">·</span>
          <span>φ₂ = {solution.phi2Deg.toFixed(0)}°</span>
          <span aria-hidden="true">·</span>
          <span>μa = {params.muA} (м/с²)/мм</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg">
            <button
              type="button"
              onClick={() => onSelectMuA(0.05)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                Math.abs(params.muA - 0.05) < 1e-4
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              μa = 0,05
            </button>
            <button
              type="button"
              onClick={() => onSelectMuA(0.1)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                Math.abs(params.muA - 0.1) < 1e-4
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              μa = 0,10 (под А4)
            </button>
          </div>
          {onOpenBareAcc && (
            <button
              type="button"
              onClick={onOpenBareAcc}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#0F172A] text-[#0F172A] hover:bg-[#0F172A]/5 cursor-pointer whitespace-nowrap"
            >
              План a (1:1 без рамки)
            </button>
          )}
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#1D4ED8] text-[#1D4ED8] hover:bg-[#1D4ED8]/5 cursor-pointer whitespace-nowrap"
            >
              Анимация на листе →
            </button>
          )}
          {Math.round(solution.phi2Deg) !== 80 && (
            <button
              type="button"
              onClick={() => onSelectPhi(80)}
              className="px-3 py-1 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] cursor-pointer"
            >
              К φ₂ = 80°
            </button>
          )}
        </div>
      </div>

      {/* SHEET 1 */}
      <GostFrame sheetNumber={1} className="gost-page">
        <h2 className="text-center text-xl font-bold tracking-tight mb-4">
          Кинематический анализ плоско-рычажных механизмов
        </h2>

        <p className="text-[13.5px] leading-relaxed font-mono tabular-nums mb-4">
          <span className="font-sans font-semibold">Дано:</span>{' '}
          <span className="font-semibold text-[#1D4ED8]">φ₂ = {fmt(solution.phi2Deg, 0)}°</span>,{' '}
          l<sub>a</sub> = {fmt(params.la, 3)} м, l<sub>c</sub> = {fmt(params.lc, 3)} м, l<sub>d</sub> = {fmt(params.ld, 3)} м,{' '}
          l<sub>e</sub> = {fmt(params.le, 3)} м, l<sub>AB</sub> = {fmt(params.lAB, 2)} м, l<sub>BC</sub> = {fmt(params.lBC, 3)} м,{' '}
          l<sub>CG</sub> = {fmt(params.lCG, 2)} м, l<sub>EF</sub> = {fmt(params.lEF, 2)} м, ω = {fmt(params.omega2, 0)} с⁻¹ (↺).
        </p>

        <div className="my-4 border border-[#DCE2EA] rounded-md overflow-hidden">
          <PositionPlanSvg
            solution={solution}
            params={params}
            mode="fig1"
            overlays={{
              showVelocities: false,
              showAccelerations: false,
              showCentersOfMass: false,
              showDimensions: true,
              showCrankCircle: false,
              showAngles: true,
            }}
          />
        </div>
        <p className="text-center text-[13px] font-medium mb-6">
          Рисунок 1. Шестизвенный плоско-рычажный кулисный механизм (φ₂ = {fmt(solution.phi2Deg, 0)}°)
        </p>

        <h3 className="text-center text-[15px] font-bold mb-2">
          I. Построение плана положений
        </h3>

        <div className="space-y-2.5 text-[13.5px] leading-relaxed">
          <p>
            <span className="font-semibold">1) Структурный анализ.</span>{' '}
            Начальный механизм: I (1, 2), кинематическая пара A. Вторая группа Ассура: II (3, 4),
            внутренняя кинематическая пара C, внешние — B и G. Третья группа Ассура: III (5, 6),
            внутренняя кинематическая пара E, внешние — D и F.
          </p>
          <p>
            <span className="font-semibold">2) Определяем масштабный коэффициент.</span>{' '}
            <span className="font-mono tabular-nums">μl = l_r / O</span>. Примем{' '}
            <span className="font-mono tabular-nums">l_r = l_AB</span>, отрезок{' '}
            <span className="font-mono tabular-nums">O = {fmt(mm.AB, 0)} мм</span>:
          </p>
          <p className="font-mono text-[13px] pl-4 tabular-nums">
            μl = {fmt(params.lAB, 2)} / {fmt(mm.AB, 0)} = {params.muL} м/мм
          </p>
        </div>
      </GostFrame>

      {/* SHEET 2 */}
      <GostFrame sheetNumber={2} className="gost-page">
        <div className="space-y-5 text-[13.5px] leading-relaxed">
          <section>
            <h3 className="font-semibold mb-2">
              3) Определяем длины отрезков, характеризующих звенья плана положений
            </h3>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[13px] tabular-nums pl-2">
              <div>AB = l<sub>AB</sub> / μl = {fmt(params.lAB, 2)} / {params.muL} = {fmt(mm.AB, 1)} мм</div>
              <div>BC = l<sub>BC</sub> / μl = {fmt(params.lBC, 3)} / {params.muL} = {fmt(mm.BC, 1)} мм</div>
              <div>CG = l<sub>CG</sub> / μl = {fmt(params.lCG, 2)} / {params.muL} = {fmt(mm.CG, 1)} мм</div>
              <div>EF = l<sub>EF</sub> / μl = {fmt(params.lEF, 2)} / {params.muL} = {fmt(mm.EF, 1)} мм</div>
              <div>a = l<sub>a</sub> / μl = {fmt(params.la, 3)} / {params.muL} = {fmt(mm.a, 1)} мм</div>
              <div>c = l<sub>c</sub> / μl = {fmt(params.lc, 3)} / {params.muL} = {fmt(mm.c, 1)} мм</div>
              <div>d = l<sub>d</sub> / μl = {fmt(params.ld, 3)} / {params.muL} = {fmt(mm.d, 1)} мм</div>
              <div>e = l<sub>e</sub> / μl = {fmt(params.le, 3)} / {params.muL} = {fmt(mm.e, 1)} мм</div>
              <div className="sm:col-span-2 text-[#1D4ED8] font-medium pt-1">
                GD (построение при φ₂ = {fmt(solution.phi2Deg, 0)}°) = {fmt(mm.GD, 2)} мм
                {' '}(l_GD = {fmt(solution.lGD, 5)} м, GD / CG = {fmt(solution.sliderRatio, 4)})
              </div>
            </div>
            <p className="mt-2">
              4) Построение плана положений смотреть на рисунке 2 (Лист 5).
            </p>
          </section>

          <hr className="border-[#DCE2EA]" />

          <section>
            <h3 className="text-center text-[15px] font-bold mb-3">
              II. Построение плана скоростей
            </h3>
            <p className="font-semibold mb-1.5">1) Определение масштабного коэффициента</p>
            <div className="font-mono text-[13px] space-y-1 pl-2 tabular-nums">
              <div>v_B = ω_AB · l_AB = {fmt(params.omega2, 0)} · {fmt(params.lAB, 2)} = {fmt(vB, 2)} м/с</div>
              <div>v_B ⊥ AB (по направлению ω_AB — ↺ против часовой)</div>
              <div>μv = v_B / pb = {fmt(vB, 2)} / {fmt(mm.pb, 0)} = {params.muV} (м/с)/мм</div>
            </div>

            <p className="font-semibold mt-4 mb-1.5">
              2) Определяем скорости внутренних кинематических пар через скорости внешних. Для BCG:
            </p>
            <div className="font-mono text-[13px] space-y-1.5 pl-2 tabular-nums">
              <div>{'{ v⃗_C = v⃗_B + v⃗_CB ;  v⃗_C = v⃗_G + v⃗_CG }  ⇔  { pc = pb + cb ;  pc = pg + cg }'}</div>
              <div className="pt-1 text-[#047857]">
                С плана скоростей (Рис. 3): cb = {fmt(mm.cb, 2)} мм; cg = {fmt(mm.cg, 2)} мм
              </div>
              <div>
                v_CB = μv · cb = {params.muV} · {fmt(mm.cb, 2)} = {fmt(vecLen(solution.vel.CB), 4)} м/с
                {'  '}→  ω_CB = v_CB / l_CB = {fmt(Math.abs(solution.omega.CB), 2)} с⁻¹ ({dirLabel(solution.omega.CB)})
              </div>
              <div>
                v_CG = μv · cg = {params.muV} · {fmt(mm.cg, 2)} = {fmt(vecLen(solution.vel.CG), 4)} м/с
                {'  '}→  ω_CG = v_CG / l_CG = {fmt(Math.abs(solution.omega.CG), 2)} с⁻¹ ({dirLabel(solution.omega.CG)})
              </div>
            </div>
          </section>
        </div>
      </GostFrame>

      {/* SHEET 3 */}
      <GostFrame sheetNumber={3} className="gost-page">
        <div className="space-y-5 text-[13.5px] leading-relaxed">
          <section>
            <h3 className="font-semibold mb-2">Для DEF:</h3>
            <div className="font-mono text-[13px] space-y-1.5 pl-2 tabular-nums">
              <div>{'{ v⃗_E = v⃗_F + v⃗_EF ;  v⃗_E = v⃗_D + v⃗_ED }  ⇔  { pe = pf + ef ;  pe = pd + ed }'}</div>
              <div>
                По теореме подобия: cg / CG = gd / GD  ⇒  gd = ({fmt(mm.cg, 2)} · {fmt(mm.GD, 2)}) / {fmt(mm.CG, 1)} ={' '}
                <span className="font-semibold text-[#1D4ED8]">{fmt(mm.gd_v, 2)} мм</span>
              </div>
              <div className="text-[#047857]">
                С плана скоростей (Рис. 3): ef = {fmt(mm.ef, 2)} мм; ed = {fmt(mm.ed, 2)} мм
              </div>
              <div>
                v_EF = μv · ef = {fmt(vecLen(solution.vel.EF), 4)} м/с
                {'  '}→  ω_EF = v_EF / l_EF = {fmt(Math.abs(solution.omega.EF), 2)} с⁻¹ ({dirLabel(solution.omega.EF)})
              </div>
              <div>
                v_ED = μv · ed = {fmt(vED, 4)} м/с ({solution.vEDScalar >= 0 ? 'вдоль кулисы от G к C ↖' : 'вдоль кулисы от C к G ↘'}, {fmt(vEDAngleDeg, 1)}°); ω_ED = ω_CG = {fmt(Math.abs(solution.omega.CG), 2)} с⁻¹
              </div>
            </div>

            <h3 className="font-semibold mt-4 mb-2">3) Определяем скорости центров масс звеньев</h3>
            <div className="font-mono text-[13px] grid sm:grid-cols-2 gap-y-1 gap-x-6 pl-2 tabular-nums">
              <div>v_S2 = ps₂ · μv = {fmt(mm.ps2, 2)} · {params.muV} = {fmt(vS2, 3)} м/с</div>
              <div>v_S3 = ps₃ · μv = {fmt(mm.ps3, 2)} · {params.muV} = {fmt(vS3, 3)} м/с</div>
              <div>v_S4 = ps₄ · μv = {fmt(mm.ps4, 2)} · {params.muV} = {fmt(vS4, 3)} м/с</div>
              <div>v_S5 = ps₅ · μv = {fmt(mm.ps5, 2)} · {params.muV} = {fmt(vS5, 3)} м/с</div>
              <div>v_S6 = ps₆ · μv = {fmt(mm.ps6, 2)} · {params.muV} = {fmt(vS6, 3)} м/с</div>
            </div>
            <p className="text-[12px] text-[#475569] mt-1.5 pl-2">
              Примечание: центр масс ползуна S₅ совпадает с шарниром E, поэтому v_S5 = v_E = v_EF.
            </p>
            <p className="mt-2">План скоростей смотреть на рисунке 3 (Лист 5).</p>
          </section>

          <hr className="border-[#DCE2EA]" />

          <section>
            <h3 className="text-center text-[15px] font-bold mb-3">
              III. План ускорений
            </h3>
            <p className="font-semibold mb-1.5">1) Определение масштабного коэффициента</p>
            <div className="font-mono text-[13px] space-y-1 pl-2 tabular-nums">
              <div>a_B = a_BAⁿ = ω_BA² · l_BA = {fmt(params.omega2 * params.omega2, 0)} · {fmt(params.lAB, 2)} = {fmt(aB, 2)} м/с² (от B к A)</div>
              <div>
                μa = a_BAⁿ / πb = {fmt(aB, 2)} / {fmt(mm.pi_b, 0)} = {params.muA} (м/с²)/мм
              </div>
            </div>
            {mm.g_c > 190 && (
              <p className="mt-2 px-3 py-2 text-[12px] bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40 rounded">
                При μa = 0,05 габарит Рис. 4 составляет 127,3 × 230,8 мм (впритык к внутренней рамке А4 ~185 × 245 мм над штампом).
                Удобнее чертить в μa = 0,10 — габарит станет 63,6 × 115,4 мм (πb = 50 мм, πe = {fmt(vecLen(solution.acc.E) / 0.1, 1)} мм).
              </p>
            )}

            <p className="font-semibold mt-4 mb-1.5">2) Для группы BCG:</p>
            <div className="font-mono text-[13px] space-y-1.5 pl-2 tabular-nums">
              <div>{'{ a⃗_C = a⃗_B + a⃗_CBⁿ + a⃗_CB^τ ;  a⃗_C = a⃗_G + a⃗_CGⁿ + a⃗_CG^τ }'}</div>
              <div>
                a_CBⁿ = ω_CB² · l_CB = {fmt(Math.abs(solution.omega.CB), 2)}² · {fmt(params.lBC, 3)} = {fmt(aCBn, 3)} м/с² (от C к B)
                {' '}→ b n_CB = {fmt(aCBn, 3)} / {params.muA} = <span className="font-semibold">{fmt(mm.b_nCB, 2)} мм</span>
              </div>
              <div>
                a_CGⁿ = ω_CG² · l_CG = {fmt(Math.abs(solution.omega.CG), 2)}² · {fmt(params.lCG, 2)} = {fmt(aCGn, 4)} м/с² (от C к G)
                {' '}→ g n_CG = {fmt(aCGn, 4)} / {params.muA} = <span className="font-semibold">{fmt(mm.g_nCG, 2)} мм</span>
              </div>
              <div className="text-[#B91C1C]">
                ε_CB = {fmt(solution.epsilon.CB, 2)} с⁻² ({dirLabel(solution.epsilon.CB)});{' '}
                ε_CG = {fmt(solution.epsilon.CG, 2)} с⁻² ({dirLabel(solution.epsilon.CG)})
              </div>
            </div>
          </section>
        </div>
      </GostFrame>

      {/* SHEET 4 */}
      <GostFrame sheetNumber={4} className="gost-page">
        <div className="space-y-5 text-[13.5px] leading-relaxed">
          <section>
            <h3 className="font-semibold mb-2">Для DEF:</h3>
            <div className="font-mono text-[13px] space-y-2 pl-2 tabular-nums">
              <div>{'{ a⃗_E = a⃗_D + a⃗_ED^ск + a⃗_ED^кор ;  a⃗_E = a⃗_F + a⃗_EFⁿ + a⃗_EF^τ }'}</div>
              <div>
                С плана ускорений (Рис. 4): gc = <span className="font-semibold">{fmt(mm.g_c, 2)} мм</span>
              </div>
              <div>
                По теореме подобия: gd / gc = GD / GC  ⇒  gd = ({fmt(mm.g_c, 2)} · {fmt(mm.GD, 2)}) / {fmt(mm.CG, 1)} ={' '}
                <span className="font-semibold text-[#1D4ED8]">{fmt(mm.g_d, 2)} мм</span>
              </div>
              <div className="pt-1">
                a_ED^кор = 2 · |ω_CG| · |v_ED| = 2 · {fmt(Math.abs(solution.omega.CG), 3)} · {fmt(vED, 4)} ={' '}
                <span className="font-semibold text-[#B45309]">{fmt(aEDCor, 4)} м/с²</span>
              </div>
              <div>
                d k_ED = a_ED^кор / μa = {fmt(aEDCor, 4)} / {params.muA} ={' '}
                <span className="font-semibold text-[#B45309]">{fmt(mm.d_kED, 2)} мм</span>
                {' '}(⊥ CG, поворот v_ED на 90° {solution.omega.CG >= 0 ? '↺ против часовой' : '↻ по часовой'} → угол {fmt(corAngleDeg, 1)}°)
              </div>
              <div>
                a_ED^ск ∥ CG = {fmt(Math.abs(solution.aEDSlScalar), 3)} м/с² ({solution.aEDSlScalar >= 0 ? 'к C ↖' : 'к G ↘'})
              </div>
              <div className="pt-1">
                a_EFⁿ = ω_EF² · l_EF = {fmt(Math.abs(solution.omega.EF), 2)}² · {fmt(params.lEF, 2)} ={' '}
                <span className="font-semibold">{fmt(aEFn, 4)} м/с²</span> (от E к F)
              </div>
              <div>
                f n_EF = a_EFⁿ / μa = {fmt(aEFn, 4)} / {params.muA} ={' '}
                <span className="font-semibold">{fmt(mm.f_nEF, 2)} мм</span>
              </div>
              <div className="text-[#B91C1C]">
                ε_EF = {fmt(solution.epsilon.EF, 2)} с⁻² ({dirLabel(solution.epsilon.EF)})
              </div>
            </div>
          </section>

          <hr className="border-[#DCE2EA]" />

          <section>
            <h3 className="font-semibold mb-2">3) Определяем ускорения центров масс звеньев</h3>
            <div className="font-mono text-[13px] grid sm:grid-cols-2 gap-y-1.5 gap-x-6 pl-2 tabular-nums">
              <div>a_S2 = πs₂ · μa = {fmt(mm.pi_s2, 2)} · {params.muA} = {fmt(aS2, 2)} м/с²</div>
              <div>a_S3 = πs₃ · μa = {fmt(mm.pi_s3, 2)} · {params.muA} = {fmt(aS3, 2)} м/с²</div>
              <div>a_S4 = πs₄ · μa = {fmt(mm.pi_s4, 2)} · {params.muA} = {fmt(aS4, 2)} м/с²</div>
              <div>a_S5 = πs₅ · μa = {fmt(mm.pi_s5, 2)} · {params.muA} = {fmt(aS5, 2)} м/с²</div>
              <div>a_S6 = πs₆ · μa = {fmt(mm.pi_s6, 2)} · {params.muA} = {fmt(aS6, 2)} м/с²</div>
            </div>
            <p className="mt-4">План ускорений смотреть на рисунке 4 (Лист 6).</p>
          </section>
        </div>
      </GostFrame>

      {/* SHEET 5 — FIG 2 & FIG 3 */}
      <GostFrame sheetNumber={5} className="gost-page">
        <div className="space-y-4">
          <div className="border border-[#DCE2EA] rounded-md overflow-hidden">
            <PositionPlanSvg
              solution={solution}
              params={params}
              mode="fig2"
              overlays={{
                showVelocities: true,
                showAccelerations: true,
                showCentersOfMass: true,
                showDimensions: false,
                showCrankCircle: true,
                showAngles: true,
              }}
            />
          </div>
          <p className="text-center text-[13px] font-medium">
            Рисунок 2. План положений; направления линейных и угловых скоростей, нормальных и кориолисова ускорений; положения центров масс звеньев (φ₂ = {fmt(solution.phi2Deg, 0)}°)
          </p>

          <div className="border border-[#DCE2EA] rounded-md overflow-hidden mt-6 max-w-[520px] mx-auto">
            <VelocityPlanSvg solution={solution} params={params} showCenters />
          </div>
          <p className="text-center text-[13px] font-medium">
            Рисунок 3. План скоростей (μv = {params.muV} (м/с)/мм)
          </p>
        </div>
      </GostFrame>

      {/* SHEET 6 — FIG 4 */}
      <GostFrame sheetNumber={6} className="gost-page">
        <div className="space-y-4 flex flex-col items-center justify-center">
          <div className="border border-[#DCE2EA] rounded-md overflow-hidden w-full max-w-[560px]">
            <AccelerationPlanSvg solution={solution} params={params} showCenters />
          </div>
          <p className="text-center text-[13px] font-medium">
            Рисунок 4. План ускорений (μa = {params.muA} (м/с²)/мм, φ₂ = {fmt(solution.phi2Deg, 0)}°)
          </p>
          <p className="text-center text-[12px] text-[#475569] font-mono tabular-nums">
            πb = {fmt(mm.pi_b, 1)} мм · gc = {fmt(mm.g_c, 1)} мм · gd = {fmt(mm.g_d, 1)} мм · d k_ED = {fmt(mm.d_kED, 2)} мм · f n_EF = {fmt(mm.f_nEF, 2)} мм · πe = {fmt(mm.pi_s5, 1)} мм
          </p>
        </div>
      </GostFrame>
    </div>
  );
}
