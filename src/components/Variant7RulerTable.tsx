import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { vecLen, Vec2 } from '../kinematics/solver';
import { Variant7Solution } from '../kinematics/variant7Solver';

interface Variant7RulerTableProps {
  solution: Variant7Solution;
  compact?: boolean;
}

const fmt = (n: number, d = 1) => {
  const clean = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return clean.toFixed(d).replace('.', ',');
};

const angleDeg = (v: Vec2) => {
  if (vecLen(v) < 1e-6) return '—';
  let a = (Math.atan2(v.y, v.x) * 180) / Math.PI;
  if (a < 0) a += 360;
  return `${fmt(a, 0)}°`;
};

const arrowHint = (v: Vec2) => {
  const m = vecLen(v);
  if (m < 1e-6) return 'точка (0)';
  const a = (Math.atan2(v.y, v.x) * 180) / Math.PI;
  if (Math.abs(a - 90) < 2) return '↑ строго вверх';
  if (Math.abs(a + 90) < 2) return '↓ строго вниз';
  if (Math.abs(a) < 2) return '→ вправо';
  if (Math.abs(Math.abs(a) - 180) < 2) return '← влево';
  if (a > 0 && a < 90) return `↗ ${angleDeg(v)}`;
  if (a > 90 && a < 180) return `↖ ${angleDeg(v)}`;
  if (a < 0 && a > -90) return `↘ ${angleDeg(v)}`;
  return `↙ ${angleDeg(v)}`;
};

interface RulerRow {
  label: string;
  lenMm: number;
  dxMm: number;
  dyMm: number;
  dir: string;
}

export function Variant7RulerTable({ solution: sol, compact = false }: Variant7RulerTableProps) {
  const { params: p, vel: v, acc: a, forces: f, reactions: r } = sol;
  const [copied, setCopied] = useState(false);

  const lScale = 1 / p.muL; // 400 mm/m
  const vScale = 1 / p.muV; // 50 mm/(m/s)
  const aScale = 1 / p.muA; // 5 mm/(m/s^2)
  const fScale = 1 / p.muF; // 0.2 mm/N (μF = 5 Н/мм)

  const makeRow = (label: string, vec: Vec2, scale: number): RulerRow => ({
    label,
    lenMm: vecLen(vec) * scale,
    dxMm: vec.x * scale,
    dyMm: vec.y * scale,
    dir: arrowHint(vec),
  });

  const posRows: RulerRow[] = [
    makeRow('AB (кривошип)', { x: sol.points.B.x - sol.points.A.x, y: sol.points.B.y - sol.points.A.y }, lScale),
    makeRow('AD: смещение d и h', { x: sol.points.D.x - sol.points.A.x, y: sol.points.D.y - sol.points.A.y }, lScale),
    makeRow('BC (шатун)', { x: sol.points.C.x - sol.points.B.x, y: sol.points.C.y - sol.points.B.y }, lScale),
    makeRow('DC (коромысло)', { x: sol.points.C.x - sol.points.D.x, y: sol.points.C.y - sol.points.D.y }, lScale),
    makeRow('A → SCB (центр BC)', sol.points.SCB, lScale),
    makeRow('A → SCD (центр CD)', sol.points.SCD, lScale),
  ];

  const velRows: RulerRow[] = [
    makeRow('pb (vB)', v.B, vScale),
    makeRow('pc (vC, совп. с b)', v.C, vScale),
    makeRow('bc (vCB)', v.CB, vScale),
    makeRow('psCB (совп. с b, c)', v.SCB, vScale),
    makeRow('psCD (середина pc)', v.SCD, vScale),
  ];

  const accRows: RulerRow[] = [
    makeRow('πb (aB = aBn)', a.B, aScale),
    makeRow('πnCD (aCDn)', a.CD_n, aScale),
    makeRow('nCD → c (aCDτ)', a.CD_t, aScale),
    makeRow('b → c (aCBτ)', a.CB_t, aScale),
    makeRow('πc (aC)', a.C, aScale),
    makeRow('πsCB (середина bc)', a.SCB, aScale),
    makeRow('πsCD (середина πc)', a.SCD, aScale),
  ];

  const forceRows: RulerRow[] = [
    makeRow('GCB (вес BC)', f.GCB, fScale),
    makeRow('GCD (вес CD)', f.GCD, fScale),
    makeRow('Pи(CB)', f.PiCB, fScale),
    makeRow('Pи(CD)', f.PiCD, fScale),
    makeRow('F₃ = GCB + Pи(CB)', f.F3, fScale),
    makeRow('F₄ = GCD + Pи(CD)', f.F4, fScale),
    makeRow('R23 (в шарнире B)', r.R23, fScale),
    makeRow('R43 (в шарнире C)', r.R43, fScale),
    makeRow('R14 (в опоре D)', r.R14, fScale),
  ];

  const groups = [
    { title: `Рис. 1. Положения (μl = ${fmt(p.muL, 4)} м/мм)`, rows: posRows },
    { title: `Рис. 2. Скорости (μv = ${fmt(p.muV, 2)} (м/с)/мм)`, rows: velRows },
    { title: `Рис. 3. Ускорения (μa = ${fmt(p.muA, 2)} (м/с²)/мм)`, rows: accRows },
    { title: `Силы и реакции (μF = ${fmt(p.muF, 0)} Н/мм)`, rows: forceRows },
  ];

  const handleCopy = async () => {
    const lines: string[] = ['Размеры для линейки — Вариант № 7 (ABCD)'];
    for (const g of groups) {
      lines.push(`\n${g.title}:`);
      for (const row of g.rows) {
        lines.push(`• ${row.label}: ${fmt(row.lenMm, 1)} мм (Δx=${fmt(row.dxMm, 1)}, Δy=${fmt(row.dyMm, 1)} мм, ${row.dir})`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="print-card bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Шпаргалка размеров для линейки (в мм)
          </h3>
          <p className="text-[11.5px] text-[#64748B]">
            Все длины, смещения Δx / Δy и углы уже посчитаны — просто откладывай по линейке.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Скопировано' : 'Скопировать мм'}
        </button>
      </div>

      <div className={compact ? 'divide-y divide-[#DCE2EA]' : 'grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#DCE2EA]'}>
        {groups.map((g, gi) => (
          <div
            key={g.title}
            className={!compact && gi >= 2 ? 'border-t border-[#DCE2EA]' : ''}
          >
            <div className="px-4 py-1.5 bg-[#EFF2F6]/70 border-b border-[#EDF1F6] text-[11.5px] font-semibold text-[#334155]">
              {g.title}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11.5px] font-mono tabular-nums">
                <thead className="text-[#64748B] font-sans border-b border-[#EDF1F6]">
                  <tr>
                    <th className="px-3 py-1 text-left font-medium">Отрезок</th>
                    <th className="px-2 py-1 text-right font-medium">Длина</th>
                    <th className="px-2 py-1 text-right font-medium">Δx; Δy</th>
                    <th className="px-3 py-1 text-right font-medium">Куда</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F6]">
                  {g.rows.map((row) => (
                    <tr key={row.label}>
                      <td className="px-3 py-1.5 font-sans text-[#1E293B]">{row.label}</td>
                      <td className="px-2 py-1.5 text-right font-bold text-[#0F172A] whitespace-nowrap">
                        {fmt(row.lenMm, 1)} мм
                      </td>
                      <td className="px-2 py-1.5 text-right text-[#475569] whitespace-nowrap">
                        {fmt(row.dxMm, 1)}; {fmt(row.dyMm, 1)}
                      </td>
                      <td className="px-3 py-1.5 text-right font-sans text-[#475569] whitespace-nowrap">
                        {row.dir}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
