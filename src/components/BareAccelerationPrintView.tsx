import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { KinematicSolution, MechanismParams, Vec2 } from '../kinematics/solver';
import { buildBareAccelerationGeometry } from './bareAccelerationMath';
import { buildBareAccelerationPdfBytes } from './bareAccelerationPdf';

interface BareAccelerationPrintViewProps {
  solution: KinematicSolution;
  params: MechanismParams;
  onSelectMuA: (muA: number) => void;
  onSelectPhi: (phi: number) => void;
}

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

function ExactArrow({
  from,
  to,
  color,
  strokeWidthMm,
  headLenMm = 1.2,
  headWidthMm = 0.36,
}: {
  from: Vec2;
  to: Vec2;
  color: string;
  strokeWidthMm: number;
  headLenMm?: number;
  headWidthMm?: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return null;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const hl = Math.min(headLenMm, len * 0.45);
  const hw = hl * (headWidthMm / headLenMm);
  const baseX = to.x - ux * hl;
  const baseY = to.y - uy * hl;
  const lineEndX = to.x - ux * hl * 0.72;
  const lineEndY = to.y - uy * hl * 0.72;

  return (
    <g>
      <line
        x1={from.x}
        y1={from.y}
        x2={lineEndX}
        y2={lineEndY}
        stroke={color}
        strokeWidth={strokeWidthMm}
        strokeLinecap="round"
      />
      <polygon
        points={`${to.x},${to.y} ${baseX + px * hw},${baseY + py * hw} ${baseX - px * hw},${baseY - py * hw}`}
        fill={color}
      />
    </g>
  );
}

/**
 * Pure 1:1 millimeter printable acceleration plan for the 6-bar rocker-slider
 * mechanism: ZERO text labels, ZERO headers/footers, ZERO frame, ultra-fine
 * hairline vector lines (0.06–0.10 mm).
 */
export function BareAccelerationPrintView({
  solution,
  params,
  onSelectMuA,
  onSelectPhi,
}: BareAccelerationPrintViewProps) {
  const [monochrome, setMonochrome] = useState<boolean>(true);
  const [showCenterDots, setShowCenterDots] = useState<boolean>(true);
  const [compensatePrinter, setCompensatePrinter] = useState<boolean>(true);
  const [measuredPiBMm, setMeasuredPiBMm] = useState<string>('96');
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    document.body.classList.add('print-bare-acc');
    return () => document.body.classList.remove('print-bare-acc');
  }, []);

  const parsedMeasured = Number(measuredPiBMm.replace(',', '.'));
  const targetPiBMm = solution.draftingMm.pi_b; // 100 mm at muA=0.05, 50 mm at muA=0.10
  const referenceScaleBase = 100;
  const printScaleFactor = useMemo(() => {
    if (!compensatePrinter) return 1;
    if (!Number.isFinite(parsedMeasured) || parsedMeasured < 70 || parsedMeasured > 130) {
      return 100 / 96;
    }
    return referenceScaleBase / parsedMeasured;
  }, [compensatePrinter, parsedMeasured]);

  const geom = useMemo(
    () => buildBareAccelerationGeometry(solution, params, 5, printScaleFactor),
    [solution, params, printScaleFactor],
  );
  const { pts, svgWidthMm, svgHeightMm, drawWidthMm, drawHeightMm } = geom;
  const filePiBMm = targetPiBMm * printScaleFactor;
  const scaleTag = compensatePrinter
    ? `x${(printScaleFactor * 100).toFixed(1).replace('.', '_')}pct`
    : '1to1';

  const mainCol = monochrome ? '#000000' : '#B91C1C';
  const corCol = monochrome ? '#000000' : '#B45309';
  const couplerCol = monochrome ? '#000000' : '#334155';
  const dashCol = monochrome ? '#262626' : '#64748B';
  const poleCol = '#000000';

  const handleDownloadPdf = () => {
    const bytes = buildBareAccelerationPdfBytes(solution, params, {
      monochrome,
      showCenterDots,
      hairlineMm: 0.1,
      printScaleFactor,
    });
    const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kulisa-phi${Math.round(solution.phi2Deg)}-acceleration-mu${params.muA}-${scaleTag}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', `${svgWidthMm.toFixed(2)}mm`);
    clone.setAttribute('height', `${svgHeightMm.toFixed(2)}mm`);
    clone.removeAttribute('style');
    clone.removeAttribute('aria-label');
    clone.removeAttribute('role');
    clone.removeAttribute('data-testid');
    clone.removeAttribute('class');
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = '@page { size: A4 portrait; margin: 0; } html, body { margin: 0; padding: 0; background: #fff; }';
    clone.insertBefore(styleEl, clone.firstChild);
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${serialized}`], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kulisa-phi${Math.round(solution.phi2Deg)}-acceleration-mu${params.muA}-${scaleTag}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Compact no-print controls bar */}
      <div className="no-print max-w-[900px] mx-auto bg-white border border-[#DCE2EA] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
              План ускорений кулисы — 1:1 (тончайшие линии, без текста)
            </h1>
            <p className="text-xs text-[#475569] mt-0.5 font-mono tabular-nums">
              φ₂ = {solution.phi2Deg.toFixed(0)}° · Габарит:{' '}
              <strong className="text-[#0F172A]">
                {fmt(drawWidthMm)} × {fmt(drawHeightMm)} мм
              </strong>{' '}
              · πb в файле: <strong className="text-[#0F172A]">{fmt(filePiBMm, 2)} мм</strong>
              {compensatePrinter
                ? ` (${fmt(printScaleFactor * 100, 2)}% → цель ${fmt(targetPiBMm, 0)} мм)`
                : ' (1:1)'}
              {' '}· линии 0,06–0,10 мм
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать чистый PDF (1:1 A4)
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              SVG (1:1 мм)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE2EA] bg-white text-[#334155] hover:border-[#94A3B8] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Печать
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EDF1F6]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg">
              <button
                type="button"
                onClick={() => onSelectMuA(0.05)}
                className={`px-3 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  Math.abs(params.muA - 0.05) < 1e-4
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                μa = 0,05 (πb = 100 мм)
              </button>
              <button
                type="button"
                onClick={() => onSelectMuA(0.1)}
                className={`px-3 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  Math.abs(params.muA - 0.1) < 1e-4
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                μa = 0,10 (πb = 50 мм)
              </button>
            </div>

            {Math.round(solution.phi2Deg) !== 80 && (
              <button
                type="button"
                onClick={() => onSelectPhi(80)}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#DCE2EA] text-[#334155] cursor-pointer"
              >
                К φ₂ = 80°
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#334155]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={monochrome}
                onChange={(e) => setMonochrome(e.target.checked)}
                className="rounded border-[#CBD5E1]"
              />
              <span>Чёрно-белый</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showCenterDots}
                onChange={(e) => setShowCenterDots(e.target.checked)}
                className="rounded border-[#CBD5E1]"
              />
              <span>Точки S₂–S₆ (без подписей)</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#EDF1F6]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#334155]">
            <span className="font-medium text-[#475569]">Поправка принтера:</span>
            <div className="flex items-center gap-1 p-1 bg-[#E9EEF5] rounded-lg">
              <button
                type="button"
                onClick={() => setCompensatePrinter(true)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  compensatePrinter
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                +{fmt((100 / (Number.isFinite(parsedMeasured) && parsedMeasured >= 70 && parsedMeasured <= 130 ? parsedMeasured : 96) - 1) * 100, 2)}% (под принтер)
              </button>
              <button
                type="button"
                onClick={() => setCompensatePrinter(false)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !compensatePrinter
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                100% (без поправки)
              </button>
            </div>
            {compensatePrinter && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#475569]">
                <span>вышло мм:</span>
                <input
                  type="number"
                  step="0.5"
                  min="70"
                  max="130"
                  value={measuredPiBMm}
                  onChange={(e) => setMeasuredPiBMm(e.target.value)}
                  className="w-16 px-2 py-1 text-xs rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] font-mono tabular-nums"
                  aria-label="Измеренная длина πb на распечатке в мм"
                />
              </label>
            )}
          </div>
          <p className="text-[11.5px] text-[#64748B]">
            {compensatePrinter ? (
              <>
                Масштаб <strong>{fmt(printScaleFactor * 100, 2)}%</strong> (поправка под усадку {measuredPiBMm} → 100 мм). В PDF нет текста, дат и рамок.
              </>
            ) : (
              <>
                Масштаб <strong>100% (1:1)</strong> без поправки. В PDF нет текста, дат и рамок.
              </>
            )}
          </p>
        </div>
      </div>

      {/* Exact A4 preview (screen has subtle shadow; print is PURE white edge-to-edge 210x297mm) */}
      <div className="overflow-x-auto pb-4">
        <div
          className="bare-a4-sheet bg-white mx-auto flex items-center justify-center shadow-[0_6px_24px_rgba(15,23,42,0.10)] border border-[#DCE2EA]"
          style={{ width: '210mm', height: '297mm' }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgWidthMm.toFixed(2)} ${svgHeightMm.toFixed(2)}`}
            width={`${svgWidthMm.toFixed(2)}mm`}
            height={`${svgHeightMm.toFixed(2)}mm`}
            style={{ width: `${svgWidthMm.toFixed(2)}mm`, height: `${svgHeightMm.toFixed(2)}mm` }}
            className="block select-none bg-white shrink-0"
            role="img"
            aria-label="Чистый план ускорений кулисного механизма в тончайших линиях 1:1"
            data-testid="bare-acceleration-svg"
          >
            {/* Construction chains (whisper-thin dashed hairlines) */}
            <g stroke={dashCol} strokeWidth={0.072} strokeDasharray="1.5 1.0" fill="none">
              <line x1={pts.b.x} y1={pts.b.y} x2={pts.nCB.x} y2={pts.nCB.y} />
              <line x1={pts.nCB.x} y1={pts.nCB.y} x2={pts.c.x} y2={pts.c.y} />
              <line x1={pts.pi.x} y1={pts.pi.y} x2={pts.nCG.x} y2={pts.nCG.y} />
              <line x1={pts.nCG.x} y1={pts.nCG.y} x2={pts.c.x} y2={pts.c.y} />
              <line x1={pts.kED.x} y1={pts.kED.y} x2={pts.e.x} y2={pts.e.y} />
              <line x1={pts.pi.x} y1={pts.pi.y} x2={pts.nEF.x} y2={pts.nEF.y} />
              <line x1={pts.nEF.x} y1={pts.nEF.y} x2={pts.e.x} y2={pts.e.y} />
            </g>

            {/* Coupler segment bc */}
            <line
              x1={pts.b.x}
              y1={pts.b.y}
              x2={pts.c.x}
              y2={pts.c.y}
              stroke={couplerCol}
              strokeWidth={0.09}
              strokeLinecap="round"
            />

            {/* Ray to s3 */}
            {showCenterDots && (
              <line
                x1={pts.pi.x}
                y1={pts.pi.y}
                x2={pts.s3.x}
                y2={pts.s3.y}
                stroke={dashCol}
                strokeWidth={0.062}
                strokeDasharray="1.1 0.9"
              />
            )}

            {/* Coriolis vector d -> kED */}
            <ExactArrow
              from={pts.d}
              to={pts.kED}
              color={corCol}
              strokeWidthMm={0.09}
              headLenMm={0.85}
              headWidthMm={0.28}
            />

            {/* Primary acceleration vectors from pole π (ultra-fine hairline) */}
            <ExactArrow from={pts.pi} to={pts.b} color={mainCol} strokeWidthMm={0.1} headLenMm={1.2} headWidthMm={0.36} />
            <ExactArrow from={pts.pi} to={pts.c} color={mainCol} strokeWidthMm={0.1} headLenMm={1.2} headWidthMm={0.36} />
            <ExactArrow from={pts.pi} to={pts.e} color={mainCol} strokeWidthMm={0.1} headLenMm={1.2} headWidthMm={0.36} />

            {/* Optional unlabeled pinpoint center-of-mass dots */}
            {showCenterDots && (
              <g fill={couplerCol}>
                {[pts.s2, pts.s3, pts.s4, pts.s6].map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={0.22} />
                ))}
              </g>
            )}

            {/* Unlabeled pinpoint vertex dots */}
            <circle cx={pts.pi.x} cy={pts.pi.y} r={0.34} fill={poleCol} />
            <circle cx={pts.b.x} cy={pts.b.y} r={0.25} fill={mainCol} />
            <circle cx={pts.nCB.x} cy={pts.nCB.y} r={0.19} fill={dashCol} />
            <circle cx={pts.c.x} cy={pts.c.y} r={0.25} fill={mainCol} />
            <circle cx={pts.d.x} cy={pts.d.y} r={0.23} fill={corCol} />
            <circle cx={pts.kED.x} cy={pts.kED.y} r={0.19} fill={corCol} />
            <circle cx={pts.e.x} cy={pts.e.y} r={0.25} fill={mainCol} />
          </svg>
        </div>
      </div>
    </div>
  );
}
