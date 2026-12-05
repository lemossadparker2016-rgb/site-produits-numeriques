import type { RefObject } from "react";

export type PreviewViewport = "desktop" | "tablet" | "mobile";

interface DevicePreviewFrameProps {
  viewport: PreviewViewport;
  onChangeViewport: (vp: PreviewViewport) => void;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  refreshKey: number;
}

const WIDTH_CLASS: Record<PreviewViewport, string> = {
  desktop: "w-[1280px]",
  tablet: "w-[768px]",
  mobile: "w-[375px]",
};

export function DevicePreviewFrame({
  viewport,
  onChangeViewport,
  iframeRef,
  refreshKey,
}: DevicePreviewFrameProps) {
  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <span className="text-xs font-bold uppercase text-slate-600">
          Aperçu brouillon multi-écrans
        </span>
        <div className="flex gap-1.5" role="group" aria-label="Taille d'écran">
          {(
            [
              { id: "desktop", label: "Ordinateur (1280px)" },
              { id: "tablet", label: "Tablette (768px)" },
              { id: "mobile", label: "Mobile (375px)" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => onChangeViewport(btn.id)}
              aria-pressed={viewport === btn.id}
              className={`rounded px-3 py-1.5 text-xs font-semibold ${
                viewport === btn.id
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto bg-slate-100 p-4">
        <div
          className={`mx-auto overflow-hidden rounded border border-slate-300 bg-white shadow-sm transition-all ${WIDTH_CLASS[viewport]}`}
        >
          <iframe
            key={refreshKey}
            ref={iframeRef}
            title="Aperçu en direct de la page d'accueil"
            src="/admin/apercu"
            className="h-[680px] w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
