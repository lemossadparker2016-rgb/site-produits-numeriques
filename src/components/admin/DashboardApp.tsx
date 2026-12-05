import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";
import { AdminStatusBadge } from "./AdminStatusBadge";
import {
  AdminApiError,
  adminFetchJson,
  type DraftResponsePayload,
} from "./apiClient";

interface DashboardAppProps {
  email: string;
  csrfToken: string;
}

export function DashboardApp({ email, csrfToken }: DashboardAppProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "ok" | "warn" | "error";
    text: string;
    details?: string[];
  } | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const data =
        await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
      setState(data);
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Chargement impossible.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  async function handlePublish() {
    if (!state) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetchJson<{
        manifest: DraftResponsePayload["manifest"];
        etag: string;
        published: DraftResponsePayload["published"];
        cdnPurge: { ok: true } | { ok: false; error: string };
      }>("/api/admin/publish", {
        method: "POST",
        csrfToken,
        body: { expectedRootEtag: state.etag },
      });
      await loadState();
      if (res.cdnPurge.ok) {
        setNotice({
          type: "ok",
          text: "Publication enregistrée et cache CDN invalidé avec succès.",
        });
      } else {
        setNotice({
          type: "warn",
          text: `Publication enregistrée dans Blobs, mais la purge CDN a échoué (${res.cdnPurge.error}). Utilisez "Relancer la purge CDN" ci-dessous.`,
        });
      }
    } catch (err) {
      const apiErr = err instanceof AdminApiError ? err : null;
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Échec de publication.",
        details: apiErr?.details,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handlePurgeRetry() {
    setBusy(true);
    try {
      await adminFetchJson<{ ok: boolean }>("/api/admin/purge-cdn", {
        method: "POST",
        csrfToken,
      });
      setNotice({ type: "ok", text: "Purge CDN relancée avec succès." });
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Échec lors de la relance purge CDN.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback(snapshotId: string) {
    if (!state) return;
    setBusy(true);
    setNotice(null);
    try {
      await adminFetchJson("/api/admin/rollback", {
        method: "POST",
        csrfToken,
        body: { expectedRootEtag: state.etag, snapshotId },
      });
      await loadState();
      setNotice({
        type: "ok",
        text: `Version publiée restaurée sur l'instantané ${snapshotId}.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Échec du rollback.",
      });
    } finally {
      setBusy(false);
    }
  }

  const publishedCount =
    state?.draft.products.filter((p) => p.status === "published").length ?? 0;
  const draftCount =
    state?.draft.products.filter((p) => p.status === "draft").length ?? 0;
  const hasUnpublishedChanges = Boolean(
    state &&
    state.manifest.draftChecksumSha256 !==
      state.manifest.publishedChecksumSha256,
  );

  return (
    <AdminShell
      title="Tableau de bord"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <AdminStatusBadge />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePurgeRetry}
            disabled={busy || loading}
            className="min-h-[42px] rounded border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            Relancer la purge CDN
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={busy || loading}
            className="min-h-[42px] rounded bg-sky-700 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
          >
            {busy ? "Publication..." : "Publier le brouillon"}
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`mb-6 rounded border p-4 text-sm ${
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : notice.type === "warn"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          <p className="font-semibold">{notice.text}</p>
          {notice.details && notice.details.length > 0 && (
            <ul className="mt-2 list-disc ps-5 text-xs">
              {notice.details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Chargement des données...</p>
      ) : (
        state && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Produits publiés
                </p>
                <p className="mt-2 text-3xl font-bold">{publishedCount}</p>
                <p className="mt-1 text-xs text-slate-500">
                  + {draftCount} brouillon(s)
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Catégories actives
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {state.draft.categories.filter((c) => c.isActive).length}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Médias enregistrés
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {state.draft.mediaRegistry.length}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  État Chariow (Palier 1)
                </p>
                <p className="mt-2 text-sm font-semibold">
                  {state.chariowStatus?.domainsExplicitlyConfigured
                    ? `Domaines : ${state.chariowStatus.allowedDomains.join(", ")}`
                    : "CHARIOW_ALLOWED_DOMAINS non configuré"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Devises : {state.chariowStatus?.currencies.join(", ")}
                </p>
              </div>
            </div>

            {hasUnpublishedChanges && (
              <div className="rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                Des modifications en brouillon ne sont pas encore publiées sur
                le site public.
              </div>
            )}

            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-900">
                Historique des instantanés publiés (rollback 1 clic)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Version publiée active :{" "}
                <code>{state.manifest.publishedVersionId}</code>
              </p>
              <ul className="mt-4 divide-y divide-slate-100">
                {state.manifest.retainedSnapshotIds.map((snapId) => {
                  const isCurrent =
                    snapId === state.manifest.publishedVersionId;
                  return (
                    <li
                      key={snapId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <span className="font-mono text-xs">{snapId}</span>
                      {isCurrent ? (
                        <span className="rounded bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          Publié actuellement
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRollback(snapId)}
                          disabled={busy}
                          className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold hover:bg-slate-50"
                        >
                          Restaurer cet instantané
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )
      )}
    </AdminShell>
  );
}
