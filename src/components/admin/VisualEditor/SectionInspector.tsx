import type { SectionConfig } from "@/lib/types/theme";

interface SectionInspectorProps {
  sections: SectionConfig[];
  onChange: (next: SectionConfig[]) => void;
}

export function SectionInspector({
  sections,
  onChange,
}: SectionInspectorProps) {
  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  }

  function updateSection(index: number, nextSection: SectionConfig) {
    const copy = [...sections];
    copy[index] = nextSection;
    onChange(copy);
  }

  return (
    <div className="space-y-3">
      {sections.map((section, idx) => (
        <div
          key={section.id}
          className="rounded border border-slate-200 bg-slate-50 p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-800">
              {section.type}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => moveSection(idx, -1)}
                disabled={idx === 0}
                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs disabled:opacity-40"
                aria-label="Monter la section"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveSection(idx, 1)}
                disabled={idx === sections.length - 1}
                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs disabled:opacity-40"
                aria-label="Descendre la section"
              >
                ↓
              </button>
              <label className="ml-2 inline-flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={section.visible}
                  onChange={(e) =>
                    updateSection(idx, {
                      ...section,
                      visible: e.target.checked,
                    })
                  }
                />
                Visible
              </label>
            </div>
          </div>

          {"heading" in section.settings && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Titre
              </label>
              <input
                type="text"
                value={section.settings.heading}
                onChange={(e) =>
                  updateSection(idx, {
                    ...section,
                    settings: {
                      ...section.settings,
                      heading: e.target.value,
                    },
                  } as SectionConfig)
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          )}

          {section.type === "hero" && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Sous-titre
              </label>
              <textarea
                rows={2}
                value={section.settings.subheading}
                onChange={(e) =>
                  updateSection(idx, {
                    ...section,
                    settings: {
                      ...section.settings,
                      subheading: e.target.value,
                    },
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          )}

          {section.type === "featured_products" && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Disposition
              </label>
              <select
                value={section.variant}
                onChange={(e) =>
                  updateSection(idx, {
                    ...section,
                    variant: e.target.value as
                      "columns-2" | "columns-3" | "columns-4",
                  })
                }
                className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              >
                <option value="columns-2">2 colonnes</option>
                <option value="columns-3">3 colonnes</option>
                <option value="columns-4">4 colonnes</option>
              </select>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
