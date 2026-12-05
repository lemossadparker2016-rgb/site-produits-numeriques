import { useCallback, useEffect, useState } from "react";
import {
  ISO_4217_EXPONENTS,
  type Iso4217CurrencyCode,
  type Product,
} from "@/lib/types/catalog";
import { AdminShell } from "./AdminShell";
import { adminFetchJson, type DraftResponsePayload } from "./apiClient";

interface ProductManagerProps {
  email: string;
  csrfToken: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function ProductManager({ email, csrfToken }: ProductManagerProps) {
  const [state, setState] = useState<DraftResponsePayload | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [featuresText, setFeaturesText] = useState("");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [priceDecimal, setPriceDecimal] = useState("19.00");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await adminFetchJson<DraftResponsePayload>("/api/admin/draft");
    setState(data);
    if (data.draft.products.length > 0 && !selectedId) {
      selectProduct(data.draft.products[0]);
    }
  }, [selectedId]);

  useEffect(() => {
    void load();
  }, [load]);

  function selectProduct(prod: Product) {
    setSelectedId(prod.id);
    setEditing({ ...prod });
    setFeaturesText(prod.features.join("\n"));
    setDeliverablesText(
      prod.deliverables
        .map((d) => `${d.label} | ${d.format} | ${d.details ?? ""}`)
        .join("\n"),
    );
    const exp = ISO_4217_EXPONENTS[prod.currency];
    setPriceDecimal((prod.priceMinorUnits / Math.pow(10, exp)).toFixed(exp));
    setStatusMsg(null);
    setErrorMsg(null);
  }

  function handleCreateNew() {
    if (!state) return;
    const now = new Date().toISOString();
    const defaultCat = state.draft.categories[0]?.id ?? "cat-modeles";
    const defaultCurrency = state.draft.settings.defaultCurrency;
    const newProd: Product = {
      id: `prod-${Date.now().toString(36)}`,
      slug: `nouveau-produit-${Date.now().toString(36)}`,
      categoryId: defaultCat,
      status: "draft",
      title: "Nouveau produit numérique",
      shortDescription: "Résumé clair du produit numérique.",
      descriptionMarkdown:
        "## Description\n\nDécrivez les bénéfices du produit.",
      priceMinorUnits: 1900,
      currency: defaultCurrency,
      features: ["Accès numérique immédiat"],
      deliverables: [{ label: "Pack complet", format: "PDF" }],
      prePurchaseInfo: "Produit numérique dématérialisé.",
      images: [],
      seo: {},
      createdAt: now,
      updatedAt: now,
    };
    selectProduct(newProd);
  }

  async function handleSave(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state || !editing) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const exp = ISO_4217_EXPONENTS[editing.currency];
      const numericPrice = Number.parseFloat(priceDecimal.replace(",", "."));
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        throw new Error("Prix invalide.");
      }
      const priceMinorUnits = Math.round(numericPrice * Math.pow(10, exp));

      const features = featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const deliverables = deliverablesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label, format, details] = line.split("|").map((p) => p.trim());
          return {
            label: label || "Fichier numérique",
            format: format || "PDF",
            ...(details ? { details } : {}),
          };
        });

      const updatedProduct: Product = {
        ...editing,
        slug: slugify(editing.slug || editing.title),
        priceMinorUnits,
        features,
        deliverables,
        chariowPaymentUrl: editing.chariowPaymentUrl?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };

      const exists = state.draft.products.some(
        (p) => p.id === updatedProduct.id,
      );
      const nextProducts = exists
        ? state.draft.products.map((p) =>
            p.id === updatedProduct.id ? updatedProduct : p,
          )
        : [...state.draft.products, updatedProduct];

      await adminFetchJson("/api/admin/products", {
        method: "PUT",
        csrfToken,
        body: {
          expectedRootEtag: state.etag,
          products: nextProducts,
        },
      });
      await load();
      setStatusMsg("Produit enregistré dans le brouillon.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur d'enregistrement.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(productId: string) {
    if (!state) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const nextProducts = state.draft.products.filter(
        (p) => p.id !== productId,
      );
      await adminFetchJson("/api/admin/products", {
        method: "PUT",
        csrfToken,
        body: { expectedRootEtag: state.etag, products: nextProducts },
      });
      setEditing(null);
      setSelectedId(null);
      await load();
      setStatusMsg("Produit supprimé du brouillon.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur suppression.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Gestion des produits"
      email={email}
      csrfToken={csrfToken}
      currentPath="/admin/produits"
    >
      {state && (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Produits ({state.draft.products.length})
              </h2>
              <button
                type="button"
                onClick={handleCreateNew}
                className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                + Nouveau
              </button>
            </div>
            <ul className="space-y-2">
              {state.draft.products.map((prod) => (
                <li key={prod.id}>
                  <button
                    type="button"
                    onClick={() => selectProduct(prod)}
                    className={`w-full rounded border p-3 text-left text-xs ${
                      selectedId === prod.id
                        ? "border-sky-600 bg-sky-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <p className="font-semibold text-slate-900">{prod.title}</p>
                    <p className="mt-1 text-slate-500">
                      Statut :{" "}
                      <strong>
                        {prod.status === "published" ? "Publié" : "Brouillon"}
                      </strong>
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
            {editing ? (
              <form onSubmit={handleSave} className="space-y-4">
                {statusMsg && (
                  <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-900">
                    {statusMsg}
                  </p>
                )}
                {errorMsg && (
                  <p className="rounded bg-rose-50 p-3 text-sm text-rose-900">
                    {errorMsg}
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold">
                      Titre du produit
                    </label>
                    <input
                      type="text"
                      required
                      value={editing.title}
                      onChange={(e) =>
                        setEditing({ ...editing, title: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Slug URL
                    </label>
                    <input
                      type="text"
                      required
                      value={editing.slug}
                      onChange={(e) =>
                        setEditing({ ...editing, slug: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold">
                      Catégorie
                    </label>
                    <select
                      value={editing.categoryId}
                      onChange={(e) =>
                        setEditing({ ...editing, categoryId: e.target.value })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      {state.draft.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">Prix</label>
                    <input
                      type="text"
                      value={priceDecimal}
                      onChange={(e) => setPriceDecimal(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Devise
                    </label>
                    <select
                      value={editing.currency}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          currency: e.target.value as Iso4217CurrencyCode,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      {(state.chariowStatus?.currencies ?? ["EUR"]).map(
                        (cur) => (
                          <option key={cur} value={cur}>
                            {cur}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold">
                      Statut de fiche
                    </label>
                    <select
                      value={editing.status}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          status: e.target.value as "draft" | "published",
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="draft">Brouillon</option>
                      <option value="published">
                        Publié (lien Chariow requis)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Lien officiel de paiement Chariow (HTTPS)
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={editing.chariowPaymentUrl ?? ""}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          chariowPaymentUrl: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Hébergez le fichier PDF privé de votre ebook sur Chariow
                      (jamais ici ni dans Git), puis collez le lien Chariow.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold">
                    Accroche courte
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.shortDescription}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        shortDescription: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold">
                    Description détaillée (Markdown)
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={editing.descriptionMarkdown}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        descriptionMarkdown: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold">
                      Caractéristiques clés (1 par ligne)
                    </label>
                    <textarea
                      rows={4}
                      value={featuresText}
                      onChange={(e) => setFeaturesText(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold">
                      Formats & contenus livrés (Libellé | Format | Détail)
                    </label>
                    <textarea
                      rows={4}
                      value={deliverablesText}
                      onChange={(e) => setDeliverablesText(e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold">
                    Informations utiles avant l'achat
                  </label>
                  <textarea
                    rows={2}
                    value={editing.prePurchaseInfo}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        prePurchaseInfo: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold">
                    Visuel principal (Médiathèque)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Importez d'abord l'image de couverture dans{" "}
                    <a href="/admin/medias" className="underline">
                      Médiathèque
                    </a>
                    , puis sélectionnez-la ici.
                  </p>
                  <select
                    value={editing.images[0]?.mediaId ?? ""}
                    onChange={(e) => {
                      const mediaId = e.target.value;
                      if (!mediaId) {
                        setEditing({ ...editing, images: [] });
                      } else {
                        const asset = state.draft.mediaRegistry.find(
                          (m) => m.id === mediaId,
                        );
                        setEditing({
                          ...editing,
                          images: [
                            {
                              mediaId,
                              alt: asset?.alt ?? editing.title,
                              order: 0,
                            },
                          ],
                        });
                      }
                    }}
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Aucun visuel</option>
                    {state.draft.mediaRegistry.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.filename} ({asset.width}x{asset.height})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap justify-between gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => handleDelete(editing.id)}
                    disabled={saving}
                    className="rounded border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Supprimer ce produit
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {saving ? "Enregistrement..." : "Enregistrer le brouillon"}
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm text-slate-600">
                Sélectionnez un produit ou créez-en un nouveau.
              </p>
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
