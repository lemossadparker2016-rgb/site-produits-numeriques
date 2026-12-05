import { useCallback, useEffect, useState } from "react";
import type { Iso4217CurrencyCode } from "@/lib/types/catalog";
import type { SiteSettings } from "@/lib/types/editorial";
import { AdminShell } from "./AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "./apiClient";
import { BackupManager } from "./BackupManager";

interface SettingsManagerProps {
  email: string;
  csrfToken: string;
}

export function SettingsManager({ email, csrfToken }: SettingsManagerProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
    setSettings(data.draft.settings);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state || !settings) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await adminFetchJson("/api/admin/settings", {
        method: "PUT",
        csrfToken,
        body: {
          expectedRootEtag: state.etag,
          settings: { ...settings, updatedAt: new Date().toISOString() },
        },
      });
      await load();
      setMsg("Paramètres généraux enregistrés dans le brouillon.");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Erreur de sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Paramètres généraux & Sauvegardes"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/parametres"
    >
      <div className="space-y-8">
        {settings && state && (
          <form
            onSubmit={save}
            className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">
              Identité de la boutique & SEO global
            </h2>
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">
                  Nom commercial
                </label>
                <input
                  type="text"
                  required
                  value={settings.brandName}
                  onChange={(e) =>
                    setSettings({ ...settings, brandName: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  E-mail de contact public
                </label>
                <input
                  type="email"
                  required
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contactEmail: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">Slogan</label>
              <input
                type="text"
                required
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">
                  Devise par défaut
                </label>
                <select
                  value={settings.defaultCurrency}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultCurrency: e.target.value as Iso4217CurrencyCode,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  {(state.chariowStatus?.currencies ?? ["EUR"]).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Logo (Médiathèque)
                </label>
                <select
                  value={settings.logoMediaId ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      logoMediaId: e.target.value || undefined,
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Initiales automatiques</option>
                  {state.draft.mediaRegistry.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.filename}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">
                  Suffixe titre SEO
                </label>
                <input
                  type="text"
                  required
                  value={settings.defaultSeo.titleSuffix}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultSeo: {
                        ...settings.defaultSeo,
                        titleSuffix: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Meta description par défaut
                </label>
                <input
                  type="text"
                  required
                  value={settings.defaultSeo.description}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultSeo: {
                        ...settings.defaultSeo,
                        description: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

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
        )}

        <BackupManager csrfToken={csrfToken} onRestored={load} />
      </div>
    </AdminShell>
  );
}
