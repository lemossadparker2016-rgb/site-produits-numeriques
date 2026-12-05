import { useCallback, useEffect, useRef, useState } from "react";
import type { PageLayout, ThemeConfig } from "@/lib/types/theme";
import { AdminShell } from "../AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "../apiClient";
import { DevicePreviewFrame, type PreviewViewport } from "./DevicePreviewFrame";
import { SectionInspector } from "./SectionInspector";

interface VisualEditorAppProps {
  email: string;
  csrfToken: string;
}

export function VisualEditorApp({ email, csrfToken }: VisualEditorAppProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [theme, setTheme] = useState<ThemeConfig | null>(null);
  const [homeLayout, setHomeLayout] = useState<PageLayout | null>(null);
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [refreshKey, setRefreshKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
    setTheme(data.draft.theme);
    setHomeLayout(data.draft.homeLayout);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Envoi sécurisé de l'aperçu instantané des variables CSS vers /admin/apercu
  useEffect(() => {
    if (!theme || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: "spn:theme-preview", theme },
      window.location.origin,
    );
  }, [theme]);

  async function handleSaveDraft() {
    if (!state || !theme || !homeLayout) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await adminFetchJson("/api/admin/draft", {
        method: "PUT",
        csrfToken,
        body: {
          expectedRootEtag: state.etag,
          draft: {
            ...state.draft,
            theme: { ...theme, updatedAt: new Date().toISOString() },
            homeLayout: { ...homeLayout, updatedAt: new Date().toISOString() },
          },
        },
      });
      await load();
      setRefreshKey((k) => k + 1);
      setMsg("Apparence et sections enregistrées dans le brouillon.");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Erreur de sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Éditeur visuel structuré (Modèle A)"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/editeur"
    >
      {theme && homeLayout && (
        <div className="grid gap-6 xl:grid-cols-12">
          <aside className="space-y-6 rounded-lg border border-slate-200 bg-white p-5 xl:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Thème & Couleurs</h2>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving}
                className="rounded bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
              >
                {saving ? "Enregistrement..." : "Enregistrer brouillon"}
              </button>
            </div>

            {msg && (
              <p className="rounded bg-emerald-50 p-2.5 text-xs text-emerald-900">
                {msg}
              </p>
            )}
            {err && (
              <p className="rounded bg-rose-50 p-2.5 text-xs text-rose-900">
                {err}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["background", "Arrière-plan"],
                  ["surface", "Cartes / Surface"],
                  ["text", "Texte principal"],
                  ["primary", "Bouton principal"],
                  ["primaryText", "Texte bouton"],
                  ["accent", "Couleur accent"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-xs font-semibold">
                  <span>{label}</span>
                  <input
                    type="color"
                    value={theme.colors[key]}
                    onChange={(e) =>
                      setTheme({
                        ...theme,
                        colors: { ...theme.colors, [key]: e.target.value },
                      })
                    }
                    className="mt-1 block h-9 w-full cursor-pointer rounded border border-slate-300"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold">Arrondis</label>
                <select
                  value={theme.layout.borderRadius}
                  onChange={(e) =>
                    setTheme({
                      ...theme,
                      layout: {
                        ...theme.layout,
                        borderRadius: e.target.value as
                          "none" | "sm" | "md" | "lg",
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                >
                  <option value="none">Aucun</option>
                  <option value="sm">Léger</option>
                  <option value="md">Moyen</option>
                  <option value="lg">Prononcé</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Espacement
                </label>
                <select
                  value={theme.layout.sectionSpacing}
                  onChange={(e) =>
                    setTheme({
                      ...theme,
                      layout: {
                        ...theme.layout,
                        sectionSpacing: e.target.value as
                          "compact" | "normal" | "airy",
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                >
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="airy">Aéré</option>
                </select>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4">
              <h2 className="mb-3 text-sm font-bold">
                Sections de la page d'accueil
              </h2>
              <SectionInspector
                sections={homeLayout.sections}
                onChange={(sections) =>
                  setHomeLayout({ ...homeLayout, sections })
                }
              />
            </div>
          </aside>

          <div className="xl:col-span-8">
            <DevicePreviewFrame
              viewport={viewport}
              onChangeViewport={setViewport}
              iframeRef={iframeRef}
              refreshKey={refreshKey}
            />
          </div>
        </div>
      )}
    </AdminShell>
  );
}
