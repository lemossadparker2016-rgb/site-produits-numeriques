import { z } from "zod";
import {
  getAllowedChariowDomains,
  getEnabledChariowCurrencies,
  validateChariowPaymentUrl,
} from "@/lib/chariow/links";
import {
  ALLOWED_MEDIA_EXTENSIONS,
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_DIMENSION_PX,
  MAX_MEDIA_SIZE_BYTES,
  MEDIA_MIME_BY_EXTENSION,
} from "@/lib/media/policy";
import {
  ISO_4217_EXPONENTS,
  type Iso4217CurrencyCode,
  type Product,
} from "@/lib/types/catalog";
import type { EditorialPageSlug } from "@/lib/types/editorial";
import { ThemeConfigSchema } from "@/styles/theme-defaults";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
const SHA256_REGEX = /^[a-f0-9]{64}$/;

export const Iso4217CurrencySchema = z.enum([
  "EUR",
  "USD",
  "CAD",
  "CHF",
  "GBP",
  "XOF",
  "XAF",
  "MAD",
  "TND",
]);

function isSafeRelativeOrHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const SafeLinkUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(isSafeRelativeOrHttpsUrl, {
    message:
      "URL invalide (seuls les chemins relatifs /... ou http(s):// sont autorisés).",
  });

export const SafeHttpsUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return (
          parsed.protocol === "https:" && !parsed.username && !parsed.password
        );
      } catch {
        return false;
      }
    },
    { message: "URL HTTPS valide obligatoire." },
  );

export const SiteSettingsSchema = z.object({
  schemaVersion: z.literal(1),
  brandName: z.string().trim().min(1).max(120),
  tagline: z.string().trim().min(1).max(240),
  logoMediaId: z.string().regex(ID_REGEX).optional(),
  faviconMediaId: z.string().regex(ID_REGEX).optional(),
  contactEmail: z.email().max(180),
  defaultCurrency: Iso4217CurrencySchema,
  socialLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        url: SafeHttpsUrlSchema,
      }),
    )
    .max(10),
  defaultSeo: z.object({
    titleSuffix: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(320),
    ogImageMediaId: z.string().regex(ID_REGEX).optional(),
  }),
  updatedAt: z.string().min(1),
});

export const CategorySchema = z.object({
  id: z.string().regex(ID_REGEX),
  slug: z.string().regex(SLUG_REGEX).min(2).max(80),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500),
  displayOrder: z.number().int().min(0).max(10_000),
  isActive: z.boolean(),
  seo: z.object({
    metaTitle: z.string().trim().max(120).optional(),
    metaDescription: z.string().trim().max(320).optional(),
  }),
  updatedAt: z.string().min(1),
});

export const ProductDeliverableSchema = z.object({
  label: z.string().trim().min(1).max(120),
  format: z.string().trim().min(1).max(60),
  details: z.string().trim().max(240).optional(),
});

export const ProductImageRefSchema = z.object({
  mediaId: z.string().regex(ID_REGEX),
  alt: z.string().trim().min(1).max(200),
  order: z.number().int().min(0).max(100),
});

export const ProductSchema = z.object({
  id: z.string().regex(ID_REGEX),
  slug: z.string().regex(SLUG_REGEX).min(2).max(100),
  categoryId: z.string().regex(ID_REGEX),
  status: z.enum(["draft", "published"]),
  title: z.string().trim().min(2).max(140),
  shortDescription: z.string().trim().min(2).max(320),
  descriptionMarkdown: z.string().trim().min(2).max(25_000),
  priceMinorUnits: z.number().int().min(0).max(100_000_000),
  currency: Iso4217CurrencySchema,
  features: z.array(z.string().trim().min(1).max(200)).max(25),
  deliverables: z.array(ProductDeliverableSchema).max(20),
  prePurchaseInfo: z.string().trim().max(4000),
  images: z.array(ProductImageRefSchema).max(12),
  chariowPaymentUrl: z.string().trim().max(500).optional(),
  chariowProductId: z.string().trim().max(120).optional(),
  seo: z.object({
    metaTitle: z.string().trim().max(120).optional(),
    metaDescription: z.string().trim().max(320).optional(),
    ogImageMediaId: z.string().regex(ID_REGEX).optional(),
  }),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const EDITORIAL_PAGE_SLUGS: readonly EditorialPageSlug[] = [
  "a-propos",
  "contact",
  "faq",
  "mentions-legales",
  "politique-de-confidentialite",
  "cgv",
] as const;

export const EditorialPageSlugSchema = z.enum([
  "a-propos",
  "contact",
  "faq",
  "mentions-legales",
  "politique-de-confidentialite",
  "cgv",
]);

export const FaqItemSchema = z.object({
  question: z.string().trim().min(2).max(240),
  answerMarkdown: z.string().trim().min(2).max(4000),
});

export const EditorialPageSchema = z.object({
  slug: EditorialPageSlugSchema,
  title: z.string().trim().min(1).max(140),
  bodyMarkdown: z.string().trim().min(1).max(40_000),
  faqItems: z.array(FaqItemSchema).max(60).optional(),
  seo: z.object({
    metaTitle: z.string().trim().max(120).optional(),
    metaDescription: z.string().trim().max(320).optional(),
  }),
  updatedAt: z.string().min(1),
});

export const SectionConfigSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("hero"),
    visible: z.boolean(),
    variant: z.enum(["centered", "split-left"]),
    settings: z.object({
      eyebrow: z.string().trim().max(80).optional(),
      heading: z.string().trim().min(1).max(160),
      subheading: z.string().trim().min(1).max(400),
      primaryCtaLabel: z.string().trim().min(1).max(60),
      primaryCtaHref: SafeLinkUrlSchema,
      secondaryCtaLabel: z.string().trim().max(60).optional(),
      secondaryCtaHref: SafeLinkUrlSchema.optional(),
      imageMediaId: z.string().regex(ID_REGEX).optional(),
      imageAlt: z.string().trim().max(200).optional(),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("featured_products"),
    visible: z.boolean(),
    variant: z.enum(["columns-2", "columns-3", "columns-4"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      subheading: z.string().trim().max(300).optional(),
      maxItems: z.number().int().min(1).max(12),
      ctaLabel: z.string().trim().max(60).optional(),
      ctaHref: SafeLinkUrlSchema.optional(),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("categories_grid"),
    visible: z.boolean(),
    variant: z.enum(["columns-2", "columns-3", "columns-4"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      subheading: z.string().trim().max(300).optional(),
      maxItems: z.number().int().min(1).max(12),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("benefits"),
    visible: z.boolean(),
    variant: z.enum(["columns-2", "columns-3"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      items: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(100),
            description: z.string().trim().min(1).max(300),
          }),
        )
        .min(1)
        .max(6),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("text_image"),
    visible: z.boolean(),
    variant: z.enum(["image-right", "image-left"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      bodyMarkdown: z.string().trim().min(1).max(6000),
      imageMediaId: z.string().regex(ID_REGEX).optional(),
      imageAlt: z.string().trim().max(200).optional(),
      ctaLabel: z.string().trim().max(60).optional(),
      ctaHref: SafeLinkUrlSchema.optional(),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("faq_preview"),
    visible: z.boolean(),
    variant: z.enum(["accordion", "columns-2"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      subheading: z.string().trim().max(300).optional(),
      maxItems: z.number().int().min(1).max(12),
      ctaLabel: z.string().trim().max(60).optional(),
      ctaHref: SafeLinkUrlSchema.optional(),
    }),
  }),
  z.object({
    id: z.string().regex(ID_REGEX),
    type: z.literal("cta"),
    visible: z.boolean(),
    variant: z.enum(["centered", "banner"]),
    settings: z.object({
      heading: z.string().trim().min(1).max(140),
      description: z.string().trim().min(1).max(360),
      buttonLabel: z.string().trim().min(1).max(60),
      buttonHref: SafeLinkUrlSchema,
    }),
  }),
]);

export const PageLayoutSchema = z.object({
  schemaVersion: z.literal(1),
  sections: z.array(SectionConfigSchema).min(1).max(20),
  updatedAt: z.string().min(1),
});

export const MediaAssetSchema = z
  .object({
    id: z.string().regex(ID_REGEX),
    blobKey: z.string().min(1).max(200),
    sha256: z.string().regex(SHA256_REGEX),
    filename: z.string().trim().min(1).max(160),
    extension: z.enum(ALLOWED_MEDIA_EXTENSIONS),
    mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
    width: z.number().int().min(1).max(MAX_MEDIA_DIMENSION_PX),
    height: z.number().int().min(1).max(MAX_MEDIA_DIMENSION_PX),
    sizeBytes: z.number().int().min(1).max(MAX_MEDIA_SIZE_BYTES),
    alt: z.string().trim().min(1).max(200),
    createdAt: z.string().min(1),
  })
  .superRefine((asset, ctx) => {
    const expectedBlobKey = `images/${asset.id}/${asset.sha256}.${asset.extension}`;
    if (asset.blobKey !== expectedBlobKey) {
      ctx.addIssue({
        code: "custom",
        message: `blobKey incohérente : attendu "${expectedBlobKey}", reçu "${asset.blobKey}".`,
      });
    }
    if (MEDIA_MIME_BY_EXTENSION[asset.extension] !== asset.mimeType) {
      ctx.addIssue({
        code: "custom",
        message: `Incohérence extension (${asset.extension}) / mimeType (${asset.mimeType}).`,
      });
    }
  });

export const StoreSnapshotDataSchema = z.object({
  schemaVersion: z.literal(1),
  versionId: z.string().regex(ID_REGEX),
  settings: SiteSettingsSchema,
  categories: z.array(CategorySchema).max(100),
  products: z.array(ProductSchema).max(500),
  pages: z.object({
    "a-propos": EditorialPageSchema,
    contact: EditorialPageSchema,
    faq: EditorialPageSchema,
    "mentions-legales": EditorialPageSchema,
    "politique-de-confidentialite": EditorialPageSchema,
    cgv: EditorialPageSchema,
  }),
  theme: ThemeConfigSchema,
  homeLayout: PageLayoutSchema,
  mediaRegistry: z.array(MediaAssetSchema).max(1000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const RestoreCommitReceiptSchema = z.object({
  jobId: z.string().regex(ID_REGEX),
  stagedDraftVersionId: z.string().regex(ID_REGEX),
  stagedPublishedVersionId: z.string().regex(ID_REGEX).optional(),
  stagedRetainedSnapshotIds: z.array(z.string().regex(ID_REGEX)).max(15),
  switchedAt: z.string().min(1),
  finalStatus: z
    .enum(["completed", "completed_with_cdn_purge_failure"])
    .optional(),
  cdnPurgeStatusAtFinalization: z
    .enum(["not_required", "succeeded", "failed"])
    .optional(),
  legacyCleanupAuthorizationReason: z
    .enum([
      "cdn_purge_succeeded",
      "cdn_purge_not_required",
      "retention_window_expired",
    ])
    .optional(),
  legacyCleanupAuthorizedAt: z.string().optional(),
  finalizedAt: z.string().optional(),
  retainUntil: z.string().min(1),
});

export const RootStateManifestSchema = z.object({
  schemaVersion: z.literal(1),
  activeDraftVersionId: z.string().regex(ID_REGEX),
  publishedVersionId: z.string().regex(ID_REGEX),
  retainedSnapshotIds: z.array(z.string().regex(ID_REGEX)).max(15),
  restoreCommitReceipts: z.array(RestoreCommitReceiptSchema).max(50),
  draftChecksumSha256: z.string().regex(SHA256_REGEX),
  publishedChecksumSha256: z.string().regex(SHA256_REGEX),
  updatedAt: z.string().min(1),
});

export const BackupManifestSchema = z.object({
  schemaVersion: z.literal(1),
  format: z.literal("spn-backup-v1"),
  exportedAt: z.string().min(1),
  sourceEnvironment: z.enum(["prod", "preview", "dev"]),
  blobsRegion: z.string().min(1),
  rootManifest: RootStateManifestSchema,
  draft: StoreSnapshotDataSchema,
  snapshots: z.record(z.string(), StoreSnapshotDataSchema),
  mediaAssets: z.array(MediaAssetSchema).max(1000),
  entries: z
    .array(
      z.object({
        path: z.string().min(1).max(300),
        sha256: z.string().regex(SHA256_REGEX),
        sizeBytes: z.number().int().min(0),
      }),
    )
    .max(2000),
});

export function validateProductRuntime(
  product: Product,
  options?: {
    enabledCurrencies?: readonly Iso4217CurrencyCode[];
    allowedDomains?: readonly string[];
    requireActiveCategoryIn?: readonly string[];
  },
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const parsed = ProductSchema.safeParse(product);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join(".") || "produit"}: ${issue.message}`);
    }
    return { ok: false, errors };
  }

  const enabledCurrencies =
    options?.enabledCurrencies ?? getEnabledChariowCurrencies().currencies;
  if (!enabledCurrencies.includes(product.currency)) {
    errors.push(
      `La devise "${product.currency}" n'est pas activée dans ENABLED_CHARIOW_CURRENCIES (${enabledCurrencies.join(", ")}).`,
    );
  }

  if (
    options?.requireActiveCategoryIn &&
    !options.requireActiveCategoryIn.includes(product.categoryId)
  ) {
    errors.push(
      `La catégorie "${product.categoryId}" est introuvable ou inactive.`,
    );
  }

  const allowedDomains = options?.allowedDomains ?? getAllowedChariowDomains();
  if (product.status === "published") {
    if (!product.chariowPaymentUrl || !product.chariowPaymentUrl.trim()) {
      errors.push(
        `Le produit "${product.title}" ne peut pas être publié sans lien de paiement Chariow.`,
      );
    } else {
      const urlCheck = validateChariowPaymentUrl(
        product.chariowPaymentUrl,
        allowedDomains,
      );
      if (!urlCheck.ok) {
        errors.push(`Produit "${product.title}" : ${urlCheck.error}`);
      }
    }
  } else if (product.chariowPaymentUrl && product.chariowPaymentUrl.trim()) {
    // En brouillon, on accepte une absence de lien ; s'il est renseigné, on bloque les protocoles dangereux
    try {
      const parsedUrl = new URL(product.chariowPaymentUrl.trim());
      if (parsedUrl.protocol !== "https:") {
        errors.push("Le lien Chariow doit utiliser le protocole HTTPS.");
      }
    } catch {
      errors.push("Le lien Chariow renseigné n'est pas une URL valide.");
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

export function formatMinorPrice(
  priceMinorUnits: number,
  currency: Iso4217CurrencyCode,
  locale = "fr-FR",
): string {
  const exponent = ISO_4217_EXPONENTS[currency];
  const amount = priceMinorUnits / Math.pow(10, exponent);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(amount);
}
