import React, { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  DEFAULT_PARAMS,
  MechanismParams,
  REFERENCE_PHI2_DEG,
  solveMechanism,
} from './kinematics/solver';
import { PositionOverlayOptions } from './components/PositionPlanSvg';
import { PlansSandbox } from './components/PlansSandbox';
import { GostSheetsView } from './components/GostSheetsView';
import { CycleChartsView } from './components/CycleChartsView';
import { AuditView } from './components/AuditView';
import { SourcePhotosView } from './components/SourcePhotosView';
import { DraftingGuideView } from './components/DraftingGuideView';
import { Variant7Mode, Variant7View } from './components/Variant7View';
import { BareAccelerationPrintView } from './components/BareAccelerationPrintView';

type MechanismKey = 'kulisa' | 'var7';
type KulisaTab = 'plans' | 'guide' | 'sheets' | 'acc-bare' | 'charts' | 'audit' | 'photos';

const NAV_STORAGE_KEY = 'tmm_nav_v2';

const KULISA_TABS: { key: KulisaTab; label: string }[] = [
  { key: 'plans', label: 'Планы' },
  { key: 'guide', label: 'Гайд' },
  { key: 'sheets', label: 'Листы 1–6' },
  { key: 'acc-bare', label: 'Ускорения 1:1' },
  { key: 'charts', label: 'Графики' },
  { key: 'audit', label: 'Проверка' },
  { key: 'photos', label: 'Фото' },
];

const VAR7_TABS: { key: Variant7Mode; label: string }[] = [
  { key: 'guide', label: 'Гайд на листе' },
  { key: 'calcs', label: 'Расчёты' },
  { key: 'sheet', label: 'Листы 1–6' },
  { key: 'card', label: 'Карточка' },
];

function loadSavedNav(): { mech: MechanismKey; kulisaTab: KulisaTab; var7Mode: Variant7Mode } {
  try {
    const raw = localStorage.getItem(NAV_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{
        mech: MechanismKey;
        kulisaTab: KulisaTab;
        var7Mode: Variant7Mode;
      }>;
      const mech: MechanismKey = parsed.mech === 'kulisa' ? 'kulisa' : 'var7';
      const kulisaTab: KulisaTab = KULISA_TABS.some((t) => t.key === parsed.kulisaTab)
        ? (parsed.kulisaTab as KulisaTab)
        : 'plans';
      const var7Mode: Variant7Mode = VAR7_TABS.some((t) => t.key === parsed.var7Mode)
        ? (parsed.var7Mode as Variant7Mode)
        : 'guide';
      return { mech, kulisaTab, var7Mode };
    }
  } catch {
    // ignore
  }
  return { mech: 'var7', kulisaTab: 'plans', var7Mode: 'guide' };
}

export default function App() {
  const initial = useMemo(() => loadSavedNav(), []);
  const [mech, setMech] = useState<MechanismKey>(initial.mech);
  const [kulisaTab, setKulisaTab] = useState<KulisaTab>(initial.kulisaTab);
  const [var7Mode, setVar7Mode] = useState<Variant7Mode>(initial.var7Mode);

  const [phi2Deg, setPhi2Deg] = useState<number>(REFERENCE_PHI2_DEG); // Default 80°
  const [params, setParams] = useState<MechanismParams>(DEFAULT_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [overlays, setOverlays] = useState<PositionOverlayOptions>({
    showVelocities: true,
    showAccelerations: true,
    showCentersOfMass: true,
    showDimensions: false,
    showCrankCircle: true,
    showAngles: true,
  });

  useEffect(() => {
    try {
      localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({ mech, kulisaTab, var7Mode }));
    } catch {
      // ignore
    }
  }, [mech, kulisaTab, var7Mode]);

  // Smooth animation loop when playing Kulisa crank
  useEffect(() => {
    if (!isPlaying || mech !== 'kulisa') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      setPhi2Deg((prev) => (prev + dt * 42) % 360);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, mech]);

  const result = useMemo(
    () => solveMechanism(phi2Deg, params),
    [phi2Deg, params],
  );

  const handleSelectPhi = (phi: number) => {
    setIsPlaying(false);
    setPhi2Deg(phi);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setPhi2Deg(REFERENCE_PHI2_DEG);
    setParams(DEFAULT_PARAMS);
  };

  const handleChangeMuA = (muA: number) => {
    setParams((prev) => ({ ...prev, muA }));
  };

  const handleToggleOverlay = (key: keyof PositionOverlayOptions) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrint = () => {
    if (mech === 'kulisa' && kulisaTab !== 'sheets' && kulisaTab !== 'acc-bare') {
      setKulisaTab('sheets');
      window.setTimeout(() => window.print(), 150);
    } else if (mech === 'var7' && var7Mode !== 'sheet' && var7Mode !== 'calcs') {
      setVar7Mode('sheet');
      window.setTimeout(() => window.print(), 150);
    } else {
      window.print();
    }
  };

  const switchMech = (next: MechanismKey) => {
    setIsPlaying(false);
    setMech(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      {/* Two-mechanism header: always-visible switcher + context tabs + print */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DCE2EA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Left: 2-variant switcher (№7 ABCD primary) */}
          <div
            role="tablist"
            aria-label="Выбор варианта механизма"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#EFF2F6] border border-[#DCE2EA] shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mech === 'var7'}
              onClick={() => switchMech('var7')}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mech === 'var7'
                  ? 'bg-[#1D4ED8] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              №7 ABCD
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mech === 'kulisa'}
              onClick={() => switchMech('kulisa')}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mech === 'kulisa'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Кулиса 80°
            </button>
          </div>

          {/* Center (desktop): context-aware section tabs */}
          <nav
            aria-label="Разделы активного варианта"
            className="hidden md:flex items-center gap-5 overflow-x-auto no-scrollbar text-sm font-medium"
          >
            {mech === 'kulisa'
              ? KULISA_TABS.map((item) => {
                  const active = kulisaTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setKulisaTab(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-[#0F172A] text-[#0F172A] font-semibold'
                          : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })
              : VAR7_TABS.map((item) => {
                  const active = var7Mode === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setVar7Mode(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-[#1D4ED8] text-[#1D4ED8] font-semibold'
                          : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
          </nav>

          {/* Right: Smart print button */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Печать</span>
          </button>
        </div>

        {/* Mobile/tablet second row for context tabs (never clips switcher!) */}
        <nav
          aria-label="Разделы активного варианта (мобильный)"
          className="md:hidden border-t border-[#EDF1F6] px-4 flex items-center gap-4 overflow-x-auto no-scrollbar text-xs font-medium"
        >
          {mech === 'kulisa'
            ? KULISA_TABS.map((item) => {
                const active = kulisaTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setKulisaTab(item.key)}
                    aria-current={active ? 'page' : undefined}
                    className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0F172A] text-[#0F172A] font-semibold'
                        : 'border-transparent text-[#64748B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })
            : VAR7_TABS.map((item) => {
                const active = var7Mode === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setVar7Mode(item.key)}
                    aria-current={active ? 'page' : undefined}
                    className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#1D4ED8] text-[#1D4ED8] font-semibold'
                        : 'border-transparent text-[#64748B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {mech === 'kulisa' ? (
          <>
            {kulisaTab === 'plans' && (
              <PlansSandbox
                result={result}
                params={params}
                phi2Deg={phi2Deg}
                isPlaying={isPlaying}
                overlays={overlays}
                onChangePhi={handleSelectPhi}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                onReset={handleReset}
                onChangeMuA={handleChangeMuA}
                onToggleOverlay={handleToggleOverlay}
                onOpenSheets={() => setKulisaTab('sheets')}
              />
            )}

            {kulisaTab === 'guide' && result.ok && (
              <DraftingGuideView
                solution={result}
                params={params}
                onSelectPhi={handleSelectPhi}
                onSelectMuA={handleChangeMuA}
              />
            )}

            {kulisaTab === 'sheets' && result.ok && (
              <GostSheetsView
                solution={result}
                params={params}
                onSelectMuA={handleChangeMuA}
                onSelectPhi={handleSelectPhi}
                onOpenGuide={() => setKulisaTab('guide')}
                onOpenBareAcc={() => setKulisaTab('acc-bare')}
              />
            )}

            {kulisaTab === 'acc-bare' && result.ok && (
              <BareAccelerationPrintView
                solution={result}
                params={params}
                onSelectMuA={handleChangeMuA}
                onSelectPhi={handleSelectPhi}
              />
            )}

            {kulisaTab === 'charts' && (
              <CycleChartsView
                params={params}
                phi2Deg={phi2Deg}
                onSelectPhi={handleSelectPhi}
              />
            )}

            {kulisaTab === 'audit' && <AuditView />}

            {kulisaTab === 'photos' && <SourcePhotosView />}
          </>
        ) : (
          <Variant7View mode={var7Mode} onChangeMode={setVar7Mode} />
        )}
      </main>

      <footer className="no-print border-t border-[#DCE2EA] bg-white px-4 sm:px-6 py-4 text-xs text-[#64748B]">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2">
          {mech === 'var7' ? (
            <>
              <span>Шарнирный четырёхзвенник ABCD — кинематика и кинетостатика</span>
              <span className="font-mono tabular-nums">Вариант № 7 · φ = 90° · ωAB = 10 с⁻¹ · Mпс = 40 Н·м</span>
            </>
          ) : (
            <>
              <span>Кинематический анализ шестизвенного кулисного механизма · ГГТУ им. П.О. Сухого, гр. ТГ-21</span>
              <span className="font-mono tabular-nums">Вариант φ₂ = 80°</span>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
