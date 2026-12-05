import { ISO_4217_EXPONENTS, type Product } from "@/lib/types/catalog";
import type { FaqItem, SiteSettings } from "@/lib/types/editorial";

export function resolveSiteOrigin(requestUrl?: URL): string {
  const envUrl = process.env.SITE_URL?.trim();
  if (envUrl) {
    try {
      return new URL(envUrl).origin;
    } catch {
      // ignore invalid SITE_URL and fall back to request origin
    }
  }
  if (requestUrl) {
    return requestUrl.origin;
  }
  return "http://localhost:4321";
}

export function buildCanonicalUrl(pathname: string, requestUrl?: URL): string {
  const origin = resolveSiteOrigin(requestUrl);
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return new URL(normalizedPath, origin).toString();
}

export function buildPageTitle(
  pageTitle: string,
  settings: SiteSettings,
): string {
  const suffix = settings.defaultSeo.titleSuffix?.trim() || settings.brandName;
  if (!suffix || pageTitle.includes(suffix)) {
    return pageTitle;
  }
  return `${pageTitle} | ${suffix}`;
}

export function buildWebSiteJsonLd(
  settings: SiteSettings,
  origin: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.brandName,
    description: settings.defaultSeo.description,
    url: origin,
    inLanguage: "fr",
  };
}

export function buildProductJsonLd(
  product: Product,
  settings: SiteSettings,
  origin: string,
  imageUrls: string[],
): Record<string, unknown> {
  const exponent = ISO_4217_EXPONENTS[product.currency];
  const price = (product.priceMinorUnits / Math.pow(10, exponent)).toFixed(
    exponent,
  );
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.shortDescription,
    image: imageUrls.map((path) => new URL(path, origin).toString()),
    brand: {
      "@type": "Brand",
      name: settings.brandName,
    },
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: product.currency,
      availability:
        product.status === "published" && product.chariowPaymentUrl
          ? "https://schema.org/InStock"
          : "https://schema.org/PreOrder",
      url: new URL(`/produits/${product.slug}`, origin).toString(),
    },
  };
}

export function buildFaqJsonLd(items: FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answerMarkdown,
      },
    })),
  };
}
