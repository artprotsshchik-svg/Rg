import React, { useState } from 'react';
import { Grid3X3, Printer } from 'lucide-react';
import { vecCross, vecDot, vecLen, vecSub, Vec2 } from '../kinematics/solver';
import { Variant7Solution } from '../kinematics/variant7Solver';
import { GostFrame } from './GostFrame';
import {
  Variant7AccelerationSvg,
  Variant7SchemeSvg,
  Variant7VelocitySvg,
} from './Variant7GostSvgs';
import { Variant7PaperSheet } from './Variant7PaperSheet';
import { Variant7RulerTable } from './Variant7RulerTable';

interface Variant7GostSheetsViewProps {
  solution: Variant7Solution;
  onOpenGuide?: () => void;
  onOpenCalcs?: () => void;
}

const fmt = (n: number, d = 2) => {
  const clean = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return clean.toFixed(d).replace('.', ',');
};

const fmtVec = (v: Vec2, d = 2) => `(${fmt(v.x, d)}; ${fmt(v.y, d)})`;

const dirLabel = (val: number) => {
  if (Math.abs(val) < 1e-6) return '—';
  return val > 0 ? '↺ против часовой' : '↻ по часовой';
};

export function Variant7GostSheetsView({
  solution: sol,
  onOpenGuide,
  onOpenCalcs,
}: Variant7GostSheetsViewProps) {
  const [layout, setLayout] = useState<'gost6' | 'single'>('gost6');
  const [showGrid, setShowGrid] = useState(true);

  const { params: p, points: pt, vel: v, omega: w, acc: a, epsilon: eps, forces: f, reactions: r, mm } = sol;
  const title = 'Кинематический и силовой анализ четырёхзвенного механизма ABCD';

  const vB = vecLen(v.B);
  const vC = vecLen(v.C);
  const vSCB = vecLen(v.SCB);
  const vSCD = vecLen(v.SCD);

  const aB = vecLen(a.B);
  const aCDn = vecLen(a.CD_n);
  const aCDt = vecLen(a.CD_t);
  const aCBt = vecLen(a.CB_t);
  const aC = vecLen(a.C);
  const aSCB = vecLen(a.SCB);
  const aSCD = vecLen(a.SCD);

  const rAB = vecSub(pt.B, pt.A);
  const rSCB_C = vecSub(pt.SCB, pt.C);
  const rSCD_C = vecSub(pt.SCD, pt.C);
  const mC3 = vecCross(rSCB_C, f.F3) + f.MiCB;
  const mC4 = vecCross(rSCD_C, f.F4) + f.MiCD + f.Mps;

  const pMu = r.Mu * w.AB;
  const pF3 = vecDot(f.F3, v.SCB);
  const pMiCB = f.MiCB * w.CB;
  const pF4 = vecDot(f.F4, v.SCD);
  const pMiCD = f.MiCD * w.CD;
  const pMps = f.Mps * w.CD;

  const mmF = (vec: Vec2) => fmt(vecLen(vec) / p.muF, 1);

  return (
    <div className="space-y-8">
      {/* Compact toolbar matching Kulisa GostSheetsView */}
      <div className="no-print max-w-[900px] mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#DCE2EA]">
        <div className="flex flex-wrap items-center gap-3 text-sm text-[#475569]">
          <span className="font-semibold text-[#0F172A]">Готовые листы 1–6 (ГОСТ)</span>
          <span aria-hidden="true">·</span>
          <span>Вариант № 7</span>
          <span aria-hidden="true">·</span>
          <span>φ = {fmt(p.phiDeg, 0)}°</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg">
            <button
              type="button"
              onClick={() => setLayout('gost6')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layout === 'gost6'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Листы 1–6 (ГОСТ)
            </button>
            <button
              type="button"
              onClick={() => setLayout('single')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layout === 'single'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Всё на 1 листе А4
            </button>
          </div>

          {layout === 'single' && (
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              aria-pressed={showGrid}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                showGrid
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'border-[#DCE2EA] bg-white text-[#475569]'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Сетка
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

          {onOpenCalcs && (
            <button
              type="button"
              onClick={onOpenCalcs}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer whitespace-nowrap"
            >
              Расчёты
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Печать А4
          </button>
        </div>
      </div>

      {layout === 'single' ? (
        <div className="space-y-6 max-w-[900px] mx-auto">
          <div className="print-sheet bg-[#E6EAF0] border border-[#CFD7E3] rounded-xl p-3 sm:p-5">
            <div className="max-w-[600px] mx-auto shadow-[0_10px_28px_rgba(15,23,42,0.14)] rounded-[2px] overflow-hidden print-sheet">
              <Variant7PaperSheet
                solution={sol}
                activeStep="kin-2"
                progress={1}
                showMillimeterGrid={showGrid}
                showInstruments={false}
              />
            </div>
          </div>
          <div className="no-print">
            <Variant7RulerTable solution={sol} />
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* ===== SHEET 1 ===== */}
          <GostFrame sheetNumber={1} totalSheets={6} title={title} className="gost-page">
            <h2 className="text-center text-xl font-bold tracking-tight mb-4">{title}</h2>

            <p className="text-[13.5px] leading-relaxed font-mono tabular-nums mb-4">
              <span className="font-sans font-semibold">Дано:</span>{' '}
              <span className="font-semibold text-[#1D4ED8]">Вариант № 7</span>,{' '}
              <span className="font-semibold text-[#1D4ED8]">φ = {fmt(p.phiDeg, 0)}°</span>,{' '}
              L<sub>AB</sub> = {fmt(p.lAB, 2)} м, L<sub>BC</sub> = {fmt(p.lBC, 2)} м, L<sub>CD</sub> = {fmt(p.lCD, 2)} м,{' '}
              d = {fmt(p.d, 2)} м, h = {fmt(p.h, 2)} м (опора D ниже A), ω<sub>AB</sub> = {fmt(p.omegaAB, 0)} с⁻¹ (↺),{' '}
              m<sub>CB</sub> = {fmt(p.mCB, 0)} кг, m<sub>CD</sub> = {fmt(p.mCD, 0)} кг, M<sub>пс</sub> = {fmt(p.mPsMag, 0)} Н·м (↻).
            </p>

            <div className="my-4 border border-[#DCE2EA] rounded-md overflow-hidden max-w-[560px] mx-auto">
              <Variant7SchemeSvg solution={sol} mode="fig1" />
            </div>
            <p className="text-center text-[13px] font-medium mb-6">
              Рисунок 1. Шарнирный четырёхзвенный механизм ABCD (φ = {fmt(p.phiDeg, 0)}°)
            </p>

            <h3 className="text-center text-[15px] font-bold mb-2">
              I. Построение плана положений
            </h3>

            <div className="space-y-2.5 text-[13.5px] leading-relaxed">
              <p>
                <span className="font-semibold">1) Структурный анализ.</span>{' '}
                Степень подвижности: <span className="font-mono tabular-nums">W = 3n − 2p₅ − p₄ = 3·3 − 2·4 − 0 = 1</span>.
                Начальный механизм: I (1, 2), вращательная пара A (кривошип AB).
                Вторая группа Ассура II класса 1-го вида: II (3, 4) — звенья BC и CD, внутренняя пара C, внешние — B и D.
              </p>
              <p>
                <span className="font-semibold">2) Определяем масштабный коэффициент.</span>{' '}
                <span className="font-mono tabular-nums">μl = L_AB / AB</span>. Примем отрезок{' '}
                <span className="font-mono tabular-nums">AB = {fmt(mm.AB, 0)} мм</span>:
              </p>
              <p className="font-mono text-[13px] pl-4 tabular-nums">
                μl = {fmt(p.lAB, 2)} / {fmt(mm.AB, 0)} = {p.muL} м/мм
              </p>
            </div>
          </GostFrame>

          {/* ===== SHEET 2 ===== */}
          <GostFrame sheetNumber={2} totalSheets={6} title={title} className="gost-page">
            <div className="space-y-5 text-[13.5px] leading-relaxed">
              <section>
                <h3 className="font-semibold mb-2">
                  3) Определяем длины отрезков и координаты шарниров плана положений
                </h3>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[13px] tabular-nums pl-2">
                  <div>AB = L<sub>AB</sub> / μl = {fmt(p.lAB, 2)} / {p.muL} = {fmt(mm.AB, 1)} мм</div>
                  <div>BC = L<sub>BC</sub> / μl = {fmt(p.lBC, 2)} / {p.muL} = {fmt(mm.BC, 1)} мм</div>
                  <div>CD = L<sub>CD</sub> / μl = {fmt(p.lCD, 2)} / {p.muL} = {fmt(mm.CD, 1)} мм</div>
                  <div>d = {fmt(p.d, 2)} / {p.muL} = {fmt(mm.d, 1)} мм (вправо)</div>
                  <div>h = {fmt(p.h, 2)} / {p.muL} = {fmt(mm.h, 1)} мм (вниз)</div>
                  <div>AD = √(d² + h²) = 62,5 мм (320°)</div>
                  <div>A → S<sub>CB</sub> = 62,8 мм (+24; +58 мм)</div>
                  <div>A → S<sub>CD</sub> = 51,3 мм (+48; +18 мм)</div>
                  <div className="sm:col-span-2 text-[#1D4ED8] font-medium pt-1">
                    Координаты от A(0; 0): B(0; +40 мм) · D(+48; −40 мм) · C(+48; +76 мм) — звено CD вертикально!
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
                  <div>v<sub>B</sub> = ω<sub>AB</sub> · L<sub>AB</sub> = {fmt(p.omegaAB, 0)} · {fmt(p.lAB, 2)} = {fmt(vB, 2)} м/с (←, ⊥ AB)</div>
                  <div>μv = v<sub>B</sub> / pb = {fmt(vB, 2)} / {fmt(mm.pb, 0)} = {fmt(p.muV, 2)} (м/с)/мм</div>
                </div>

                <p className="font-semibold mt-4 mb-1.5">
                  2) Определяем скорости внутренней пары C через внешние B и D (группа II):
                </p>
                <div className="font-mono text-[13px] space-y-1.5 pl-2 tabular-nums">
                  <div>{'{ v⃗_C = v⃗_B + v⃗_CB ;  v⃗_C = v⃗_D + v⃗_CD }  ⇔  { pc = pb + bc ;  pc = pd + dc }'}</div>
                  <div>v<sub>D</sub> = 0 ⇒ полюс совпадает с точками p, a, d.</div>
                  <div>Так как CD вертикальное, линия ⊥ CD строго горизонтальна и совпадает с лучом pb:</div>
                  <div className="text-[#047857] font-semibold">
                    С плана скоростей (Рис. 3): pb = pc = {fmt(mm.pc, 1)} мм; bc = 0,0 мм (точки b и c совпадают!)
                  </div>
                  <div>
                    v<sub>CB</sub> = μv · bc = 0,00 м/с → ω<sub>CB</sub> = v<sub>CB</sub> / L<sub>BC</sub> = 0 с⁻¹ (мгновенно поступательное движение)
                  </div>
                  <div>
                    v<sub>C</sub> = μv · pc = {fmt(vC, 2)} м/с (←) → ω<sub>CD</sub> = v<sub>C</sub> / L<sub>CD</sub> = {fmt(vC, 2)} / {fmt(p.lCD, 2)} ={' '}
                    <span className="font-semibold">{fmt(w.CD, 3)} с⁻¹ ({dirLabel(w.CD)})</span>
                  </div>
                </div>

                <h3 className="font-semibold mt-4 mb-2">3) Определяем скорости центров масс звеньев</h3>
                <div className="font-mono text-[13px] grid sm:grid-cols-2 gap-y-1 gap-x-6 pl-2 tabular-nums">
                  <div>v<sub>SCB</sub> = ps<sub>CB</sub> · μv = 50,0 · {fmt(p.muV, 2)} = {fmt(vSCB, 2)} м/с (←)</div>
                  <div>v<sub>SCD</sub> = ps<sub>CD</sub> · μv = 25,0 · {fmt(p.muV, 2)} = {fmt(vSCD, 2)} м/с (←)</div>
                </div>
                <p className="mt-2">План скоростей смотреть на рисунке 3 (Лист 5).</p>
              </section>
            </div>
          </GostFrame>

          {/* ===== SHEET 3 ===== */}
          <GostFrame sheetNumber={3} totalSheets={6} title={title} className="gost-page">
            <div className="space-y-5 text-[13.5px] leading-relaxed">
              <section>
                <h3 className="text-center text-[15px] font-bold mb-3">
                  III. Построение плана ускорений
                </h3>
                <p className="font-semibold mb-1.5">1) Определение масштабного коэффициента</p>
                <div className="font-mono text-[13px] space-y-1 pl-2 tabular-nums">
                  <div>a<sub>B</sub> = a<sub>BA</sub>ⁿ = ω<sub>AB</sub>² · L<sub>AB</sub> = {fmt(p.omegaAB * p.omegaAB, 0)} · {fmt(p.lAB, 2)} = {fmt(aB, 2)} м/с² (от B к A, ↓)</div>
                  <div>μa = a<sub>B</sub> / πb = {fmt(aB, 2)} / {fmt(mm.pi_b, 0)} = {fmt(p.muA, 2)} (м/с²)/мм</div>
                </div>

                <p className="font-semibold mt-4 mb-1.5">2) Для группы Ассура II (BC, CD):</p>
                <div className="font-mono text-[13px] space-y-1.5 pl-2 tabular-nums">
                  <div>{'{ a⃗_C = a⃗_B + a⃗_CBⁿ + a⃗_CB^τ ;  a⃗_C = a⃗_D + a⃗_CDⁿ + a⃗_CD^τ }'}</div>
                  <div>a<sub>CB</sub>ⁿ = ω<sub>CB</sub>² · L<sub>BC</sub> = 0² · {fmt(p.lBC, 2)} = 0,000 м/с² (πn<sub>CB</sub> = 0 мм)</div>
                  <div>
                    a<sub>CD</sub>ⁿ = ω<sub>CD</sub>² · L<sub>CD</sub> = {fmt(w.CD, 3)}² · {fmt(p.lCD, 2)} = {fmt(aCDn, 3)} м/с² (от C к D, ↓)
                    {' '}→ πn<sub>CD</sub> = <span className="font-semibold">{fmt(mm.pi_nCD, 1)} мм</span>
                  </div>
                  <div className="text-[#B45309]">
                    a<sub>CD</sub>^τ = {fmt(aCDt, 3)} м/с² (←, ⊥ CD) → n<sub>CD</sub>c = <span className="font-semibold">{fmt(mm.nCD_c, 1)} мм</span>
                  </div>
                  <div className="text-[#1D4ED8]">
                    a<sub>CB</sub>^τ = {fmt(aCBt, 3)} м/с² (↖ 127°, ⊥ BC) → bc = <span className="font-semibold">{fmt(mm.b_c, 1)} мм</span>
                  </div>
                  <div>
                    a<sub>C</sub> = πc · μa = {fmt(mm.pi_c, 1)} · {fmt(p.muA, 2)} = <span className="font-semibold">{fmt(aC, 3)} м/с²</span> (↙ 215°)
                  </div>
                  <div className="text-[#B91C1C] font-semibold pt-1">
                    ε<sub>CB</sub> = a<sub>CB</sub>^τ / L<sub>BC</sub> = {fmt(eps.CB, 2)} с⁻² ({dirLabel(eps.CB)}) ·{' '}
                    ε<sub>CD</sub> = a<sub>CD</sub>^τ / L<sub>CD</sub> = {fmt(eps.CD, 2)} с⁻² ({dirLabel(eps.CD)})
                  </div>
                </div>
              </section>

              <hr className="border-[#DCE2EA]" />

              <section>
                <h3 className="font-semibold mb-2">3) Ускорения центров масс звеньев и отрезки для линейки</h3>
                <div className="font-mono text-[13px] grid sm:grid-cols-2 gap-y-1.5 gap-x-6 pl-2 tabular-nums">
                  <div>a<sub>SCB</sub> = πs<sub>CB</sub> · μa = {fmt(mm.pi_sCB, 1)} · {fmt(p.muA, 2)} = {fmt(aSCB, 3)} м/с²</div>
                  <div>a<sub>SCD</sub> = πs<sub>CD</sub> · μa = {fmt(mm.pi_sCD, 1)} · {fmt(p.muA, 2)} = {fmt(aSCD, 3)} м/с²</div>
                  <div>Δx; Δy точки c от π: (−24,6; −17,2) мм</div>
                  <div>Δx; Δy точки s<sub>CB</sub> от π: (−12,3; −33,6) мм</div>
                  <div>Δx; Δy точки s<sub>CD</sub> от π: (−12,3; −8,6) мм</div>
                  <div>Вектор a<sub>SCB</sub>: {fmtVec(a.SCB, 3)} м/с²</div>
                </div>
                <p className="mt-4">План ускорений смотреть на рисунке 4 (Лист 6).</p>
              </section>
            </div>
          </GostFrame>

          {/* ===== SHEET 4 ===== */}
          <GostFrame sheetNumber={4} totalSheets={6} title={title} className="gost-page">
            <div className="space-y-4 text-[13px] leading-relaxed">
              <h3 className="text-center text-[15px] font-bold">
                IV. Кинетостатический (силовой) расчёт (μF = {fmt(p.muF, 0)} Н/мм)
              </h3>

              <section>
                <h4 className="font-semibold mb-1.5">1) Силы тяжести, силы инерции и моменты инерции</h4>
                <div className="grid sm:grid-cols-2 gap-4 font-mono text-[12px] tabular-nums">
                  <div className="border border-[#DCE2EA] rounded p-3 space-y-1">
                    <div className="font-sans font-semibold text-[#0F172A] mb-1">Звено 3 (шатун CB, m = {fmt(p.mCB, 0)} кг)</div>
                    <div>G<sub>CB</sub> = {fmt(vecLen(f.GCB), 2)} Н ↓ ({mmF(f.GCB)} мм)</div>
                    <div>P<sub>и(CB)</sub> = −m·a<sub>SCB</sub> = {fmt(vecLen(f.PiCB), 2)} Н ↗ ({mmF(f.PiCB)} мм)</div>
                    <div>F₃ = G<sub>CB</sub> + P<sub>и(CB)</sub> = {fmtVec(f.F3, 2)} Н ({mmF(f.F3)} мм)</div>
                    <div>J<sub>CB</sub> = mL²/12 = {f.JCB.toFixed(6).replace('.', ',')} кг·м²</div>
                    <div>M<sub>и(CB)</sub> = −J<sub>CB</sub>·ε<sub>CB</sub> = {fmt(f.MiCB, 3)} Н·м ({dirLabel(f.MiCB)})</div>
                  </div>
                  <div className="border border-[#DCE2EA] rounded p-3 space-y-1">
                    <div className="font-sans font-semibold text-[#0F172A] mb-1">Звено 4 (коромысло CD, m = {fmt(p.mCD, 0)} кг)</div>
                    <div>G<sub>CD</sub> = {fmt(vecLen(f.GCD), 2)} Н ↓ ({mmF(f.GCD)} мм)</div>
                    <div>P<sub>и(CD)</sub> = −m·a<sub>SCD</sub> = {fmt(vecLen(f.PiCD), 2)} Н ↗ ({mmF(f.PiCD)} мм)</div>
                    <div>F₄ = G<sub>CD</sub> + P<sub>и(CD)</sub> = {fmtVec(f.F4, 2)} Н ({mmF(f.F4)} мм)</div>
                    <div>J<sub>CD</sub> = mL²/12 = {f.JCD.toFixed(6).replace('.', ',')} кг·м²</div>
                    <div>M<sub>и(CD)</sub> = −J<sub>CD</sub>·ε<sub>CD</sub> = {fmt(f.MiCD, 3)} Н·м ({dirLabel(f.MiCD)})</div>
                    <div>M<sub>пс</sub> = {fmt(f.Mps, 1)} Н·м ({dirLabel(f.Mps)})</div>
                  </div>
                </div>
              </section>

              <section>
                <h4 className="font-semibold mb-1.5">2) Реакции в кинематических парах (группа Ассура II)</h4>
                <p className="font-mono text-[11.5px] text-[#334155] mb-2 tabular-nums">
                  ΣM<sub>C</sub>(3) = 0 (момент F₃ + M<sub>и(CB)</sub> = {fmt(mC3, 3)} Н·м) ·{' '}
                  ΣM<sub>C</sub>(4) = 0 (момент F₄ + M<sub>и(CD)</sub> + M<sub>пс</sub> = {fmt(mC4, 3)} Н·м)
                </p>
                <table className="w-full text-[12px] font-mono tabular-nums border border-[#DCE2EA]">
                  <thead className="bg-[#F8FAFC] text-[#475569] font-sans border-b border-[#DCE2EA]">
                    <tr>
                      <th className="px-3 py-1.5 text-left font-medium">Реакция</th>
                      <th className="px-3 py-1.5 text-right font-medium">F<sub>x</sub>, Н</th>
                      <th className="px-3 py-1.5 text-right font-medium">F<sub>y</sub>, Н</th>
                      <th className="px-3 py-1.5 text-right font-medium">|R|, Н</th>
                      <th className="px-3 py-1.5 text-right font-medium">На листе, мм</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1F6]">
                    {[
                      ['R23 (2 → 3 в B)', r.R23],
                      ['R32 = −R23 (3 → 2 в B)', r.R32],
                      ['R43 (4 → 3 в C)', r.R43],
                      ['R34 = −R43 (3 → 4 в C)', r.R34],
                      ['R14 (1 → 4 в D)', r.R14],
                    ].map(([label, vec]) => {
                      const rv = vec as Vec2;
                      return (
                        <tr key={label as string}>
                          <td className="px-3 py-1.5 font-sans text-[#1E293B]">{label as string}</td>
                          <td className="px-3 py-1.5 text-right">{fmt(rv.x, 2)}</td>
                          <td className="px-3 py-1.5 text-right">{fmt(rv.y, 2)}</td>
                          <td className="px-3 py-1.5 text-right font-semibold">{fmt(vecLen(rv), 2)}</td>
                          <td className="px-3 py-1.5 text-right text-[#1D4ED8] font-semibold">{mmF(rv)} мм</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section className="grid sm:grid-cols-2 gap-4 items-start">
                <div className="border border-[#BFDBFE] bg-[#EFF6FF] rounded p-3 font-mono text-[12.5px] tabular-nums">
                  <div className="font-sans text-xs font-semibold text-[#1E3A8A] mb-1">
                    3) Уравновешивающий момент на AB
                  </div>
                  <div>M<sub>у</sub> = −(r<sub>AB</sub> × R<sub>32</sub>)</div>
                  <div>= −({fmt(rAB.x, 2)}·{fmt(r.R32.y, 2)} − {fmt(rAB.y, 2)}·{fmt(r.R32.x, 2)})</div>
                  <div className="text-[14px] font-bold text-[#1D4ED8] mt-1">
                    M<sub>у</sub> = {fmt(r.Mu, 2)} Н·м ({dirLabel(r.Mu)})
                  </div>
                </div>

                <div className="border border-[#A7F3D0] bg-[#ECFDF5] rounded p-3 font-mono text-[11.5px] tabular-nums space-y-0.5">
                  <div className="font-sans text-xs font-semibold text-[#065F46] mb-1">
                    4) Проверка: баланс мощностей
                  </div>
                  <div className="flex justify-between"><span>M<sub>у</sub>·ω<sub>AB</sub></span><span>{fmt(pMu, 3)} Вт</span></div>
                  <div className="flex justify-between"><span>F₃·v<sub>SCB</sub> + M<sub>и(CB)</sub>·ω<sub>CB</sub></span><span>{fmt(pF3 + pMiCB, 3)} Вт</span></div>
                  <div className="flex justify-between"><span>F₄·v<sub>SCD</sub></span><span>{fmt(pF4, 3)} Вт</span></div>
                  <div className="flex justify-between"><span>(M<sub>и(CD)</sub> + M<sub>пс</sub>)·ω<sub>CD</sub></span><span>{fmt(pMiCD + pMps, 3)} Вт</span></div>
                  <div className="flex justify-between pt-1 mt-1 border-t border-[#A7F3D0] font-bold text-[#047857]">
                    <span>Невязка</span>
                    <span>{r.powerResidual.toExponential(1)} Вт</span>
                  </div>
                </div>
              </section>
            </div>
          </GostFrame>

          {/* ===== SHEET 5 — FIG 2 & FIG 3 ===== */}
          <GostFrame sheetNumber={5} totalSheets={6} title={title} className="gost-page">
            <div className="space-y-4">
              <div className="border border-[#DCE2EA] rounded-md overflow-hidden max-w-[540px] mx-auto">
                <Variant7SchemeSvg solution={sol} mode="fig2" />
              </div>
              <p className="text-center text-[13px] font-medium">
                Рисунок 2. План положений; направления скоростей, угловых скоростей, сил тяжести, инерции, реакций и моментов (μl = {fmt(p.muL, 4)} м/мм, μF = {fmt(p.muF, 0)} Н/мм)
              </p>

              <div className="border border-[#DCE2EA] rounded-md overflow-hidden mt-5 max-w-[480px] mx-auto">
                <Variant7VelocitySvg solution={sol} />
              </div>
              <p className="text-center text-[13px] font-medium">
                Рисунок 3. План скоростей (μv = {fmt(p.muV, 2)} (м/с)/мм)
              </p>
            </div>
          </GostFrame>

          {/* ===== SHEET 6 — FIG 4 + RULER SUMMARY ===== */}
          <GostFrame sheetNumber={6} totalSheets={6} title={title} className="gost-page">
            <div className="space-y-4 flex flex-col items-center">
              <div className="border border-[#DCE2EA] rounded-md overflow-hidden w-full max-w-[520px]">
                <Variant7AccelerationSvg solution={sol} />
              </div>
              <p className="text-center text-[13px] font-medium">
                Рисунок 4. План ускорений (μa = {fmt(p.muA, 2)} (м/с²)/мм, φ = {fmt(p.phiDeg, 0)}°)
              </p>
              <p className="text-center text-[12px] text-[#475569] font-mono tabular-nums">
                πb = {fmt(mm.pi_b, 1)} · πn<sub>CD</sub> = {fmt(mm.pi_nCD, 1)} · n<sub>CD</sub>c = {fmt(mm.nCD_c, 1)} · bc = {fmt(mm.b_c, 1)} · πc = {fmt(mm.pi_c, 1)} · πs<sub>CB</sub> = {fmt(mm.pi_sCB, 1)} · πs<sub>CD</sub> = {fmt(mm.pi_sCD, 1)} мм
              </p>

              <div className="w-full pt-3 border-t border-[#DCE2EA]">
                <h4 className="text-xs font-semibold text-[#0F172A] mb-2 text-center">
                  Сводка всех длин отрезков для линейки (в мм)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-[11.5px] font-mono tabular-nums text-[#334155]">
                  <div>AB = <strong>{fmt(mm.AB, 1)}</strong> мм (↑)</div>
                  <div>BC = <strong>{fmt(mm.BC, 1)}</strong> мм (↗ 37°)</div>
                  <div>CD = <strong>{fmt(mm.CD, 1)}</strong> мм (↑)</div>
                  <div>pb = pc = <strong>{fmt(mm.pc, 1)}</strong> мм (←)</div>
                  <div>ps<sub>CD</sub> = <strong>25,0</strong> мм (←)</div>
                  <div>bc = <strong>0,0</strong> мм</div>
                  <div>G<sub>CB</sub> = <strong>{mmF(f.GCB)}</strong> мм (↓)</div>
                  <div>G<sub>CD</sub> = <strong>{mmF(f.GCD)}</strong> мм (↓)</div>
                  <div>P<sub>и(CB)</sub> = <strong>{mmF(f.PiCB)}</strong> мм (↗ 70°)</div>
                  <div>P<sub>и(CD)</sub> = <strong>{mmF(f.PiCD)}</strong> мм (↗ 35°)</div>
                  <div>R<sub>23</sub> = <strong>{mmF(r.R23)}</strong> мм (↙ 215°)</div>
                  <div>R<sub>43</sub> = <strong>{mmF(r.R43)}</strong> мм (↗ 41°)</div>
                  <div>R<sub>14</sub> = <strong>{mmF(r.R14)}</strong> мм (↗ 48°)</div>
                  <div>M<sub>у</sub> = <strong>{fmt(r.Mu, 2)}</strong> Н·м (↺)</div>
                  <div>M<sub>пс</sub> = <strong>40,0</strong> Н·м (↻)</div>
                </div>
              </div>
            </div>
          </GostFrame>
        </div>
      )}
    </div>
  );
}
