import React, { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { NOTEBOOK_PHOTOS, NotebookSourcePhoto } from '../kinematics/notebookRef';

export function SourcePhotosView() {
  const [selected, setSelected] = useState<NotebookSourcePhoto | null>(null);

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-[#DCE2EA]">
        <h2 className="text-lg font-semibold text-[#0F172A]">
          Исходные чертежи и расчёт (φ₂ = 100°)
        </h2>
        <p className="text-sm text-[#64748B]">
          Нажмите на любой лист, чтобы открыть его в полном размере для сверки оформления.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {NOTEBOOK_PHOTOS.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setSelected(photo)}
            className="group text-left bg-white border border-[#DCE2EA] rounded-lg overflow-hidden hover:border-[#1D4ED8] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <div className="relative aspect-[3/4] bg-[#F1F5F9] overflow-hidden">
              <img
                src={photo.src}
                alt={photo.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F172A]/80 text-white text-[11px] font-medium">
                <ZoomIn className="w-3.5 h-3.5" />
                Открыть
              </span>
            </div>
            <div className="p-3.5">
              <div className="text-sm font-semibold text-[#0F172A]">{photo.title}</div>
              <div className="text-xs text-[#64748B] mt-0.5">{photo.subtitle}</div>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[92vh] bg-white rounded-lg overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-[#DCE2EA]">
              <div>
                <h3 className="text-sm font-semibold text-[#0F172A]">{selected.title}</h3>
                <p className="text-xs text-[#64748B]">{selected.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Закрыть просмотр листа"
                className="p-2 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto bg-[#F1F5F9] p-3 flex justify-center">
              <img
                src={selected.src}
                alt={selected.title}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
