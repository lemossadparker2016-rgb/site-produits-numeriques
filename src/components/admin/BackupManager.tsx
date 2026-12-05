import { useState } from "react";
import type { RestoreJobState } from "@/lib/types/storage";
import { adminFetchJson } from "./apiClient";

interface BackupManagerProps {
  csrfToken: string;
  onRestored: () => Promise<void>;
}

const PART_SIZE = 2.5 * 1024 * 1024;

async function sha256HexClient(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function BackupManager({ csrfToken, onRestored }: BackupManagerProps) {
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleExport() {
    setBusy(true);
    setStatus(null);
    setErr(null);
    try {
      const response = await fetch("/api/admin/backup/export", {
        credentials: "same-origin",
      });
      if (!response.ok) {
        throw new Error(`Erreur export HTTP ${response.status}`);
      }
      const contentType = response.headers.get("content-type") ?? "";
      if (contentType.includes("application/zip")) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `sauvegarde-boutique-${new Date().toISOString().slice(0, 10)}.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setStatus("Archive ZIP complète téléchargée.");
        return;
      }

      // Export fractionné si > 4 Mo
      const meta = (await response.json()) as { totalParts: number };
      const chunks: ArrayBuffer[] = [];
      for (let i = 0; i < meta.totalParts; i += 1) {
        const partRes = await fetch(`/api/admin/backup/export-part?part=${i}`, {
          credentials: "same-origin",
        });
        if (!partRes.ok) {
          throw new Error(`Erreur partie ${i}`);
        }
        chunks.push(await partRes.arrayBuffer());
      }
      const fullBlob = new Blob(chunks, { type: "application/zip" });
      const url = URL.createObjectURL(fullBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sauvegarde-boutique-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus("Archive ZIP fractionnée téléchargée.");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Erreur export.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!archiveFile) return;
    setBusy(true);
    setStatus("Initialisation de la restauration...");
    setErr(null);

    try {
      const totalBytes = archiveFile.size;
      const expectedParts = Math.max(1, Math.ceil(totalBytes / PART_SIZE));
      const job = await adminFetchJson<RestoreJobState>(
        "/api/admin/backup/restore-init",
        {
          method: "POST",
          csrfToken,
          body: { expectedParts, totalBytes },
        },
      );

      for (let i = 0; i < expectedParts; i += 1) {
        setStatus(`Envoi de la partie ${i + 1}/${expectedParts}...`);
        const start = i * PART_SIZE;
        const end = Math.min(totalBytes, start + PART_SIZE);
        const slice = archiveFile.slice(start, end);
        const buf = await slice.arrayBuffer();
        const sha = await sha256HexClient(buf);
        const fd = new FormData();
        fd.append("jobId", job.jobId);
        fd.append("partIndex", String(i));
        fd.append("sha256", sha);
        fd.append("chunk", slice);
        await adminFetchJson("/api/admin/backup/restore-part", {
          method: "POST",
          csrfToken,
          body: fd,
        });
      }

      let currentJob: RestoreJobState = job;
      do {
        setStatus("Vérification et préparation des lots...");
        currentJob = await adminFetchJson<RestoreJobState>(
          "/api/admin/backup/restore-step",
          {
            method: "POST",
            csrfToken,
            body: { jobId: job.jobId, batchSize: 25 },
          },
        );
      } while (currentJob.status === "staging");

      setStatus("Activation atomique et purge CDN...");
      const committed = await adminFetchJson<RestoreJobState>(
        "/api/admin/backup/restore-commit",
        {
          method: "POST",
          csrfToken,
          body: { jobId: job.jobId },
        },
      );

      await onRestored();
      setStatus(
        committed.cdnPurgeStatus === "failed"
          ? `Restauration activée (statut=${committed.status}), mais la purge CDN a échoué (${committed.cdnPurgeError ?? ""}).`
          : `Restauration terminée (statut=${committed.status}).`,
      );
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Échec restauration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Sauvegarde et restauration complète
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Exporte le manifeste, les brouillons, les instantanés et les images
          publiques (aucun secret inclus). Conservez vos archives hors Git.
        </p>
      </div>

      {status && (
        <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-900">
          {status}
        </p>
      )}
      {err && (
        <p className="rounded bg-rose-50 p-3 text-sm text-rose-900">{err}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleExport}
          disabled={busy}
          className="rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Télécharger la sauvegarde complète (.zip)
        </button>
      </div>

      <form
        onSubmit={handleRestore}
        className="border-t border-slate-200 pt-4 space-y-3"
      >
        <label className="block text-xs font-semibold text-slate-800">
          Restaurer une sauvegarde (.zip)
        </label>
        <input
          type="file"
          accept=".zip,application/zip"
          onChange={(e) => setArchiveFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs"
        />
        <button
          type="submit"
          disabled={busy || !archiveFile}
          className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
        >
          Lancer la restauration sécurisée
        </button>
      </form>
    </section>
  );
}
