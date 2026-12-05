import { useCallback, useEffect, useState } from "react";
import type { Category } from "@/lib/types/catalog";
import { AdminShell } from "./AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "./apiClient";

interface CategoryManagerProps {
  email: string;
  csrfToken: string;
}

export function CategoryManager({ email, csrfToken }: CategoryManagerProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
    setCategories(data.draft.categories);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function addCategory() {
    const idx = categories.length + 1;
    setCategories([
      ...categories,
      {
        id: `cat-${Date.now().toString(36)}`,
        slug: `categorie-${idx}-${Date.now().toString(36)}`,
        name: `Nouvelle catégorie ${idx}`,
        description: "Description de la catégorie.",
        displayOrder: idx,
        isActive: true,
        seo: {},
        updatedAt: new Date().toISOString(),
      },
    ]);
  }

  async function saveAll(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await adminFetchJson("/api/admin/categories", {
        method: "PUT",
        csrfToken,
        body: { expectedRootEtag: state.etag, categories },
      });
      await load();
      setMsg("Catégories enregistrées dans le brouillon.");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Erreur de sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Gestion des catégories"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/categories"
    >
      <form onSubmit={saveAll} className="space-y-4">
        <div className="flex justify-between">
          <button
            type="button"
            onClick={addCategory}
            className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold"
          >
            + Ajouter une catégorie
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-slate-900 px-5 py-2 text-xs font-semibold text-white"
          >
            {saving ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
        {msg && (
          <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-900">
            {msg}
          </p>
        )}
        {err && (
          <p className="rounded bg-rose-50 p-3 text-sm text-rose-900">{err}</p>
        )}

        <div className="space-y-4">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="rounded-lg border border-slate-200 bg-white p-5"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold">Nom</label>
                  <input
                    type="text"
                    required
                    value={cat.name}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, name: e.target.value };
                      setCategories(next);
                    }}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Slug</label>
                  <input
                    type="text"
                    required
                    value={cat.slug}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, slug: e.target.value };
                      setCategories(next);
                    }}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={cat.isActive}
                      onChange={(e) => {
                        const next = [...categories];
                        next[idx] = { ...cat, isActive: e.target.checked };
                        setCategories(next);
                      }}
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCategories(categories.filter((c) => c.id !== cat.id))
                    }
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Retirer
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <label className="block text-xs font-semibold">
                  Description
                </label>
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) => {
                    const next = [...categories];
                    next[idx] = { ...cat, description: e.target.value };
                    setCategories(next);
                  }}
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      </form>
    </AdminShell>
  );
}
