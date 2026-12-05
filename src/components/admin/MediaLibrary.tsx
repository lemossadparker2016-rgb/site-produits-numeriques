import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "./AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "./apiClient";

interface MediaLibraryProps {
  email: string;
  csrfToken: string;
}

export function MediaLibrary({ email, csrfToken }: MediaLibraryProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [alt, setAlt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUpload(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state || !file) return;
    setUploading(true);
    setMsg(null);
    setErr(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", alt.trim());
      fd.append("expectedRootEtag", state.etag);

      await adminFetchJson("/api/admin/media", {
        method: "POST",
        csrfToken,
        body: fd,
      });
      setAlt("");
      setFile(null);
      await load();
      setMsg("Image publique importée avec empreinte SHA-256 immuable.");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Échec de l'import.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(mediaId: string, sha256: string) {
    if (!state) return;
    setMsg(null);
    setErr(null);
    try {
      const res = await adminFetchJson<{ retainedForSnapshots?: boolean }>(
        "/api/admin/media",
        {
          method: "DELETE",
          csrfToken,
          body: { expectedRootEtag: state.etag, mediaId, sha256 },
        },
      );
      await load();
      setMsg(
        res.retainedForSnapshots
          ? "Média retiré du brouillon (binaire conservé pour l'intégrité des instantanés publiés)."
          : "Média supprimé.",
      );
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Erreur suppression.");
    }
  }

  return (
    <AdminShell
      title="Médiathèque publique"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/medias"
    >
      <div className="space-y-6">
        <form
          onSubmit={handleUpload}
          className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-bold">
            Importer une image publique (WebP, AVIF, PNG, JPEG — max 2 Mo, 2560
            px)
          </h2>
          <p className="text-xs text-slate-600">
            Ne déposez ici que des visuels de vitrine publics. Aucun produit
            numérique livrable privé ne doit être importé dans la médiathèque.
          </p>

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
                Fichier image
              </label>
              <input
                type="file"
                required
                accept="image/webp,image/avif,image/png,image/jpeg"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="mt-1 w-full text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">
                Texte alternatif (accessibilité)
              </label>
              <input
                type="text"
                required
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Ex. Aperçu couverture du guide"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading || !file}
            className="rounded bg-slate-900 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {uploading ? "Importation..." : "Importer l'image"}
          </button>
        </form>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state?.draft.mediaRegistry.map((asset) => (
            <div
              key={`${asset.id}-${asset.sha256}`}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <img
                src={`/media/${asset.id}?v=${asset.sha256}&preview=1`}
                alt={asset.alt}
                width={asset.width}
                height={asset.height}
                className="aspect-[16/10] w-full rounded object-cover bg-slate-100"
              />
              <p className="mt-3 text-xs font-semibold text-slate-900">
                {asset.filename}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {asset.width}×{asset.height} px ·{" "}
                {Math.round(asset.sizeBytes / 1024)} Ko · {asset.mimeType}
              </p>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDelete(asset.id, asset.sha256)}
                  className="text-xs font-semibold text-rose-700 hover:underline"
                >
                  Retirer
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </AdminShell>
  );
}
