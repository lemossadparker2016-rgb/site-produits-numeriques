import { useCallback, useEffect, useState } from "react";
import type { EditorialPage, EditorialPageSlug } from "@/lib/types/editorial";
import { AdminShell } from "./AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "./apiClient";

interface PageEditorProps {
  email: string;
  csrfToken: string;
}

const PAGE_LABELS: Record<EditorialPageSlug, string> = {
  "a-propos": "À propos",
  contact: "Contact",
  faq: "FAQ",
  "mentions-legales": "Mentions légales",
  "politique-de-confidentialite": "Politique de confidentialité",
  cgv: "Conditions Générales de Vente (CGV)",
};

export function PageEditor({ email, csrfToken }: PageEditorProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [slug, setSlug] = useState<EditorialPageSlug>("a-propos");
  const [pages, setPages] = useState<Record<
    EditorialPageSlug,
    EditorialPage
  > | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
    setPages(data.draft.pages);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = pages?.[slug];

  function updateCurrent(patch: Partial<EditorialPage>) {
    if (!pages || !current) return;
    setPages({
      ...pages,
      [slug]: {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  async function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state || !pages) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await adminFetchJson("/api/admin/pages", {
        method: "PUT",
        csrfToken,
        body: { expectedRootEtag: state.etag, pages },
      });
      await load();
      setMsg("Contenus éditoriaux enregistrés dans le brouillon.");
    } catch (error) {
      setErr(
        error instanceof Error ? error.message : "Erreur d'enregistrement.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Pages publiques & Mentions légales"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/pages"
    >
      {pages && current && (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-3">
            <ul className="space-y-1.5">
              {(Object.keys(PAGE_LABELS) as EditorialPageSlug[]).map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => {
                      setSlug(key);
                      setMsg(null);
                    }}
                    className={`w-full rounded px-3 py-2 text-left text-xs font-semibold ${
                      slug === key
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {PAGE_LABELS[key]}
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <form
            onSubmit={save}
            className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-9"
          >
            {msg && (
              <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-900">
                {msg}
              </p>
            )}
            {err && (
              <p className="rounded bg-rose-50 p-3 text-sm text-rose-900">
                {err}
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold">
                Titre de la page
              </label>
              <input
                type="text"
                required
                value={current.title}
                onChange={(e) => updateCurrent({ title: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">
                Contenu principal (Markdown assaini)
              </label>
              <textarea
                rows={12}
                required
                value={current.bodyMarkdown}
                onChange={(e) =>
                  updateCurrent({ bodyMarkdown: e.target.value })
                }
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            {slug === "faq" && (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">
                    Questions / Réponses FAQ
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent({
                        faqItems: [
                          ...(current.faqItems ?? []),
                          {
                            question: "Nouvelle question",
                            answerMarkdown: "Réponse détaillée.",
                          },
                        ],
                      })
                    }
                    className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold"
                  >
                    + Ajouter
                  </button>
                </div>
                {(current.faqItems ?? []).map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-slate-200 p-3 space-y-2"
                  >
                    <input
                      type="text"
                      value={item.question}
                      onChange={(e) => {
                        const next = [...(current.faqItems ?? [])];
                        next[idx] = { ...item, question: e.target.value };
                        updateCurrent({ faqItems: next });
                      }}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={item.answerMarkdown}
                      onChange={(e) => {
                        const next = [...(current.faqItems ?? [])];
                        next[idx] = { ...item, answerMarkdown: e.target.value };
                        updateCurrent({ faqItems: next });
                      }}
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded bg-slate-900 px-5 py-2 text-xs font-semibold text-white"
              >
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
