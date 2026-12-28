import React from 'react';

interface GostFrameProps {
  sheetNumber: number;
  totalSheets?: number;
  title?: string;
  compactStamp?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Authentic GOST-style A4 engineering sheet frame with corner stamp (основная надпись)
 * matching the student's coursework format (ГГТУ им. П.О. Сухого, гр. ТГ-21).
 */
export function GostFrame({
  sheetNumber,
  totalSheets = 6,
  title = 'Кинематический анализ плоско-рычажных механизмов',
  compactStamp = false,
  className = '',
  children,
}: GostFrameProps) {
  const isFirst = sheetNumber === 1;

  return (
    <article
      className={`print-sheet bg-white border border-[#0F172A] shadow-sm mx-auto w-full max-w-[900px] ${className}`}
      style={{ padding: '12px 12px 12px 24px' }}
    >
      <div className="border-2 border-[#0F172A] flex flex-col justify-between min-h-[540px]">
        <div className="p-6 md:p-8 flex-1">{children}</div>

        {/* GOST Title Block (Основная надпись) */}
        <div className="border-t-2 border-[#0F172A] text-[11px] leading-tight text-[#0F172A] font-sans">
          {isFirst && !compactStamp ? (
            <div className="grid grid-cols-12">
              {/* Left 5 cols: change table + signatures */}
              <div className="col-span-5 border-r border-[#0F172A] flex flex-col">
                <div className="grid grid-cols-5 border-b border-[#0F172A] text-[10px] font-medium text-center">
                  <div className="py-1 border-r border-[#0F172A]">Изм.</div>
                  <div className="py-1 border-r border-[#0F172A]">Лист</div>
                  <div className="py-1 border-r border-[#0F172A]">№ докум.</div>
                  <div className="py-1 border-r border-[#0F172A]">Подп.</div>
                  <div className="py-1">Дата</div>
                </div>
                {[
                  ['Разраб.', 'Гапонова Д.Н.'],
                  ['Провер.', 'Кроль Д.Г.'],
                  ['', ''],
                  ['Н. контр.', ''],
                  ['Утв.', ''],
                ].map(([role, name], idx) => (
                  <div
                    key={idx}
                    className={`grid grid-cols-5 ${idx < 4 ? 'border-b border-[#0F172A]' : ''} min-h-[20px] items-center`}
                  >
                    <div className="col-span-2 px-1.5 py-0.5 border-r border-[#0F172A] text-[10px]">
                      {role}
                    </div>
                    <div className="col-span-2 px-1.5 py-0.5 border-r border-[#0F172A] text-[10px] truncate">
                      {name}
                    </div>
                    <div className="px-1 py-0.5 text-[10px]" />
                  </div>
                ))}
              </div>

              {/* Center 4 cols: title */}
              <div className="col-span-4 border-r border-[#0F172A] flex flex-col">
                <div className="h-5 border-b border-[#0F172A]" />
                <div className="flex-1 flex items-center justify-center px-3 py-2 text-center font-semibold text-[13px] leading-snug">
                  {title}
                </div>
              </div>

              {/* Right 3 cols: lit, sheet, total, university */}
              <div className="col-span-3 flex flex-col">
                <div className="grid grid-cols-3 border-b border-[#0F172A] text-[10px] text-center">
                  <div className="py-1 border-r border-[#0F172A]">Лит.</div>
                  <div className="py-1 border-r border-[#0F172A]">Лист</div>
                  <div className="py-1">Листов</div>
                </div>
                <div className="grid grid-cols-3 border-b border-[#0F172A] text-[12px] font-mono font-semibold text-center tabular-nums">
                  <div className="py-1.5 border-r border-[#0F172A]" />
                  <div className="py-1.5 border-r border-[#0F172A]">{sheetNumber}</div>
                  <div className="py-1.5">{totalSheets}</div>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center px-2 py-2 text-center text-[11px] font-medium">
                  <div>ГГТУ им. П.О. Сухого</div>
                  <div className="text-[10px] text-[#334155]">гр. ТГ-21</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-12">
              <div className="col-span-6 border-r border-[#0F172A] grid grid-cols-5 text-[10px] text-center items-center">
                <div className="py-1.5 border-r border-[#0F172A]">Изм.</div>
                <div className="py-1.5 border-r border-[#0F172A]">Лист</div>
                <div className="py-1.5 border-r border-[#0F172A]">№ докум.</div>
                <div className="py-1.5 border-r border-[#0F172A]">Подп.</div>
                <div className="py-1.5">Дата</div>
              </div>
              <div className="col-span-5 border-r border-[#0F172A] px-3 py-1 flex items-center text-[10px] text-[#334155] truncate">
                {title}
              </div>
              <div className="col-span-1 flex flex-col text-center">
                <div className="border-b border-[#0F172A] py-0.5 text-[9px]">Лист</div>
                <div className="py-1 font-mono font-semibold text-[12px] tabular-nums">
                  {sheetNumber}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
