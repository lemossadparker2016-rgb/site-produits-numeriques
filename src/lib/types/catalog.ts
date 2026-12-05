export const ISO_4217_EXPONENTS = {
  EUR: 2,
  USD: 2,
  CAD: 2,
  CHF: 2,
  GBP: 2,
  XOF: 0,
  XAF: 0,
  MAD: 2,
  TND: 3,
} as const satisfies Record<string, 0 | 2 | 3>;

export type Iso4217CurrencyCode = keyof typeof ISO_4217_EXPONENTS;

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
  };
  updatedAt: string;
}

export interface ProductDeliverable {
  label: string;
  format: string;
  details?: string;
}

export interface ProductImageRef {
  mediaId: string;
  alt: string;
  order: number;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  status: "draft" | "published";
  title: string;
  shortDescription: string;
  descriptionMarkdown: string;
  priceMinorUnits: number;
  currency: Iso4217CurrencyCode;
  features: string[];
  deliverables: ProductDeliverable[];
  prePurchaseInfo: string;
  images: ProductImageRef[];
  chariowPaymentUrl?: string;
  chariowProductId?: string;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    ogImageMediaId?: string;
  };
  createdAt: string;
  updatedAt: string;
}
