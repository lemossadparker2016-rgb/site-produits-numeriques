export {
  DEFAULT_THEME_CONFIG,
  renderThemeCss,
  ThemeConfigSchema,
  type ThemeConfig,
} from "@/styles/theme-defaults";

export type SectionType =
  | "hero"
  | "featured_products"
  | "categories_grid"
  | "benefits"
  | "text_image"
  | "faq_preview"
  | "cta";

export interface HeroSectionSettings {
  eyebrow?: string;
  heading: string;
  subheading: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageMediaId?: string;
  imageAlt?: string;
}

export interface FeaturedProductsSectionSettings {
  heading: string;
  subheading?: string;
  maxItems: number;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface CategoriesGridSectionSettings {
  heading: string;
  subheading?: string;
  maxItems: number;
}

export interface BenefitsSectionSettings {
  heading: string;
  items: Array<{
    title: string;
    description: string;
  }>;
}

export interface TextImageSectionSettings {
  heading: string;
  bodyMarkdown: string;
  imageMediaId?: string;
  imageAlt?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface FaqPreviewSectionSettings {
  heading: string;
  subheading?: string;
  maxItems: number;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface CtaSectionSettings {
  heading: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
}

export type SectionConfig =
  | {
      id: string;
      type: "hero";
      visible: boolean;
      variant: "centered" | "split-left";
      settings: HeroSectionSettings;
    }
  | {
      id: string;
      type: "featured_products";
      visible: boolean;
      variant: "columns-2" | "columns-3" | "columns-4";
      settings: FeaturedProductsSectionSettings;
    }
  | {
      id: string;
      type: "categories_grid";
      visible: boolean;
      variant: "columns-2" | "columns-3" | "columns-4";
      settings: CategoriesGridSectionSettings;
    }
  | {
      id: string;
      type: "benefits";
      visible: boolean;
      variant: "columns-2" | "columns-3";
      settings: BenefitsSectionSettings;
    }
  | {
      id: string;
      type: "text_image";
      visible: boolean;
      variant: "image-right" | "image-left";
      settings: TextImageSectionSettings;
    }
  | {
      id: string;
      type: "faq_preview";
      visible: boolean;
      variant: "accordion" | "columns-2";
      settings: FaqPreviewSectionSettings;
    }
  | {
      id: string;
      type: "cta";
      visible: boolean;
      variant: "centered" | "banner";
      settings: CtaSectionSettings;
    };

export interface PageLayout {
  schemaVersion: 1;
  sections: SectionConfig[];
  updatedAt: string;
}
