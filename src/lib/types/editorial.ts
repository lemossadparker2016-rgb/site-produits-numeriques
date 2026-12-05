import type { Iso4217CurrencyCode } from "./catalog";

export type EditorialPageSlug =
  | "a-propos"
  | "contact"
  | "faq"
  | "mentions-legales"
  | "politique-de-confidentialite"
  | "cgv";

export interface FaqItem {
  question: string;
  answerMarkdown: string;
}

export interface EditorialPage {
  slug: EditorialPageSlug;
  title: string;
  bodyMarkdown: string;
  faqItems?: FaqItem[];
  seo: {
    metaTitle?: string;
    metaDescription?: string;
  };
  updatedAt: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  schemaVersion: 1;
  brandName: string;
  tagline: string;
  logoMediaId?: string;
  faviconMediaId?: string;
  contactEmail: string;
  defaultCurrency: Iso4217CurrencyCode;
  socialLinks: SocialLink[];
  defaultSeo: {
    titleSuffix: string;
    description: string;
    ogImageMediaId?: string;
  };
  updatedAt: string;
}
