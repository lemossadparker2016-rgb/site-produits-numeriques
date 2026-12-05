import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { verifyAdminCredentials } from "@/lib/auth/password";
import { validateChariowPaymentUrl } from "@/lib/chariow/links";
import {
  inspectImageBinary,
  MediaValidationError,
} from "@/lib/media/inspector";
import { openProjectStore } from "@/lib/storage/blobs";
import {
  getDraftState,
  getPublishedState,
  publishDraft,
  resolveAuthorizedMediaAsset,
  saveDraft,
} from "@/lib/storage/repository";
import { formatMinorPrice } from "@/lib/validation/schemas";
import { hashAdminPassword } from "../scripts/generate-admin-hash.mjs";

function makeCoverPng(width = 800, height = 1000): Uint8Array {
  const buf = new Uint8Array(32);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, 13, false);
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

describe("Parcours de mise en vente du premier ebook", () => {
  let tempBlobsDir = "";
  const prevDomains = process.env.CHARIOW_ALLOWED_DOMAINS;
  const prevCurrencies = process.env.ENABLED_CHARIOW_CURRENCIES;

  beforeEach(() => {
    tempBlobsDir = mkdtempSync(join(tmpdir(), "spn-ebook-test-"));
    process.env.SPN_LOCAL_BLOBS_DIR = tempBlobsDir;
    process.env.BLOBS_ENV_SCOPE = "dev";
    process.env.BLOBS_REGION = "eu-central-1";
    process.env.ENABLED_CHARIOW_CURRENCIES = "EUR";
    process.env.CHARIOW_ALLOWED_DOMAINS = "pay.chariow.com";
  });

  afterEach(() => {
    delete process.env.SPN_LOCAL_BLOBS_DIR;
    if (prevDomains === undefined) delete process.env.CHARIOW_ALLOWED_DOMAINS;
    else process.env.CHARIOW_ALLOWED_DOMAINS = prevDomains;
    if (prevCurrencies === undefined)
      delete process.env.ENABLED_CHARIOW_CURRENCIES;
    else process.env.ENABLED_CHARIOW_CURRENCIES = prevCurrencies;
    rmSync(tempBlobsDir, { recursive: true, force: true });
  });

  it("génère un hash scrypt admin compatible et refuse les mots de passe < 16 caractères", async () => {
    expect(() => hashAdminPassword("trop-court")).toThrow();

    const hash = hashAdminPassword("EbookBoutiqueMotDePasse2026!");
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(
      await verifyAdminCredentials(
        "owner@boutique.fr",
        "EbookBoutiqueMotDePasse2026!",
        {
          configuredEmail: "owner@boutique.fr",
          configuredPasswordHash: hash,
          failureDelayMs: 0,
        },
      ),
    ).toBe(true);
  });

  it("refuse qu'un fichier PDF privé soit déposé dans la médiathèque publique", () => {
    const pdfBytes = new TextEncoder().encode(
      "%PDF-1.7\n1 0 obj\n<<>>\nendobj",
    );
    expect(() => inspectImageBinary(pdfBytes, "ebook-pdf")).toThrow(
      MediaValidationError,
    );
  });

  it("publie un premier ebook complet (couverture, prix, livrable PDF, lien Chariow) et l'expose côté boutique", async () => {
    // 1. Upload de la couverture publique
    const coverBytes = makeCoverPng(800, 1000);
    const inspected = inspectImageBinary(coverBytes, "cov-ebook-1");
    const mediaStore = openProjectStore("shop-media", {
      consistency: "strong",
    });
    await mediaStore.set(inspected.blobKey!, coverBytes, { onlyIfNew: true });

    const coverAsset = {
      id: "cov-ebook-1",
      blobKey: inspected.blobKey!,
      sha256: inspected.sha256,
      filename: "couverture-ebook.png",
      extension: inspected.extension,
      mimeType: inspected.mimeType,
      width: inspected.width,
      height: inspected.height,
      sizeBytes: inspected.sizeBytes,
      alt: "Couverture du premier ebook",
      createdAt: new Date().toISOString(),
    };

    // 2. Ajout de la fiche ebook en brouillon puis publication
    const initial = await getDraftState();
    const now = new Date().toISOString();
    const ebookProduct = {
      id: "prod-ebook-1",
      slug: "mon-premier-ebook",
      categoryId: initial.draft.categories[0].id,
      status: "published" as const,
      title: "Mon premier ebook pratique",
      shortDescription: "Guide PDF complet prêt à télécharger après paiement.",
      descriptionMarkdown: "## Sommaire\n\n- Chapitre 1\n- Chapitre 2",
      priceMinorUnits: 1900,
      currency: "EUR" as const,
      features: ["Lecture immédiate sur tout écran", "Mises à jour incluses"],
      deliverables: [
        {
          label: "Ebook complet",
          format: "PDF",
          details: "Livraison numérique immédiate assurée par Chariow",
        },
      ],
      prePurchaseInfo:
        "Document numérique au format PDF (lecteur PDF standard).",
      images: [
        {
          mediaId: "cov-ebook-1",
          alt: "Couverture du premier ebook",
          order: 0,
        },
      ],
      chariowPaymentUrl: "https://pay.chariow.com/mon-premier-ebook",
      seo: {},
      createdAt: now,
      updatedAt: now,
    };

    const saved = await saveDraft(
      {
        ...initial.draft,
        mediaRegistry: [coverAsset],
        products: [ebookProduct],
      },
      initial.etag,
    );

    const published = await publishDraft(saved.etag, "dev-alias");
    expect(published.manifest.publishedVersionId).toBeTruthy();

    // 3. Vérification de l'état publié servi aux acheteurs
    const publicState = await getPublishedState();
    const liveEbook = publicState.snapshot.products.find(
      (p) => p.slug === "mon-premier-ebook" && p.status === "published",
    );
    expect(liveEbook).toBeDefined();
    expect(
      formatMinorPrice(liveEbook!.priceMinorUnits, liveEbook!.currency),
    ).toMatch(/19,00\s*€/);
    expect(liveEbook!.deliverables[0].format).toBe("PDF");
    expect(
      validateChariowPaymentUrl(liveEbook!.chariowPaymentUrl!, [
        "pay.chariow.com",
      ]).ok,
    ).toBe(true);

    const resolvedCover = await resolveAuthorizedMediaAsset(
      "cov-ebook-1",
      inspected.sha256,
      false,
    );
    expect(resolvedCover?.blobKey).toBe(inspected.blobKey);
  });
});
