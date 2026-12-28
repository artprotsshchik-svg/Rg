import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { vecCross, vecDot, vecLen, vecSub, Vec2 } from '../kinematics/solver';
import { Variant7Solution } from '../kinematics/variant7Solver';
import { Variant7RulerTable } from './Variant7RulerTable';

interface Variant7CalculationsProps {
  solution: Variant7Solution;
  onOpenSheet?: () => void;
  onOpenGuide?: () => void;
}

const fmt = (n: number, d = 2) => {
  const clean = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return clean.toFixed(d).replace('.', ',');
};

const fmtVec = (v: Vec2, d = 2) => `(${fmt(v.x, d)}; ${fmt(v.y, d)})`;

const rotDir = (val: number) => {
  if (Math.abs(val) < 1e-6) return '—';
  return val > 0 ? '↺ против часовой' : '↻ по часовой';
};

export function Variant7Calculations({
  solution: sol,
  onOpenSheet,
  onOpenGuide,
}: Variant7CalculationsProps) {
  const { params: p, points: pt, vel: v, omega: w, acc: a, epsilon: eps, forces: f, reactions: r, mm } = sol;
  const [copied, setCopied] = useState(false);

  const rAB = vecSub(pt.B, pt.A);
  const rSCB_C = vecSub(pt.SCB, pt.C);
  const rSCD_C = vecSub(pt.SCD, pt.C);
  const mC3_F = vecCross(rSCB_C, f.F3);
  const mC4_F = vecCross(rSCD_C, f.F4);

  const pMu = r.Mu * w.AB;
  const pF3 = vecDot(f.F3, v.SCB);
  const pMiCB = f.MiCB * w.CB;
  const pF4 = vecDot(f.F4, v.SCD);
  const pM4 = (f.MiCD + f.Mps) * w.CD;
  const pMps = f.Mps * w.CD;
  const pMiCD = f.MiCD * w.CD;

  const handleCopySummary = async () => {
    const text = [
      'Вариант № 7 — Четырёхзвенник ABCD (φ = 90°, ωAB = 10 с⁻¹, Mпс = 40 Н·м ↻)',
      `Координаты: A(0;0), B(0;0,10), D(0,12;-0,10), C(0,12;0,19) м`,
      `Скорости: vB = vC = vSCB = ${fmt(vecLen(v.B), 2)} м/с (←), vCB = 0, ωCB = 0, ωCD = ${fmt(w.CD, 3)} с⁻¹ (↺)`,
      `Ускорения: aB = ${fmt(vecLen(a.B), 2)}, aC = ${fmt(vecLen(a.C), 3)}, aSCB = ${fmt(vecLen(a.SCB), 3)}, aSCD = ${fmt(vecLen(a.SCD), 3)} м/с²`,
      `Угловые ускорения: εCB = ${fmt(eps.CB, 2)} с⁻² (↺), εCD = ${fmt(eps.CD, 2)} с⁻² (↺)`,
      `Силы: GCB = ${fmt(vecLen(f.GCB), 2)} Н, GCD = ${fmt(vecLen(f.GCD), 2)} Н, Pи(CB) = ${fmt(vecLen(f.PiCB), 2)} Н, Pи(CD) = ${fmt(vecLen(f.PiCD), 2)} Н`,
      `Реакции: |R23| = ${fmt(vecLen(r.R23), 1)} Н, |R43| = ${fmt(vecLen(r.R43), 1)} Н, |R14| = ${fmt(vecLen(r.R14), 1)} Н`,
      `Уравновешивающий момент: Mу = ${fmt(r.Mu, 2)} Н·м (↺), невязка мощности = ${r.powerResidual.toExponential(1)} Вт`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <section
      id="variant7-calcs"
      className="space-y-5"
      aria-label="Подробный аналитический расчёт варианта №7"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[#DCE2EA]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Расчёты варианта № 7 — ABCD
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Формулы, подстановки и векторы (ось X вправо, ось Y вверх, начало в опоре A(0; 0)).
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Скопировано' : 'Скопировать итоги'}
          </button>
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] transition-colors cursor-pointer"
            >
              Гайд на листе
            </button>
          )}
          {onOpenSheet && (
            <button
              type="button"
              onClick={onOpenSheet}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Листы 1–6 (ГОСТ) →
            </button>
          )}
        </div>
      </div>

      {/* Ready-to-measure ruler dimensions cheat-sheet */}
      <Variant7RulerTable solution={sol} />

      {/* 1. Given & scales */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
            1. Исходные данные (карточка № 7)
          </div>
          <table className="w-full text-xs">
            <tbody className="divide-y divide-[#EDF1F6] font-mono tabular-nums">
              {[
                ['Длина кривошипа LAB', `${fmt(p.lAB, 2)} м (${fmt(mm.AB, 0)} мм на листе)`],
                ['Длина шатуна LBC', `${fmt(p.lBC, 2)} м (${fmt(mm.BC, 0)} мм)`],
                ['Длина коромысла LCD', `${fmt(p.lCD, 2)} м (${fmt(mm.CD, 0)} мм)`],
                ['Смещение опоры D (d / h)', `d = ${fmt(p.d, 2)} м вправо · h = ${fmt(p.h, 2)} м вниз`],
                ['Угол кривошипа φ', `${fmt(p.phiDeg, 0)}° (вертикально вверх)`],
                ['Угловая скорость ωAB', `${fmt(p.omegaAB, 1)} с⁻¹ (↺, εAB = 0)`],
                ['Массы звеньев mCB / mCD', `${fmt(p.mCB, 0)} кг / ${fmt(p.mCD, 0)} кг`],
                ['Момент сопротивления Mпс', `${fmt(p.mPsMag, 0)} Н·м (↻ на звене CD)`],
              ].map(([k, val]) => (
                <tr key={k}>
                  <td className="px-4 py-2 text-[#475569] font-sans">{k}</td>
                  <td className="px-4 py-2 text-right font-semibold text-[#0F172A]">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
            2. Структура и координаты шарниров
          </div>
          <div className="px-4 py-3 space-y-2 text-xs text-[#1E293B] border-b border-[#EDF1F6]">
            <p className="font-mono tabular-nums">
              W = 3·n − 2·p₅ − p₄ = 3·3 − 2·4 − 0 = <strong>1</strong>
            </p>
            <p>
              Подвижных звеньев <span className="font-mono">n = 3</span> (AB, BC, CD), вращательных пар{' '}
              <span className="font-mono">p₅ = 4</span> (A, B, C, D). Группа Ассура II класса 1-го вида: звенья 3 (BC) и 4 (CD).
            </p>
          </div>
          <table className="w-full text-xs">
            <tbody className="divide-y divide-[#EDF1F6] font-mono tabular-nums">
              {[
                ['Опора A', `${fmtVec(pt.A, 3)} м`],
                ['Шарнир B', `${fmtVec(pt.B, 3)} м`],
                ['Опора D', `${fmtVec(pt.D, 3)} м`],
                ['Шарнир C', `${fmtVec(pt.C, 3)} м (строго над D!)`],
                ['Центр масс SCB', `${fmtVec(pt.SCB, 3)} м`],
                ['Центр масс SCD', `${fmtVec(pt.SCD, 3)} м`],
              ].map(([k, val]) => (
                <tr key={k}>
                  <td className="px-4 py-1.5 text-[#475569] font-sans">{k}</td>
                  <td className="px-4 py-1.5 text-right font-semibold text-[#0F172A]">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 bg-[#F8FAFC] text-[11.5px] text-[#047857] font-mono tabular-nums">
            Проверка 3–4–5: √((0,12−0)² + (0,19−0,10)²) = √(0,0144 + 0,0081) = 0,150 м = LBC
          </div>
        </div>
      </div>

      {/* 3. Velocities */}
      <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">3. Расчёт скоростей (план скоростей, μv = {fmt(p.muV, 2)} (м/с)/мм)</span>
          <span className="text-xs font-mono text-[#64748B]">vC = vB + vCB · vC ⊥ CD · vCB ⊥ BC</span>
        </div>
        <div className="p-4 space-y-2 text-[13px] text-[#1E293B] border-b border-[#EDF1F6] font-mono tabular-nums leading-relaxed">
          <div>vB = ωAB · LAB = {fmt(w.AB, 0)} · {fmt(p.lAB, 2)} = <strong>{fmt(vecLen(v.B), 3)} м/с</strong> (влево ←, pb = {fmt(mm.pb, 1)} мм)</div>
          <div>Так как CD вертикальное, vC направлена горизонтально, как и vB ⇒ точка c совпадает с b:</div>
          <div>vCB = <strong>0 м/с</strong> · ωCB = vCB / LBC = <strong>0 с⁻¹</strong> (шатун BC движется мгновенно поступательно)</div>
          <div>ωCD = vC / LCD = {fmt(vecLen(v.C), 3)} / {fmt(p.lCD, 2)} = <strong>{fmt(w.CD, 4)} с⁻¹</strong> ({rotDir(w.CD)})</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono tabular-nums">
            <thead className="bg-[#F8FAFC] text-[#475569] font-sans border-b border-[#EDF1F6]">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Вектор / точка</th>
                <th className="px-4 py-2 text-right font-medium">vx, м/с</th>
                <th className="px-4 py-2 text-right font-medium">vy, м/с</th>
                <th className="px-4 py-2 text-right font-medium">Модуль |v|, м/с</th>
                <th className="px-4 py-2 text-right font-medium">На Рис. 2, мм</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {[
                ['vB', v.B],
                ['vCB', v.CB],
                ['vC', v.C],
                ['vSCB', v.SCB],
                ['vSCD', v.SCD],
              ].map(([name, vec]) => {
                const vv = vec as Vec2;
                const mag = vecLen(vv);
                return (
                  <tr key={name as string}>
                    <td className="px-4 py-2 font-semibold text-[#0F172A]">{name as string}</td>
                    <td className="px-4 py-2 text-right">{fmt(vv.x, 3)}</td>
                    <td className="px-4 py-2 text-right">{fmt(vv.y, 3)}</td>
                    <td className="px-4 py-2 text-right font-semibold">{fmt(mag, 3)}</td>
                    <td className="px-4 py-2 text-right text-[#475569]">{fmt(mag / p.muV, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Accelerations */}
      <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">4. Расчёт ускорений (план ускорений, μa = {fmt(p.muA, 2)} (м/с²)/мм)</span>
          <span className="text-xs font-mono text-[#64748B]">aC = aB + aCBn + aCBτ = aCDn + aCDτ</span>
        </div>
        <div className="p-4 space-y-1.5 text-[13px] text-[#1E293B] border-b border-[#EDF1F6] font-mono tabular-nums leading-relaxed">
          <div>aB = aBn = ωAB² · LAB = {fmt(w.AB, 0)}² · {fmt(p.lAB, 2)} = <strong>{fmt(vecLen(a.B), 3)} м/с²</strong> (вниз ↓, πb = {fmt(mm.pi_b, 1)} мм)</div>
          <div>aCBn = ωCB² · LBC = 0² · {fmt(p.lBC, 2)} = <strong>0 м/с²</strong></div>
          <div>aCDn = ωCD² · LCD = {fmt(w.CD, 4)}² · {fmt(p.lCD, 2)} = <strong>{fmt(vecLen(a.CD_n), 3)} м/с²</strong> (вниз ↓, πnCD = {fmt(mm.pi_nCD, 2)} мм)</div>
          <div>
            Из системы уравнений: εCB = <strong>{fmt(eps.CB, 2)} с⁻²</strong> ({rotDir(eps.CB)}),{' '}
            εCD = <strong>{fmt(eps.CD, 2)} с⁻²</strong> ({rotDir(eps.CD)})
          </div>
          <div>
            Проверка: aCBτ / LBC = {fmt(vecLen(a.CB_t), 3)} / {fmt(p.lBC, 2)} = {fmt(vecLen(a.CB_t) / p.lBC, 2)} с⁻² ·{' '}
            aCDτ / LCD = {fmt(vecLen(a.CD_t), 3)} / {fmt(p.lCD, 2)} = {fmt(vecLen(a.CD_t) / p.lCD, 2)} с⁻²
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono tabular-nums">
            <thead className="bg-[#F8FAFC] text-[#475569] font-sans border-b border-[#EDF1F6]">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Вектор</th>
                <th className="px-4 py-2 text-right font-medium">ax, м/с²</th>
                <th className="px-4 py-2 text-right font-medium">ay, м/с²</th>
                <th className="px-4 py-2 text-right font-medium">Модуль |a|, м/с²</th>
                <th className="px-4 py-2 text-right font-medium">На Рис. 3, мм</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F6]">
              {[
                ['aB = aBn', a.B],
                ['aCBτ (= aCB)', a.CB_t],
                ['aCDn', a.CD_n],
                ['aCDτ', a.CD_t],
                ['aC', a.C],
                ['aSCB', a.SCB],
                ['aSCD', a.SCD],
              ].map(([name, vec]) => {
                const av = vec as Vec2;
                const mag = vecLen(av);
                return (
                  <tr key={name as string}>
                    <td className="px-4 py-2 font-semibold text-[#0F172A]">{name as string}</td>
                    <td className="px-4 py-2 text-right">{fmt(av.x, 3)}</td>
                    <td className="px-4 py-2 text-right">{fmt(av.y, 3)}</td>
                    <td className="px-4 py-2 text-right font-semibold">{fmt(mag, 3)}</td>
                    <td className="px-4 py-2 text-right text-[#475569]">{fmt(mag / p.muA, 2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Forces & moments of inertia */}
      <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#0F172A]">5. Силы тяжести, инерции и моменты (g = {fmt(p.g, 2)} м/с²)</span>
          <span className="text-xs font-mono text-[#64748B]">Pи = −m·aS · J = mL²/12 · Mи = −J·ε</span>
        </div>
        <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#EDF1F6]">
          <div className="p-4 space-y-1.5 text-[12.5px] font-mono tabular-nums text-[#1E293B]">
            <div className="font-sans text-xs font-semibold text-[#0F172A] mb-2">Звено 3 (шатун CB, m = {fmt(p.mCB, 0)} кг)</div>
            <div>GCB = {fmtVec(f.GCB, 2)} Н · |GCB| = {fmt(vecLen(f.GCB), 2)} Н (<strong>{fmt(vecLen(f.GCB) / p.muF, 1)} мм</strong>)</div>
            <div>Pи(CB) = −{fmt(p.mCB, 0)}·{fmtVec(a.SCB, 3)} = {fmtVec(f.PiCB, 2)} Н (<strong>{fmt(vecLen(f.PiCB) / p.muF, 1)} мм</strong>)</div>
            <div>F₃ = GCB + Pи(CB) = <strong>{fmtVec(f.F3, 2)} Н</strong> (|F₃| = {fmt(vecLen(f.F3), 2)} Н · <strong>{fmt(vecLen(f.F3) / p.muF, 1)} мм</strong>)</div>
            <div>JCB = {fmt(p.mCB, 0)}·{fmt(p.lBC, 2)}² / 12 = {f.JCB.toFixed(6).replace('.', ',')} кг·м²</div>
            <div>Mи(CB) = −JCB·εCB = <strong>{fmt(f.MiCB, 3)} Н·м</strong> ({rotDir(f.MiCB)})</div>
          </div>

          <div className="p-4 space-y-1.5 text-[12.5px] font-mono tabular-nums text-[#1E293B]">
            <div className="font-sans text-xs font-semibold text-[#0F172A] mb-2">Звено 4 (коромысло CD, m = {fmt(p.mCD, 0)} кг)</div>
            <div>GCD = {fmtVec(f.GCD, 2)} Н · |GCD| = {fmt(vecLen(f.GCD), 2)} Н (<strong>{fmt(vecLen(f.GCD) / p.muF, 1)} мм</strong>)</div>
            <div>Pи(CD) = −{fmt(p.mCD, 0)}·{fmtVec(a.SCD, 3)} = {fmtVec(f.PiCD, 2)} Н (<strong>{fmt(vecLen(f.PiCD) / p.muF, 1)} мм</strong>)</div>
            <div>F₄ = GCD + Pи(CD) = <strong>{fmtVec(f.F4, 2)} Н</strong> (|F₄| = {fmt(vecLen(f.F4), 2)} Н · <strong>{fmt(vecLen(f.F4) / p.muF, 1)} мм</strong>)</div>
            <div>JCD = {fmt(p.mCD, 0)}·{fmt(p.lCD, 2)}² / 12 = {f.JCD.toFixed(6).replace('.', ',')} кг·м²</div>
            <div>Mи(CD) = −JCD·εCD = <strong>{fmt(f.MiCD, 3)} Н·м</strong> ({rotDir(f.MiCD)})</div>
            <div>Mпс = <strong>{fmt(f.Mps, 2)} Н·м</strong> ({rotDir(f.Mps)})</div>
          </div>
        </div>
      </div>

      {/* 6. Reactions, Mu, and Power Balance */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
            6. Реакции в шарнирах и уравновешивающий момент Mу
          </div>
          <div className="p-4 space-y-1.5 text-[12px] font-mono tabular-nums text-[#334155] border-b border-[#EDF1F6]">
            <div>ΣM_C(звено 3) = 0: (B−C)×R23 + (SCB−C)×F₃ + Mи(CB) = 0 ⇒ момент F₃ и Mи: {fmt(mC3_F + f.MiCB, 3)} Н·м</div>
            <div>ΣM_C(звено 4) = 0: (D−C)×R14 + (SCD−C)×F₄ + Mи(CD) + Mпс = 0 ⇒ момент F₄, Mи и Mпс: {fmt(mC4_F + f.MiCD + f.Mps, 3)} Н·м</div>
            <div>ΣF(группа II) = 0: R23 + F₃ + F₄ + R14 = 0 · R43 = −(R23 + F₃) · R32 = −R23</div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono tabular-nums">
              <thead className="bg-[#F8FAFC] text-[#475569] font-sans border-b border-[#EDF1F6]">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Реакция</th>
                  <th className="px-4 py-2 text-right font-medium">Fx, Н</th>
                  <th className="px-4 py-2 text-right font-medium">Fy, Н</th>
                  <th className="px-4 py-2 text-right font-medium">Модуль |R|, Н</th>
                  <th className="px-4 py-2 text-right font-medium">На листе, мм</th>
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
                  const mag = vecLen(rv);
                  return (
                    <tr key={label as string}>
                      <td className="px-4 py-2 font-sans text-[#1E293B]">{label as string}</td>
                      <td className="px-4 py-2 text-right">{fmt(rv.x, 2)}</td>
                      <td className="px-4 py-2 text-right">{fmt(rv.y, 2)}</td>
                      <td className="px-4 py-2 text-right font-semibold text-[#0F172A]">{fmt(mag, 2)}</td>
                      <td className="px-4 py-2 text-right text-[#475569]">{fmt(mag / p.muF, 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-[#EFF6FF] border-t border-[#BFDBFE] text-[13px] font-mono tabular-nums text-[#0F172A]">
            <strong>Mу</strong> = −(rAB × R32) = −({fmt(rAB.x, 2)}·{fmt(r.R32.y, 2)} − {fmt(rAB.y, 2)}·{fmt(r.R32.x, 2)}) ={' '}
            <strong className="text-[#1D4ED8]">{fmt(r.Mu, 2)} Н·м</strong> ({rotDir(r.Mu)})
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
            Проверка: баланс мощностей
          </div>
          <table className="w-full text-xs font-mono tabular-nums">
            <tbody className="divide-y divide-[#EDF1F6]">
              {[
                ['Mу · ωAB', pMu],
                ['F₃ · vSCB', pF3],
                ['Mи(CB) · ωCB', pMiCB],
                ['F₄ · vSCD', pF4],
                ['Mи(CD) · ωCD', pMiCD],
                ['Mпс · ωCD', pMps],
              ].map(([label, val]) => (
                <tr key={label as string}>
                  <td className="px-4 py-2 text-[#475569]">{label as string}</td>
                  <td className="px-4 py-2 text-right font-semibold text-[#0F172A]">{fmt(val as number, 3)} Вт</td>
                </tr>
              ))}
              <tr className="bg-[#ECFDF5]">
                <td className="px-4 py-2.5 font-sans font-semibold text-[#047857]">Сумма (невязка)</td>
                <td className="px-4 py-2.5 text-right font-bold text-[#047857]">
                  {r.powerResidual.toExponential(1)} Вт
                </td>
              </tr>
            </tbody>
          </table>
          <div className="px-4 py-3 text-[12px] text-[#475569] leading-relaxed border-t border-[#EDF1F6]">
            Сумма мощностей всех приложенных сил, сил инерции, моментов и уравновешивающего момента Mу равна нулю — аналитический расчёт сходится с точностью до машинного нуля.
            {Math.abs(pM4) > 0 && (
              <span className="block mt-1 font-mono text-[11px] text-[#64748B]">
                (MиCD + Mпс)·ωCD = {fmt(pM4, 3)} Вт
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
