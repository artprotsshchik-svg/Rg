import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Pause,
  PenTool,
  Play,
  RotateCcw,
} from 'lucide-react';
import { KinematicSolution, MechanismParams, dirLabel } from '../kinematics/solver';
import { GuideDiagramSvg, GuidePart } from './GuideDiagramSvg';
import { DraftingPaperSheet } from './DraftingPaperSheet';
import { GuideStepKey, PaperSheetId, sheetForStepKey } from './draftingSheetMath';

interface DraftingGuideViewProps {
  solution: KinematicSolution;
  params: MechanismParams;
  onSelectPhi: (phi: number) => void;
  onSelectMuA: (muA: number) => void;
}

interface GuideStep {
  id: GuideStepKey;
  title: string;
  tool: string;
  action: string;
  check: string;
  tip?: string;
}

const STORAGE_KEY = 'kulisa_tmm_guide_done_v1';

export function DraftingGuideView({
  solution,
  params,
  onSelectPhi,
  onSelectMuA,
}: DraftingGuideViewProps) {
  const [viewMode, setViewMode] = useState<'paper' | 'focus'>('paper');
  const [part, setPart] = useState<GuidePart>('vel');
  const [stepIndex, setStepIndex] = useState<number>(1); // Start on vel-1 so user immediately sees live transfer animation from Fig. 2 -> Fig. 3!
  const [progress, setProgress] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [isSinglePlaying, setIsSinglePlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showInstruments, setShowInstruments] = useState<boolean>(true);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  const [doneIds, setDoneIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doneIds));
    } catch {
      // ignore storage errors
    }
  }, [doneIds]);

  const mm = solution.draftingMm;
  const f = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

  const stepsByPart: Record<GuidePart, GuideStep[]> = useMemo(() => {
    const corRotDir = solution.omega.CG >= 0 ? '↺ против часовой' : '↻ по часовой';
    const corAngle = ((Math.atan2(solution.acc.ED_cor.y, solution.acc.ED_cor.x) * 180) / Math.PI).toFixed(0);
    const velEDDir = solution.vEDScalar >= 0 ? 'вдоль кулисы от G к C (↖)' : 'вдоль кулисы от C к G (↘)';

    return {
      pos: [
        {
          id: 'pos-0',
          title: 'Поставь опоры A, G и F',
          tool: 'Линейка + угольник',
          action: `В левом нижнем углу листа (отступи от рамки ~40 мм вправо и ~50 мм вверх) ставь точку A. От неё вправо отмерь a = ${f(mm.a)} мм и вверх c = ${f(mm.c)} мм — получишь опору G. От G вправо отмерь e = ${f(mm.e)} мм и вверх d = ${f(mm.d)} мм — получишь опору F.`,
          check: `A → G по горизонтали ${f(mm.a)} мм, высота F над A ровно ${f(mm.c + mm.d)} мм. Габарит всего Рис. 2 — 136 × 107 мм.`,
        },
        {
          id: 'pos-1',
          title: 'Начерти кривошип AB под углом 80°',
          tool: 'Транспортир + линейка',
          action: `Из точки A проведи тонкую горизонталь вправо. Приложи транспортир к A, отметь угол φ₂ = 80° (отсчитывая вверх против часовой стрелки) и проведи отрезок AB длиной ${f(mm.AB, 0)} мм.`,
          check: 'При 80° точка B чуть правее A (x = +7,0 мм, y = +39,4 мм на бумаге).',
        },
        {
          id: 'pos-2',
          title: 'Найди шарнир C циркулем',
          tool: 'Циркуль',
          action: `Выставь радиус R₁ = BC = ${f(mm.BC)} мм, игла в точку B — проведи дугу сверху. Затем выставь радиус R₂ = CG = ${f(mm.CG)} мм, игла в точку G — пересеки первую дугу. Точка пересечения сверху — это шарнир C.`,
          check: `Игла не съехала? Проверь линейкой: BC = ${f(mm.BC)} мм, CG = ${f(mm.CG)} мм.`,
        },
        {
          id: 'pos-3',
          title: 'Соедини звенья BC и CG',
          tool: 'Линейка',
          action: 'Обведи чёткими линиями шатун B–C и кулису C–G. У опор A, G и F нарисуй треугольные стойки со штриховкой.',
          check: 'Все шарниры — маленькие кружочки 2–3 мм.',
        },
        {
          id: 'pos-4',
          title: 'Найди ползун D, E дугой из F',
          tool: 'Циркуль + линейка',
          action: `Выставь на циркуле радиус R₃ = EF = ${f(mm.EF)} мм. Игла в опору F — сделай засечку прямо на отрезке кулисы CG. Это центр ползуна D, E, S₅. Соедини его с F и нарисуй прямоугольник ползуна вдоль линии CG.`,
          check: `Линейка от G до D должна показать ${f(mm.GD)} мм (${f(solution.sliderRatio * 100)}% длины кулисы).`,
          tip: `Если получилось сильно не ${f(mm.GD)} мм — проверь координату F и радиус EF = 120 мм.`,
        },
        {
          id: 'pos-5',
          title: 'Отметь центры масс и стрелки',
          tool: 'Линейка',
          action: `Поставь точки ровно посередине звеньев: S₂ (на AB), S₃ (на BC), S₄ (на CG), S₆ (на EF). Точка S₅ совпадает с центром ползуна D, E. Из B проведи тонкую стрелку vB перпендикулярно AB (против часовой, влево-вверх).`,
          check: 'План положений готов. Углы ωCB, ωCG, ωEF и остальные стрелки допишешь после плана скоростей.',
        },
      ],
      vel: [
        {
          id: 'vel-0',
          title: 'Поставь полюс и отложи вектор vB',
          tool: 'Угольник + линейка',
          action: `В нижней части свободного поля поставь полюс и подпиши p, a, f, g. Перенеси с Рис. 2 направление ⊥ AB (по вращению ω₂ ↺) и отложи отрезок pb = ${f(mm.pb, 0)} мм. Поставь стрелку к точке b.`,
          check: 'Масштаб μv = 0,01 (м/с)/мм: pb = 50 мм. Габарит всего Рис. 3 — 56 × 14 мм.',
        },
        {
          id: 'vel-1',
          title: 'Пересечением двух линий найди точку c',
          tool: 'Угольник + линейка',
          action: 'Приложи угольник к BC на Рис. 2 и перенеси перпендикуляр (⊥ BC) в точку b — проведи длинную тонкую прямую. Потом перенеси перпендикуляр к CG (⊥ CG) в полюс p. Где две прямые пересеклись — точка c.',
          check: `Линейкой: cb ≈ ${f(mm.cb)} мм, pc (cg) ≈ ${f(mm.cg)} мм.`,
          tip: 'Главный косяк здесь — перепутать ∥ и ⊥. Для скоростей ВСЁ перпендикулярно звеньям!',
        },
        {
          id: 'vel-2',
          title: 'Поставь точку d на отрезке pc',
          tool: 'Линейка',
          action: `Посчитай по подобию pd = pc · (GD / CG) = ${f(mm.cg)} · (${f(mm.GD)} / 144) = ${f(mm.gd_v, 2)} мм. Отмерь это расстояние от полюса p прямо вдоль отрезка pc и поставь точку d.`,
          check: `При φ₂ = ${Math.round(solution.phi2Deg)}° точка d на ${(solution.sliderRatio * 100).toFixed(1)}% пути от p к c.`,
        },
        {
          id: 'vel-3',
          title: 'Найди точку e, s₅',
          tool: 'Угольник + линейка',
          action: 'Из точки d проведи тонкую прямую ПАРАЛЛЕЛЬНО кулисе CG (скольжение идёт вдоль кулисы!). Из полюса p проведи прямую ПЕРПЕНДИКУЛЯРНО звену EF. Пересечение = точка e, s₅.',
          check: `Линейкой: отрезок ed ≈ ${f(mm.ed)} мм, pe (ef) ≈ ${f(mm.ef)} мм.`,
        },
        {
          id: 'vel-4',
          title: 'Отметь s₂–s₆ и перенеси направления на Рис. 2',
          tool: 'Линейка',
          action: `Поставь точки ровно посередине отрезков: s₂ (на pb), s₃ (на bc), s₄ (на pc), s₆ (на pe). Точка s₅ совпадает с e! Перенеси направления: ωCB (${dirLabel(solution.omega.CB)}), ωCG (${dirLabel(solution.omega.CG)}), ωEF (${dirLabel(solution.omega.EF)}), vED — ${velEDDir}.`,
          check: `Измерь от полюса p: ps₂=${f(mm.ps2)}, ps₃=${f(mm.ps3)}, ps₄=${f(mm.ps4)}, ps₅=${f(mm.ps5)}, ps₆=${f(mm.ps6)} мм.`,
        },
      ],
      acc: [
        {
          id: 'acc-0',
          title: 'Поставь полюс π и отложи πb',
          tool: 'Угольник + линейка',
          action: `Выбери удобный масштаб: ${Math.abs(params.muA - 0.1) < 1e-4 ? 'μa = 0,10 — габарит всего 63,6 × 115,4 мм, с огромным запасом на А4!' : 'при μa = 0,05 габарит 127,3 × 230,8 мм (почти впритык по высоте к рамке А4). Можешь переключить на μa = 0,10 выше.'} Поставь полюс π, a, f, g сверху поля. Перенеси прямую ∥ AB (от B к A!) и отложи πb = ${f(mm.pi_b)} мм.`,
          check: 'Для нормального ускорения вектор всегда смотрит К ЦЕНТРУ вращения (от B к A).',
        },
        {
          id: 'acc-1',
          title: 'Отложи b nCB и проведи перпендикуляр',
          tool: 'Угольник + линейка',
          action: `От точки b проведи отрезок b nCB длиной ${f(mm.b_nCB)} мм ПАРАЛЛЕЛЬНО шатуну BC (направление от C к B!). В конце отрезка поставь точку nCB и проведи через неё длинную тонкую линию ПЕРПЕНДИКУЛЯРНО BC.`,
          check: `Длина b nCB = aCBn / μa = ${f(mm.b_nCB)} мм.`,
        },
        {
          id: 'acc-2',
          title: 'Отложи π nCG и найди точку c',
          tool: 'Угольник + линейка',
          action: `Из полюса π проведи короткий отрезок π nCG длиной ${f(mm.g_nCG, 2)} мм ПАРАЛЛЕЛЬНО кулисе CG (от C к G!). Из его конца проведи длинный перпендикуляр ⊥ CG. Пересечение с перпендикуляром из шага 2 — точка c!`,
          check: `Соедини b–c и π–c. Линейкой: πc (gc) ≈ ${f(mm.g_c)} мм.`,
          tip: 'Если отрезок π nCG совсем короткий (меньше 2 мм), откладывай максимально аккуратно острым карандашом.',
        },
        {
          id: 'acc-3',
          title: 'Найди точку d на отрезке πc',
          tool: 'Линейка',
          action: `По теореме подобия отмерь от полюса π вдоль отрезка πc расстояние πd = ${f(mm.g_c)} · (${f(mm.GD)} / 144) = ${f(mm.g_d)} мм. Поставь точку d.`,
          check: `Должно быть ровно ${(solution.sliderRatio * 100).toFixed(1)}% от длины отрезка πc.`,
        },
        {
          id: 'acc-4',
          title: 'Отложи кориолисово ускорение d kED (самый частый косяк!)',
          tool: 'Угольник + линейка',
          action: `Из точки d проведи отрезок d kED длиной ${f(mm.d_kED, 2)} мм ПЕРПЕНДИКУЛЯРНО кулисе CG. Направление бери строго так: мысленно поверни стрелку vED на 90° ПО направлению вращения кулисы ωCG (${corRotDir}) → стрелка смотрит вверх-вправо (угол ≈ ${corAngle}°). Из точки kED проведи длинную прямую ∥ CG.`,
          check: 'Если повернуть не в ту сторону, точка e уедет на несколько миллиметров и вся работа не сойдётся!',
          tip: `При φ₂ = ${Math.round(solution.phi2Deg)}°: ωCG идёт ${corRotDir}. Поворот vED на 90° даёт угол ≈ ${corAngle}° (↗ вверх-вправо)!`,
        },
        {
          id: 'acc-5',
          title: 'Отложи π nEF, найди e и центры масс s₂–s₆',
          tool: 'Угольник + линейка',
          action: `Из полюса π отложи π nEF длиной ${f(mm.f_nEF, 2)} мм ПАРАЛЛЕЛЬНО звену EF (от E к F!). Из точки nEF проведи перпендикуляр ⊥ EF до пересечения с прямой ∥ CG (из шага 5) — это точка e, s₅! Поставь середины: s₂ (на πb), s₃ (на bc), s₄ (на πc), s₆ (на πe).`,
          check: `Линейкой от полюса π: πs₂=${f(mm.pi_s2)}, πs₃=${f(mm.pi_s3)}, πs₄=${f(mm.pi_s4)}, πs₅=${f(mm.pi_s5)}, πs₆=${f(mm.pi_s6)} мм.`,
        },
      ],
    };
  }, [solution, params.muA, mm]);

  const flatSteps = useMemo(
    () => [
      ...stepsByPart.pos.map((s, idx) => ({ part: 'pos' as GuidePart, idx, step: s })),
      ...stepsByPart.vel.map((s, idx) => ({ part: 'vel' as GuidePart, idx, step: s })),
      ...stepsByPart.acc.map((s, idx) => ({ part: 'acc' as GuidePart, idx, step: s })),
    ],
    [stepsByPart],
  );

  const currentSteps = stepsByPart[part];
  const currentStep = currentSteps[Math.min(stepIndex, currentSteps.length - 1)];
  const activeSheet: PaperSheetId = sheetForStepKey(currentStep.id);

  // Refs for rAF loop to advance steps cleanly
  const flatIdxRef = useRef(0);
  flatIdxRef.current = flatSteps.findIndex((x) => x.step.id === currentStep.id);

  useEffect(() => {
    if (viewMode !== 'paper') return;
    if (!isAutoPlaying && !isSinglePlaying) return;

    let raf = 0;
    let startTime = performance.now();
    const baseDurationMs = currentStep.id === 'vel-1' || currentStep.id === 'vel-3' || currentStep.id === 'acc-4' ? 4200 : 3200;
    const drawMs = baseDurationMs / speed;
    const holdMs = isAutoPlaying ? 900 / speed : 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / drawMs);
      setProgress(p);

      if (elapsed >= drawMs + holdMs) {
        if (isAutoPlaying) {
          const nextFlatIdx = flatIdxRef.current + 1;
          if (nextFlatIdx < flatSteps.length) {
            const next = flatSteps[nextFlatIdx];
            setPart(next.part);
            setStepIndex(next.idx);
            setProgress(0);
            startTime = now;
            return;
          }
          setIsAutoPlaying(false);
          setIsSinglePlaying(false);
          return;
        }
        setIsSinglePlaying(false);
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, isAutoPlaying, isSinglePlaying, currentStep.id, speed, replayNonce, flatSteps]);

  const totalSteps = flatSteps.length;
  const completedCount = flatSteps.filter((x) => doneIds[x.step.id]).length;

  const toggleDone = (id: string) => {
    setDoneIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectStep = (nextPart: GuidePart, nextIdx: number) => {
    setIsAutoPlaying(false);
    setPart(nextPart);
    setStepIndex(nextIdx);
    setProgress(0);
    setIsSinglePlaying(true);
    setReplayNonce((n) => n + 1);
  };

  const switchPart = (nextPart: GuidePart) => {
    selectStep(nextPart, 0);
  };

  const switchSheet = (target: PaperSheetId) => {
    if (target === 'sheet5') selectStep('vel', 0);
    else selectStep('acc', 0);
  };

  const goNext = () => {
    if (stepIndex < currentSteps.length - 1) {
      selectStep(part, stepIndex + 1);
    } else if (part === 'pos') {
      selectStep('vel', 0);
    } else if (part === 'vel') {
      selectStep('acc', 0);
    }
  };

  const goPrev = () => {
    if (stepIndex > 0) {
      selectStep(part, stepIndex - 1);
    } else if (part === 'acc') {
      selectStep('vel', stepsByPart.vel.length - 1);
    } else if (part === 'vel') {
      selectStep('pos', stepsByPart.pos.length - 1);
    }
  };

  const handleToggleAutoPlay = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      setIsSinglePlaying(false);
    } else {
      if (progress >= 0.99 && part === 'acc' && stepIndex === currentSteps.length - 1) {
        setPart('pos');
        setStepIndex(0);
        setProgress(0);
      } else if (progress >= 0.99) {
        setProgress(0);
      }
      setIsSinglePlaying(false);
      setIsAutoPlaying(true);
      setReplayNonce((n) => n + 1);
    }
  };

  const handleReplayStep = () => {
    setIsAutoPlaying(false);
    setProgress(0);
    setIsSinglePlaying(true);
    setReplayNonce((n) => n + 1);
  };

  const handleScrub = (val: number) => {
    setIsAutoPlaying(false);
    setIsSinglePlaying(false);
    setProgress(val / 100);
  };

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#DCE2EA]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Пошаговый гайд по черчению
          </h1>
          <p className="text-sm text-[#475569] mt-1 font-mono tabular-nums">
            Отмечено шагов: {completedCount} из {totalSteps} · φ₂ = {Math.round(solution.phi2Deg)}° · μa = {params.muA}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Paper vs Focus mode switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg" role="group" aria-label="Режим показа">
            <button
              type="button"
              onClick={() => setViewMode('paper')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'paper' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              На листе А4
            </button>
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                viewMode === 'focus' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Крупный шаг
            </button>
          </div>

          {/* muA switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg">
            <button
              type="button"
              onClick={() => onSelectMuA(0.1)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                Math.abs(params.muA - 0.1) < 1e-4 ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              μa = 0,10
            </button>
            <button
              type="button"
              onClick={() => onSelectMuA(0.05)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                Math.abs(params.muA - 0.05) < 1e-4 ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              μa = 0,05
            </button>
          </div>

          {Math.round(solution.phi2Deg) !== 80 && (
            <button
              type="button"
              onClick={() => onSelectPhi(80)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DCE2EA] text-[#334155] cursor-pointer"
            >
              К φ₂ = 80°
            </button>
          )}
          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => setDoneIds({})}
              aria-label="Сбросить галочки"
              className="p-2 rounded-lg border border-[#DCE2EA] text-[#475569] hover:bg-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Part switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Части чертежа">
          {(
            [
              ['pos', '1. Рис. 2 — План положений'],
              ['vel', '2. Рис. 3 — План скоростей'],
              ['acc', '3. Рис. 4 — План ускорений'],
            ] as [GuidePart, string][]
          ).map(([key, label]) => {
            const active = part === key;
            const partSteps = stepsByPart[key];
            const done = partSteps.filter((s) => doneIds[s.id]).length;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchPart(key)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#334155] border-[#DCE2EA] hover:border-[#94A3B8]'
                }`}
              >
                {label} · <span className="font-mono tabular-nums">{done}/{partSteps.length}</span>
              </button>
            );
          })}
        </div>

        {viewMode === 'paper' && (
          <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg text-xs">
            <button
              type="button"
              onClick={() => switchSheet('sheet5')}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                activeSheet === 'sheet5' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Лист 5 (Рис. 2 + 3)
            </button>
            <button
              type="button"
              onClick={() => switchSheet('sheet6')}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                activeSheet === 'sheet6' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Лист 6 (Рис. 4)
            </button>
          </div>
        )}
      </div>

      {/* Interactive split layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Real A4 Drafting Sheet OR Focused Step Diagram */}
        <section className={viewMode === 'paper' ? 'lg:col-span-7 space-y-3' : 'lg:col-span-7 bg-white border border-[#DCE2EA] rounded-lg overflow-hidden'}>
          {viewMode === 'paper' ? (
            <>
              {/* Compact animation playback bar directly above the A4 sheet */}
              <div className="bg-white border border-[#DCE2EA] rounded-lg px-4 py-2.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleAutoPlay}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer"
                    >
                      {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isAutoPlaying ? 'Пауза' : 'Автопоказ'}
                    </button>
                    <button
                      type="button"
                      onClick={handleReplayStep}
                      aria-label="Повторить анимацию шага"
                      title="Повторить шаг"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Ещё раз
                    </button>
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
                      Миллиметровка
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
                    <select
                      aria-label="Скорость анимации"
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="px-2 py-1.5 text-xs font-mono border border-[#DCE2EA] rounded-md bg-white text-[#334155] cursor-pointer"
                    >
                      <option value={0.7}>0.7×</option>
                      <option value={1}>1×</option>
                      <option value={1.6}>1.6×</option>
                    </select>
                  </div>
                </div>

                {/* Scrubber slider for current step transfer */}
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-[#64748B] shrink-0">Ход шага</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(progress * 100)}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    aria-label="Прогресс анимации текущего шага"
                    className="drafting-slider flex-1"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-[#334155] w-9 text-right">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
              </div>

              {/* Desk surface framing the floating ivory A4 sheet */}
              <div className="bg-[#E6EAF0] border border-[#CFD7E3] rounded-xl p-3 sm:p-4">
                <div className="max-w-[520px] mx-auto shadow-[0_10px_28px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.08)] rounded-[2px] overflow-hidden">
                  <DraftingPaperSheet
                    sheet={activeSheet}
                    activeStep={currentStep.id}
                    progress={progress}
                    solution={solution}
                    params={params}
                    showMillimeterGrid={showGrid}
                    showInstruments={showInstruments}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-2.5 border-b border-[#DCE2EA] flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#0F172A]">
                  Шаг {stepIndex + 1} из {currentSteps.length}: {currentStep.title}
                </span>
                <span className="text-xs font-mono text-[#64748B] shrink-0">
                  {currentStep.tool}
                </span>
              </div>
              <GuideDiagramSvg
                part={part}
                stepIndex={stepIndex}
                solution={solution}
                params={params}
              />
              <div className="px-4 py-3 border-t border-[#EDF1F6] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={part === 'pos' && stepIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Назад
                </button>

                <button
                  type="button"
                  onClick={() => toggleDone(currentStep.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    doneIds[currentStep.id]
                      ? 'bg-[#047857] text-white hover:bg-[#065F46]'
                      : 'border border-[#047857] text-[#047857] hover:bg-[#047857]/5'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {doneIds[currentStep.id] ? 'Начерчено' : 'Отметить как готово'}
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={part === 'acc' && stepIndex === currentSteps.length - 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Дальше
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </section>

        {/* Right: Active instruction + step list */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <section className="bg-white border border-[#DCE2EA] rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-[#1D4ED8] font-medium">Инструмент: {currentStep.tool}</span>
              <span className="text-[#64748B]">
                {activeSheet === 'sheet5' ? 'Лист 5' : 'Лист 6'}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[#0F172A] leading-snug">
              {stepIndex + 1}. {currentStep.title}
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[#1E293B]">
              {currentStep.action}
            </p>
            <div className="pt-3 border-t border-[#EDF1F6] text-[13px] leading-snug text-[#047857]">
              <span className="font-semibold">Самопроверка: </span>
              {currentStep.check}
            </div>
            {currentStep.tip && (
              <div className="bg-[#FEF3C7]/70 border border-[#F59E0B]/40 rounded-md px-3 py-2 text-[12.5px] text-[#78350F] leading-snug">
                {currentStep.tip}
              </div>
            )}

            {/* Prev / Done / Next navigation buttons inside instruction card (paper mode) */}
            {viewMode === 'paper' && (
              <div className="pt-3 border-t border-[#EDF1F6] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={part === 'pos' && stepIndex === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Назад
                </button>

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
                  {doneIds[currentStep.id] ? 'Начерчено' : 'Готово'}
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={part === 'acc' && stepIndex === currentSteps.length - 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Дальше
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>

          <section className="bg-white border border-[#DCE2EA] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#DCE2EA] text-sm font-semibold text-[#0F172A]">
              Все шаги раздела
            </div>
            <ul className="divide-y divide-[#EDF1F6]">
              {currentSteps.map((s, idx) => {
                const isActive = idx === stepIndex;
                const isDone = Boolean(doneIds[s.id]);
                return (
                  <li key={s.id} className="flex items-center gap-2 px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleDone(s.id)}
                      aria-label={`Отметить шаг "${s.title}"`}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-[#047857] border-[#047857] text-white'
                          : 'border-[#CBD5E1] bg-white hover:border-[#047857]'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => selectStep(part, idx)}
                      className={`flex-1 text-left text-[13px] leading-snug cursor-pointer ${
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
