import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Grid3X3,
  Pause,
  PenTool,
  RotateCcw,
} from 'lucide-react';
import { vecLen } from '../kinematics/solver';
import { solveVariant7, VARIANT7_DEFAULTS } from '../kinematics/variant7Solver';
import {
  VARIANT7_STEP_ORDER,
  Variant7PaperSheet,
  Variant7StepKey,
} from './Variant7PaperSheet';
import { Variant7Calculations } from './Variant7Calculations';
import { Variant7GostSheetsView } from './Variant7GostSheetsView';

export type Variant7Mode = 'guide' | 'calcs' | 'sheet' | 'card';
type V7Part = 'pos' | 'vel' | 'acc' | 'kin';

interface Variant7ViewProps {
  mode: Variant7Mode;
  onChangeMode: (mode: Variant7Mode) => void;
}

interface V7Step {
  id: Variant7StepKey;
  part: V7Part;
  title: string;
  tool: string;
  action: string;
  dims: [string, string][];
  check: string;
  tip?: string;
}

const DONE_STORAGE_KEY = 'kulisa_tmm_var7_done_v1';
const STEP_STORAGE_KEY = 'kulisa_tmm_var7_step_v1';
const fmt = (n: number, d = 2) => n.toFixed(d).replace('.', ',');

export function Variant7View({ mode, onChangeMode }: Variant7ViewProps) {
  const sol = useMemo(() => solveVariant7(VARIANT7_DEFAULTS), []);

  const steps: V7Step[] = useMemo(() => {
    const m = sol.mm;
    const f = sol.forces;
    const r = sol.reactions;
    return [
      {
        id: 'pos-0',
        part: 'pos',
        title: 'Поставь опоры A и D, начерти кривошип AB',
        tool: 'Линейка + транспортир',
        action: `В масштабе μl = 0,0025 м/мм ставь точку A. Отмерь вправо d = ${fmt(m.d, 0)} мм и ВНИЗ h = ${fmt(m.h, 0)} мм — это опора D (D ниже A!). Из точки A проведи кривошип AB строго вертикально вверх (φ = 90°) длиной ${fmt(m.AB, 0)} мм.`,
        dims: [
          ['AB (↑ строго вверх, 90°)', `${fmt(m.AB, 0)} мм`],
          ['d (вправо от A до D)', `${fmt(m.d, 0)} мм`],
          ['h (вниз от линии A до D)', `${fmt(m.h, 0)} мм`],
          ['Координаты B / D от A', '(0; +40) / (+48; −40) мм'],
        ],
        check: 'Координаты на бумаге: A(0; 0), B(0; +40 мм), D(+48 мм; −40 мм).',
      },
      {
        id: 'pos-1',
        part: 'pos',
        title: 'Найди шарнир C циркулем',
        tool: 'Циркуль',
        action: `Выставь радиус R₁ = BC = ${fmt(m.BC, 0)} мм, игла в точку B — проведи дугу справа-сверху. Затем радиус R₂ = CD = ${fmt(m.CD, 0)} мм, игла в точку D — пересеки первую дугу. Получишь шарнир C.`,
        dims: [
          ['Радиус R₁ из B (циркуль)', `${fmt(m.BC, 0)} мм`],
          ['Радиус R₂ из D (циркуль)', `${fmt(m.CD, 0)} мм`],
          ['Проверка: коорд. C от A', '(+48; +76) мм'],
        ],
        check: 'Треугольник 3–4–5: точка C окажется строго над опорой D (звено CD вертикальное).',
      },
      {
        id: 'pos-2',
        part: 'pos',
        title: 'Обведи звенья и отметь центры масс',
        tool: 'Линейка',
        action: 'Соедини B–C и D–C чёткими линиями, дорисовав треугольные стойки со штриховкой у опор A и D. Поставь точки ровно посередине звеньев: SCB (на BC) и SCD (на CD).',
        dims: [
          ['BC / до середины SCB', `${fmt(m.BC, 0)} мм / 30,0 мм`],
          ['CD / до середины SCD', `${fmt(m.CD, 0)} мм / 58,0 мм`],
          ['Коорд. SCB / SCD от A', '(+24; +58) / (+48; +18) мм'],
        ],
        check: 'Проверь линейкой: BC = 60 мм, CD = 116 мм, AB = 40 мм.',
      },
      {
        id: 'vel-0',
        part: 'vel',
        title: 'Поставь полюс p, a, d и отложи vB',
        tool: 'Угольник + линейка',
        action: `Посчитай vB = ωAB · LAB = 10 · 0,1 = 1,00 м/с. В масштабе μv = 0,02 (м/с)/мм отрезок pb = ${fmt(m.pb, 0)} мм. Поставь полюс p, a, d и проведи из него вектор pb строго ВЛЕВО (⊥ AB, по вращению ωAB ↺).`,
        dims: [
          ['pb (← строго влево)', `${fmt(m.pb, 1)} мм`],
          ['Масштаб скоростей μv', '0,02 (м/с)/мм'],
        ],
        check: 'Вектор pb горизонтальный, направлен влево, длина ровно 50 мм.',
      },
      {
        id: 'vel-1',
        part: 'vel',
        title: 'Найди точку c (особый красивый случай)',
        tool: 'Угольник',
        action: 'Проведи перпендикуляр ⊥ BC через точку b и перпендикуляр ⊥ CD (он строго горизонтальный) через полюс p. Обе линии пересекаются прямо в точке b.',
        dims: [
          ['pc (← строго влево)', `${fmt(m.pc, 1)} мм`],
          ['bc (от b до c)', '0,0 мм (точки совпадают)'],
        ],
        check: 'Точки b и c совпадают: vCB = 0, ωCB = 0 (шатун BC движется мгновенно поступательно), vC = 1,00 м/с ←.',
        tip: 'Для φ = 90° и вертикального CD треугольник скоростей вырождается в один отрезок — это строго точный ответ.',
      },
      {
        id: 'vel-2',
        part: 'vel',
        title: 'Отметь центр масс sCD и посчитай ωCD',
        tool: 'Линейка',
        action: `Точка sCB совпадает с b, c (vSCB = 1,00 м/с). Точка sCD лежит ровно посередине отрезка pc (vSCD = 0,50 м/с, 25 мм от p). Посчитай ωCD = vC / LCD = 1,00 / 0,29 = ${fmt(sol.omega.CD, 2)} с⁻¹ (↺ против часовой) и перенеси дугу ωCD на Рис. 1.`,
        dims: [
          ['psCB (← влево)', '50,0 мм (совп. с b, c)'],
          ['psCD (← влево)', '25,0 мм (середина pc)'],
        ],
        check: 'Все скорости найдены: vB = vC = vSCB = 1,00 м/с, vSCD = 0,50 м/с, ωCB = 0, ωCD = 3,45 с⁻¹ (↺).',
      },
      {
        id: 'acc-0',
        part: 'acc',
        title: 'Поставь полюс π, a, d и отложи aB',
        tool: 'Угольник + линейка',
        action: `Посчитай aB = aBn = ωAB² · LAB = 10² · 0,1 = 10,00 м/с² (от B к A, строго вниз ↓). В масштабе μa = 0,2 (м/с²)/мм отложи вниз отрезок πb = ${fmt(m.pi_b, 0)} мм.`,
        dims: [
          ['πb (↓ строго вниз)', `${fmt(m.pi_b, 1)} мм`],
          ['Масштаб ускорений μa', '0,2 (м/с²)/мм'],
        ],
        check: 'Отрезок πb строго вертикальный вниз, длина ровно 50 мм.',
      },
      {
        id: 'acc-1',
        part: 'acc',
        title: 'Проведи перпендикуляр ⊥ BC из точки b',
        tool: 'Угольник',
        action: 'Так как ωCB = 0, нормальное ускорение шатуна aCBn = ωCB² · LBC = 0. Точку nCB откладывать не нужно — сразу перенеси перпендикуляр ⊥ BC в точку b и проведи длинную тонкую прямую.',
        dims: [
          ['πnCB (aCBn)', '0,0 мм (не нужен)'],
          ['Направление ⊥ BC', '3 влево : 4 вверх (127°)'],
        ],
        check: 'Наклон линии ⊥ BC — под 3–4–5 (на каждые 3 мм влево поднимается на 4 мм вверх).',
      },
      {
        id: 'acc-2',
        part: 'acc',
        title: 'Отложи aCDn и найди точку c',
        tool: 'Угольник + линейка',
        action: `Посчитай aCDn = ωCD² · LCD = ${fmt(sol.omega.CD, 2)}² · 0,29 = ${fmt(vecLen(sol.acc.CD_n), 2)} м/с² (от C к D, строго вниз ↓). Отложи из полюса π вниз πnCD = ${fmt(m.pi_nCD, 1)} мм. Через nCD проведи горизонталь ⊥ CD до пересечения с линией из b — это точка c.`,
        dims: [
          ['πnCD (↓ строго вниз)', `${fmt(m.pi_nCD, 1)} мм`],
          ['nCD → c (← влево)', `${fmt(m.nCD_c, 1)} мм`],
          ['b → c (↖ под 127°)', `${fmt(m.b_c, 1)} мм`],
        ],
        check: `Длина горизонтального отрезка nCD–c ≈ ${fmt(m.nCD_c, 1)} мм (aCDτ = ${fmt(vecLen(sol.acc.CD_t), 2)} м/с² ←).`,
      },
      {
        id: 'acc-3',
        part: 'acc',
        title: 'Соедини πc, отметь sCB и sCD, найди ε',
        tool: 'Линейка',
        action: `Соедини полюс π с точкой c: длина πc = ${fmt(m.pi_c, 1)} мм (aC = ${fmt(vecLen(sol.acc.C), 2)} м/с²). Поставь середины: sCB на bc (aSCB = ${fmt(vecLen(sol.acc.SCB), 2)} м/с²) и sCD на πc (aSCD = ${fmt(vecLen(sol.acc.SCD), 2)} м/с²). Угловые ускорения: εCB = aCBτ / LBC = ${fmt(sol.epsilon.CB, 2)} с⁻² (↺), εCD = aCDτ / LCD = ${fmt(sol.epsilon.CD, 2)} с⁻² (↺).`,
        dims: [
          ['πc (Δx; Δy от π)', `${fmt(m.pi_c, 1)} мм (−24,6; −17,2)`],
          ['πsCB (середина bc)', `${fmt(m.pi_sCB, 1)} мм (−12,3; −33,6)`],
          ['πsCD (середина πc)', `${fmt(m.pi_sCD, 1)} мм (−12,3; −8,6)`],
        ],
        check: 'aSCB и aSCD сразу понадобятся для расчёта сил инерции в следующем разделе.',
      },
      {
        id: 'kin-0',
        part: 'kin',
        title: 'Нанеси силы тяжести, инерции и моменты',
        tool: 'Линейка (μF = 5 Н/мм)',
        action: `В масштабе μF = ${fmt(sol.params.muF, 0)} Н/мм отложи вниз силы тяжести GCB = ${fmt(vecLen(f.GCB) / sol.params.muF, 1)} мм (${fmt(vecLen(f.GCB), 2)} Н) и GCD = ${fmt(vecLen(f.GCD) / sol.params.muF, 1)} мм (${fmt(vecLen(f.GCD), 2)} Н). Против ускорений aS направь силы инерции Pи(CB) и Pи(CD). На CD нанеси Mпс = 40 Н·м (↻).`,
        dims: [
          ['GCB (↓ вниз)', `${fmt(vecLen(f.GCB) / sol.params.muF, 1)} мм · ${fmt(vecLen(f.GCB), 1)} Н`],
          ['GCD (↓ вниз)', `${fmt(vecLen(f.GCD) / sol.params.muF, 1)} мм · ${fmt(vecLen(f.GCD), 1)} Н`],
          ['Pи(CB) (↗ 70°)', `${fmt(vecLen(f.PiCB) / sol.params.muF, 1)} мм · ${fmt(vecLen(f.PiCB), 1)} Н`],
          ['Pи(CD) (↗ 35°)', `${fmt(vecLen(f.PiCD) / sol.params.muF, 1)} мм · ${fmt(vecLen(f.PiCD), 1)} Н`],
        ],
        check: 'Сила инерции Pи = −m·aS всегда направлена строго против ускорения aS.',
      },
      {
        id: 'kin-1',
        part: 'kin',
        title: 'Определи реакции в шарнирах R23, R43 и R14',
        tool: 'Линейка (μF = 5 Н/мм)',
        action: `Из равновесия группы Ассура (BC + CD): R23 = (${fmt(r.R23.x, 1)}; ${fmt(r.R23.y, 1)}) Н; R43 = (${fmt(r.R43.x, 1)}; ${fmt(r.R43.y, 1)}) Н; R14 = (${fmt(r.R14.x, 1)}; ${fmt(r.R14.y, 1)}) Н. Все длины стрелок при μF = ${fmt(sol.params.muF, 0)} Н/мм уже посчитаны ниже.`,
        dims: [
          ['R23 (↙ 215°, из B)', `${fmt(vecLen(r.R23) / sol.params.muF, 1)} мм · ${fmt(vecLen(r.R23), 1)} Н`],
          ['R43 (↗ 41°, из C)', `${fmt(vecLen(r.R43) / sol.params.muF, 1)} мм · ${fmt(vecLen(r.R43), 1)} Н`],
          ['R14 (↗ 48°, из D)', `${fmt(vecLen(r.R14) / sol.params.muF, 1)} мм · ${fmt(vecLen(r.R14), 1)} Н`],
        ],
        check: 'Сумма всех сил на каждое звено строго равна 0 Н.',
      },
      {
        id: 'kin-2',
        part: 'kin',
        title: 'Найди уравновешивающий момент Mу и проверь баланс',
        tool: 'Рычаг Жуковского',
        action: `Перенеси силу R32 = −R23 на кривошип AB и найди момент относительно опоры A: Mу = −(rAB × R32) = ${fmt(r.Mu, 2)} Н·м (↺ против часовой). Проверка баланса мощностей: Mу·ωAB + Σ(F·vS + M·ω) = ${r.powerResidual.toExponential(1)} Вт.`,
        dims: [
          ['Уравновеш. момент Mу', `${fmt(r.Mu, 2)} Н·м (↺)`],
          ['Невязка мощности', `${r.powerResidual.toExponential(1)} Вт`],
        ],
        check: 'Невязка мощности равна нулю — весь силовой расчёт и чертёж сходятся точно.',
      },
    ];
  }, [sol]);

  const [stepIdx, setStepIdx] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STEP_STORAGE_KEY));
      if (Number.isInteger(saved) && saved >= 0 && saved < VARIANT7_STEP_ORDER.length) return saved;
    } catch {
      // ignore
    }
    return 0;
  });
  const [progress, setProgress] = useState<number>(0);
  const [isPlayingStep, setIsPlayingStep] = useState<boolean>(true);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showInstruments, setShowInstruments] = useState<boolean>(true);
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(DONE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(doneIds));
    } catch {
      // ignore
    }
  }, [doneIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STEP_STORAGE_KEY, String(stepIdx));
    } catch {
      // ignore
    }
  }, [stepIdx]);

  const currentStep = steps[stepIdx];

  // Play ONLY the active step once (0 -> 1); NEVER auto-advance to next step
  useEffect(() => {
    if (mode !== 'guide' || !isPlayingStep) return;
    let raf = 0;
    const start = performance.now();
    const duration = 2600;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setIsPlayingStep(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, isPlayingStep, currentStep.id, replayNonce]);

  const goToStep = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, idx));
      setStepIdx(clamped);
      setProgress(0);
      setIsPlayingStep(true);
      setReplayNonce((n) => n + 1);
    },
    [steps.length],
  );

  // Clean keyboard navigation without re-subscribing every animation frame
  useEffect(() => {
    if (mode !== 'guide') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        setStepIdx((prev) => {
          if (prev >= steps.length - 1) return prev;
          setProgress(0);
          setIsPlayingStep(true);
          setReplayNonce((n) => n + 1);
          return prev + 1;
        });
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((prev) => {
          if (prev <= 0) return prev;
          setProgress(0);
          setIsPlayingStep(true);
          setReplayNonce((n) => n + 1);
          return prev - 1;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, steps.length]);

  const toggleDone = (id: string) => {
    setDoneIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = steps.filter((s) => doneIds[s.id]).length;

  // ===== MODE 2: Full analytical calculations =====
  if (mode === 'calcs') {
    return (
      <Variant7Calculations
        solution={sol}
        onOpenGuide={() => onChangeMode('guide')}
        onOpenSheet={() => onChangeMode('sheet')}
      />
    );
  }

  // ===== MODE 4: Uncropped upright source card № 7 + verified parameters =====
  if (mode === 'card') {
    const p = sol.params;
    return (
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[#DCE2EA]">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              Исходная карточка № 7 (ABCD)
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Фотография задания повёрнута горизонтально. Все параметры ниже сверены с карточкой и использованы в расчёте и на листе А4.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeMode('guide')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer"
            >
              Гайд на листе
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('calcs')}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Открыть расчёты →
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#DCE2EA] rounded-xl p-3 sm:p-4">
            <div className="w-full aspect-[4096/1844] rounded-lg border border-[#DCE2EA] overflow-hidden relative bg-[#E2E8F0]">
              <img
                src="/assets/aistudio/IMG_20261222_133347_097febb6.jpg"
                alt="Исходная карточка варианта № 7 (полностью)"
                className="absolute inset-0 m-auto max-w-none w-[45.02%] h-auto"
                style={{ transform: 'rotate(-90deg)' }}
              />
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
              Считанные условия варианта № 7
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-[#EDF1F6] font-mono tabular-nums">
                {[
                  ['LAB (кривошип)', `${fmt(p.lAB, 2)} м`],
                  ['LBC (шатун)', `${fmt(p.lBC, 2)} м`],
                  ['LCD (коромысло)', `${fmt(p.lCD, 2)} м`],
                  ['h (D ниже A)', `${fmt(p.h, 2)} м`],
                  ['d (D правее A)', `${fmt(p.d, 2)} м`],
                  ['φ (угол кривошипа)', `${fmt(p.phiDeg, 0)}° (AB вверх)`],
                  ['ωAB', `${fmt(p.omegaAB, 0)} с⁻¹ (↺)`],
                  ['mCB / mCD', `${fmt(p.mCB, 0)} кг / ${fmt(p.mCD, 0)} кг`],
                  ['Mпс на звене CD', `${fmt(p.mPsMag, 0)} Н·м (↻ по часовой)`],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="px-4 py-2 text-[#475569] font-sans">{label}</td>
                    <td className="px-4 py-2 text-right font-semibold text-[#0F172A]">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </aside>
        </div>
      </div>
    );
  }

  // ===== MODE 3: GOST A4 Sheets 1–6 (matching Kulisa) + toggle to single A4 sheet =====
  if (mode === 'sheet') {
    return (
      <Variant7GostSheetsView
        solution={sol}
        onOpenGuide={() => onChangeMode('guide')}
        onOpenCalcs={() => onChangeMode('calcs')}
      />
    );
  }

  // ===== MODE 1: Focused manual step-by-step guide on A4 sheet =====
  const partTabs: { key: V7Part; label: string; firstIdx: number }[] = [
    { key: 'pos', label: '1. Положения', firstIdx: 0 },
    { key: 'vel', label: '2. Скорости', firstIdx: 3 },
    { key: 'acc', label: '3. Ускорения', firstIdx: 6 },
    { key: 'kin', label: '4. Силы и Mу', firstIdx: 10 },
  ];

  const handleScrub = (val: number) => {
    setIsPlayingStep(false);
    setProgress(val / 100);
  };

  const replayCurrent = () => {
    setProgress(0);
    setIsPlayingStep(true);
    setReplayNonce((n) => n + 1);
  };

  const skipToEnd = () => {
    setIsPlayingStep(false);
    setProgress(1);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-[#DCE2EA]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Вариант № 7 — Пошаговый гайд (ABCD)
          </h1>
          <p className="text-sm text-[#475569] mt-1 font-mono tabular-nums">
            LAB=0,1 м · LBC=0,15 м · LCD=0,29 м · d=0,12 м · h=0,1 м · φ=90° · ωAB=10 с⁻¹ · Mпс=40 Н·м
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#475569]">
          <button
            type="button"
            onClick={() => onChangeMode('calcs')}
            className="px-3 py-1.5 font-sans text-xs font-medium rounded-md border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer"
          >
            Расчёты →
          </button>
          <span>Шаг {stepIdx + 1} / {VARIANT7_STEP_ORDER.length}</span>
          <span aria-hidden="true">·</span>
          <span>Готово: {completedCount}/{steps.length}</span>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => setDoneIds({})}
              aria-label="Сбросить галочки"
              title="Сбросить галочки"
              className="p-1.5 rounded-md border border-[#DCE2EA] hover:bg-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chapter jump tabs */}
      <div className="no-print flex flex-wrap items-center gap-2" role="tablist" aria-label="Разделы варианта 7">
        {partTabs.map((tab) => {
          const active = currentStep.part === tab.key;
          const partSteps = steps.filter((s) => s.part === tab.key);
          const done = partSteps.filter((s) => doneIds[s.id]).length;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => goToStep(tab.firstIdx)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-[#334155] border-[#DCE2EA] hover:border-[#94A3B8]'
              }`}
            >
              {tab.label} · <span className="font-mono tabular-nums">{done}/{partSteps.length}</span>
            </button>
          );
        })}
      </div>

      {/* Focused split workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: True-to-scale A4 sheet + manual playback controls */}
        <section className="lg:col-span-7 space-y-3">
          <div className="no-print bg-white border border-[#DCE2EA] rounded-lg px-3.5 py-2.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToStep(stepIdx - 1)}
                  disabled={stepIdx === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Назад
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(stepIdx + 1)}
                  disabled={stepIdx === steps.length - 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Следующий
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={isPlayingStep ? () => setIsPlayingStep(false) : replayCurrent}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                  aria-label={isPlayingStep ? 'Пауза' : 'Повторить шаг'}
                >
                  {isPlayingStep ? <Pause className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  {isPlayingStep ? 'Пауза' : 'Повтор'}
                </button>
                {progress < 0.99 && (
                  <button
                    type="button"
                    onClick={skipToEnd}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                    title="Показать результат шага сразу"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    Сразу 100%
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  aria-pressed={showGrid}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                    showGrid ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'border-[#DCE2EA] text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Сетка
                </button>
                <button
                  type="button"
                  onClick={() => setShowInstruments((s) => !s)}
                  aria-pressed={showInstruments}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
                    showInstruments ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'border-[#DCE2EA] text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Инструменты
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-[#64748B] shrink-0">Ход шага</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(progress * 100)}
                onChange={(e) => handleScrub(Number(e.target.value))}
                aria-label="Прогресс анимации шага варианта 7"
                className="drafting-slider flex-1"
              />
              <span className="text-[11px] font-mono tabular-nums text-[#334155] w-9 text-right">
                {Math.round(progress * 100)}%
              </span>
            </div>
          </div>

          <div className="print-sheet bg-[#E6EAF0] border border-[#CFD7E3] rounded-xl p-3 sm:p-4">
            <div className="max-w-[520px] mx-auto shadow-[0_10px_28px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.08)] rounded-[2px] overflow-hidden print-sheet">
              <Variant7PaperSheet
                solution={sol}
                activeStep={currentStep.id}
                progress={progress}
                showMillimeterGrid={showGrid}
                showInstruments={showInstruments}
              />
            </div>
          </div>
        </section>

        {/* Right: Active step card + checklist */}
        <aside className="no-print lg:col-span-5 space-y-4">
          <section className="bg-white border border-[#DCE2EA] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-[#1D4ED8] font-medium">Инструмент: {currentStep.tool}</span>
              <span className="text-[#64748B]">Шаг {stepIdx + 1} из {steps.length}</span>
            </div>
            <h2 className="text-lg font-bold text-[#0F172A] leading-snug">
              {stepIdx + 1}. {currentStep.title}
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[#1E293B]">
              {currentStep.action}
            </p>
            <div className="bg-[#F8FAFC] border border-[#DCE2EA] rounded-md overflow-hidden">
              <div className="px-3 py-1.5 border-b border-[#EDF1F6] text-[11px] font-semibold text-[#334155]">
                Отложи по линейке (уже посчитано):
              </div>
              <div className="divide-y divide-[#EDF1F6] px-3 py-1 text-[12px] font-mono tabular-nums">
                {currentStep.dims.map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3 py-1">
                    <span className="font-sans text-[#475569]">{k}</span>
                    <span className="font-bold text-[#0F172A] whitespace-nowrap">{v}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-[#EDF1F6] text-[13px] leading-snug text-[#047857]">
              <span className="font-semibold">Проверка: </span>
              {currentStep.check}
            </div>
            {currentStep.tip && (
              <div className="bg-[#FEF3C7]/70 border border-[#F59E0B]/40 rounded-md px-3 py-2 text-[12.5px] text-[#78350F] leading-snug">
                {currentStep.tip}
              </div>
            )}

            <div className="pt-3 border-t border-[#EDF1F6] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => toggleDone(currentStep.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  doneIds[currentStep.id]
                    ? 'bg-[#047857] text-white hover:bg-[#065F46]'
                    : 'border border-[#047857] text-[#047857] hover:bg-[#047857]/5'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {doneIds[currentStep.id] ? 'Начерчено' : 'Отметить готово'}
              </button>

              {stepIdx === steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => onChangeMode('calcs')}
                  className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer"
                >
                  Открыть расчёты
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToStep(stepIdx + 1)}
                  className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer"
                >
                  К следующему шагу
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>

          <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex items-center justify-between text-sm">
              <span className="font-semibold text-[#0F172A]">Все 13 шагов (вручную)</span>
              <span className="text-[11px] font-mono text-[#64748B]">← / →</span>
            </div>
            <ul className="divide-y divide-[#EDF1F6] max-h-[380px] overflow-y-auto">
              {steps.map((s, idx) => {
                const isActive = idx === stepIdx;
                const isDone = Boolean(doneIds[s.id]);
                return (
                  <li key={s.id} className={`flex items-center gap-2 px-3 py-2 ${isActive ? 'bg-[#EFF6FF]' : ''}`}>
                    <button
                      type="button"
                      onClick={() => toggleDone(s.id)}
                      aria-label={`Отметить шаг "${s.title}"`}
                      className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-[#047857] border-[#047857] text-white'
                          : 'border-[#CBD5E1] bg-white hover:border-[#047857]'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStep(idx)}
                      className={`flex-1 text-left text-[12.5px] leading-snug cursor-pointer ${
                        isActive
                          ? 'font-semibold text-[#1D4ED8]'
                          : isDone
                            ? 'text-[#64748B] line-through'
                            : 'text-[#1E293B] hover:text-[#1D4ED8]'
                      }`}
                    >
                      {idx + 1}. {s.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
