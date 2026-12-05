import { getEnabledChariowCurrencies } from "@/lib/chariow/links";
import type { Category, Product } from "@/lib/types/catalog";
import type {
  EditorialPage,
  EditorialPageSlug,
  SiteSettings,
} from "@/lib/types/editorial";
import type { StoreSnapshotData } from "@/lib/types/storage";
import type { PageLayout } from "@/lib/types/theme";
import { DEFAULT_THEME_CONFIG } from "@/styles/theme-defaults";

const INITIAL_TIMESTAMP = "2026-12-05T00:00:00.000Z";

export function createDefaultSettings(): SiteSettings {
  const { currencies } = getEnabledChariowCurrencies();
  return {
    schemaVersion: 1,
    brandName: "Boutique Numérique",
    tagline:
      "Ressources, modèles et guides numériques professionnels en téléchargement immédiat.",
    contactEmail: "contact@exemple-boutique.invalid",
    defaultCurrency: currencies[0] ?? "EUR",
    socialLinks: [],
    defaultSeo: {
      titleSuffix: "Boutique Numérique",
      description:
        "Catalogue francophone de produits numériques professionnels : modèles, guides pratiques et outils prêts à l'emploi.",
    },
    updatedAt: INITIAL_TIMESTAMP,
  };
}

export function createDefaultCategories(): Category[] {
  return [
    {
      id: "cat-modeles",
      slug: "modeles-documents",
      name: "Modèles & Gabarits",
      description:
        "Modèles prêts à l'emploi pour structurer vos projets, présentations et documents professionnels.",
      displayOrder: 1,
      isActive: true,
      seo: {
        metaTitle: "Modèles & Gabarits numériques",
        metaDescription:
          "Découvrez nos modèles et gabarits professionnels prêts à l'emploi.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    {
      id: "cat-guides",
      slug: "guides-pratiques",
      name: "Guides & Méthodes",
      description:
        "Guides numériques structurés, fiches méthodologiques et plans d'action applicables immédiatement.",
      displayOrder: 2,
      isActive: true,
      seo: {
        metaTitle: "Guides & Méthodes numériques",
        metaDescription:
          "Des guides numériques clairs et actionnables pour gagner du temps.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    {
      id: "cat-outils",
      slug: "outils-productivite",
      name: "Outils de productivité",
      description:
        "Tableaux de suivi, check-lists et systèmes d'organisation pour pilotes d'activité.",
      displayOrder: 3,
      isActive: true,
      seo: {
        metaTitle: "Outils de productivité numériques",
        metaDescription:
          "Outils numériques légers et structurés pour organiser votre activité.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
  ];
}

export function createDefaultProducts(): Product[] {
  const { currencies } = getEnabledChariowCurrencies();
  const currency = currencies[0] ?? "EUR";
  return [
    {
      id: "prod-kit-lancement",
      slug: "kit-organisation-projet-numerique",
      categoryId: "cat-modeles",
      status: "draft",
      title: "Kit d'organisation projet (Brouillon modèle)",
      shortDescription:
        "Fiche exemple en brouillon : ajoutez vos visuels, ajustez le tarif et renseignez le lien Chariow officiel avant publication.",
      descriptionMarkdown:
        "## Présentation du produit\n\nCette fiche de démonstration est enregistrée en **brouillon**.\n\n- Modifiez le titre, la description détaillée et le prix depuis `/admin/produits`.\n- Renseignez le lien de paiement officiel Chariow avant de passer le statut à **Publié**.",
      priceMinorUnits: 1900,
      currency,
      features: [
        "Structure claire et réutilisable immédiatement",
        "Compatible ordinateur, tablette et mobile",
        "Livraison numérique automatisée via Chariow",
      ],
      deliverables: [
        {
          label: "Dossier de travail structuré",
          format: "PDF + Modèles éditables",
          details: "Accès immédiat après validation du paiement sur Chariow.",
        },
      ],
      prePurchaseInfo:
        "Produit numérique dématérialisé. Aucun envoi postal. Renseignez ici les logiciels requis et conditions d'utilisation.",
      images: [],
      seo: {},
      createdAt: INITIAL_TIMESTAMP,
      updatedAt: INITIAL_TIMESTAMP,
    },
    {
      id: "prod-guide-methode",
      slug: "guide-pratique-documentation-client",
      categoryId: "cat-guides",
      status: "draft",
      title: "Guide pratique documentation client (Brouillon modèle)",
      shortDescription:
        "Modèle de fiche guide numérique à personnaliser dans votre espace d'administration.",
      descriptionMarkdown:
        "## Ce que vous allez acquérir\n\nUn guide structuré étape par étape, livré au format numérique standard.",
      priceMinorUnits: 2900,
      currency,
      features: [
        "Explications concrètes sans jargon inutile",
        "Exemples annotés prêts à adapter",
      ],
      deliverables: [
        {
          label: "Guide complet",
          format: "PDF (haute lisibilité écran)",
        },
      ],
      prePurchaseInfo:
        "Lisible sur tout lecteur PDF standard (ordinateur, liseuse, tablette, smartphone).",
      images: [],
      seo: {},
      createdAt: INITIAL_TIMESTAMP,
      updatedAt: INITIAL_TIMESTAMP,
    },
  ];
}

export function createDefaultPages(): Record<EditorialPageSlug, EditorialPage> {
  return {
    "a-propos": {
      slug: "a-propos",
      title: "À propos",
      bodyMarkdown:
        "## Notre démarche\n\nNous concevons des produits numériques sobres, structurés et directement exploitables pour les professionnels et créateurs francophones (France, Belgique, Suisse, Luxembourg et international).\n\n### Nos engagements\n\n- **Clarté avant tout :** chaque ressource décrit précisément ses formats, prérequis et contenus inclus avant l'achat.\n- **Paiement et livraison sécurisés :** l'encaissement et la mise à disposition des fichiers s'appuient sur la plateforme **Chariow**.\n- **Réactivité :** notre page Contact reste ouverte pour toute question préalable.",
      seo: {
        metaTitle: "À propos de la boutique",
        metaDescription:
          "Présentation de notre démarche éditoriale et de nos engagements qualité pour nos produits numériques.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    contact: {
      slug: "contact",
      title: "Contact",
      bodyMarkdown:
        "Vous avez une question avant-achat sur un produit, sa compatibilité ou ses modalités d'accès ? Utilisez le formulaire ci-dessous.\n\nNous répondons habituellement sous **24 à 48 heures ouvrées**.",
      seo: {
        metaTitle: "Contact et support client",
        metaDescription:
          "Contactez notre équipe pour toute question avant-achat ou demande d'assistance.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    faq: {
      slug: "faq",
      title: "Foire aux questions",
      bodyMarkdown:
        "Retrouvez ici les réponses aux questions les plus fréquentes concernant nos produits numériques, le paiement et la livraison.",
      faqItems: [
        {
          question: "Comment reçoit-on les produits après le paiement ?",
          answerMarkdown:
            "Le paiement et la livraison numérique sont assurés de façon automatisée par **Chariow**. Dès la validation du règlement, vous accédez à vos fichiers selon les modalités affichées sur la page de confirmation Chariow.",
        },
        {
          question: "Quels formats de fichiers sont proposés ?",
          answerMarkdown:
            "Chaque fiche produit détaille explicitement les formats livrés (par exemple PDF, modèles bureautiques ou archives structurées) ainsi que les éventuels prérequis techniques avant votre commande.",
        },
        {
          question: "Puis-je poser une question avant d'acheter ?",
          answerMarkdown:
            "Oui, rendez-vous sur la page [Contact](/contact) pour nous écrire avant votre achat.",
        },
        {
          question: "Comment fonctionne la facturation et la TVA ?",
          answerMarkdown:
            "Les prix affichés sont indiqués dans la devise configurée sur la boutique. Les modalités légales de facturation et de droit de rétractation applicables aux contenus numériques sont précisées dans nos [CGV](/cgv).",
        },
      ],
      seo: {
        metaTitle: "Questions fréquentes (FAQ)",
        metaDescription:
          "Réponses sur le paiement via Chariow, la livraison numérique immédiate, les formats et le support.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    "mentions-legales": {
      slug: "mentions-legales",
      title: "Mentions légales",
      bodyMarkdown:
        "## Éditeur du site\n\n- **Dénomination / Nom commercial :** [À compléter dans /admin/pages]\n- **Statut juridique :** [À compléter : Entrepreneur individuel / Société]\n- **Adresse professionnelle :** [À compléter]\n- **Numéro d'immatriculation :** [SIREN / BCE / IDE à compléter]\n- **Adresse e-mail de contact :** [À compléter]\n\n## Hébergement\n\nLe site est hébergé sur l'infrastructure **Netlify** (Netlify, Inc., 512 2nd Street, Suite 200, San Francisco, CA 94107, États-Unis).\n\n## Paiement et livraison numérique\n\nLes paiements et la délivrance des fichiers numériques sont traités par la plateforme **Chariow**.",
      seo: {
        metaTitle: "Mentions légales",
        metaDescription:
          "Informations légales relatives à l'éditeur, à l'hébergement et aux prestataires techniques.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    "politique-de-confidentialite": {
      slug: "politique-de-confidentialite",
      title: "Politique de confidentialité",
      bodyMarkdown:
        "## Données collectées et finalités\n\nCe site public ne dépose aucun traceur publicitaire et ne charge aucune police ou ressource analytique tierce.\n\n### Formulaire de contact (Netlify Forms)\n\nLes informations saisies sur la page [Contact](/contact) (nom, adresse e-mail, objet, message) sont utilisées uniquement pour répondre à votre demande.\n\n**Prestataire technique (sous-traitant) :** la réception, le filtrage anti-spam et le stockage technique des soumissions du formulaire de contact sont assurés par **Netlify** (Netlify Forms). Ce traitement s'appuie sur votre consentement lors de l'envoi du message.\n\n### Paiement et livraison (Chariow)\n\nLors d'un achat, vous êtes redirigé vers la plateforme **Chariow**, qui traite vos données de paiement et de livraison conformément à sa propre politique de confidentialité.\n\n### Vos droits (RGPD)\n\nConformément au Règlement Général sur la Protection des Données (UE), vous disposez d'un droit d'accès, de rectification, d'effacement et d'opposition en écrivant à : [À compléter : e-mail du responsable du traitement].",
      seo: {
        metaTitle: "Politique de confidentialité",
        metaDescription:
          "Protection des données personnelles, sous-traitance Netlify Forms, paiement Chariow et droits RGPD.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
    cgv: {
      slug: "cgv",
      title: "Conditions Générales de Vente",
      bodyMarkdown:
        "## 1. Objet\n\nLes présentes Conditions Générales de Vente encadrent la vente de produits numériques dématérialisés proposés sur la boutique.\n\n## 2. Prix et paiement\n\nLes prix sont indiqués dans la devise affichée sur chaque fiche produit. Le règlement s'effectue en ligne via les liens de paiement sécurisés **Chariow**.\n\n## 3. Livraison numérique\n\nLa livraison s'effectue exclusivement par voie électronique immédiatement après confirmation du paiement via **Chariow**.\n\n## 4. Droit de rétractation (contenus numériques)\n\nConformément aux dispositions légales européennes applicables aux contenus numériques non fournis sur support matériel, l'exécution de la livraison immédiate avec l'accord préalable exprès du consommateur et son renoncement exprès à son droit de rétractation entraîne la perte du droit de rétractation dès le téléchargement ou l'accès au contenu.\n\n## 5. Propriété intellectuelle et licence d'utilisation\n\nSauf mention contraire explicite sur la fiche produit, l'achat confère un droit d'usage personnel ou professionnel interne, non exclusif et non transférable. Toute revente ou redistribution publique est interdite.\n\n## 6. Service client & Droit applicable\n\n- **Contact support :** [À compléter]\n- **Droit applicable et médiation :** [À compléter selon le pays d'établissement].",
      seo: {
        metaTitle: "Conditions Générales de Vente (CGV)",
        metaDescription:
          "Conditions Générales de Vente applicables aux produits numériques dématérialisés.",
      },
      updatedAt: INITIAL_TIMESTAMP,
    },
  };
}

export function createDefaultHomeLayout(): PageLayout {
  return {
    schemaVersion: 1,
    sections: [
      {
        id: "sec-hero",
        type: "hero",
        visible: true,
        variant: "centered",
        settings: {
          eyebrow: "Ressources numériques professionnelles",
          heading: "Des outils numériques sobres et immédiatement exploitables",
          subheading:
            "Guides structurés, modèles professionnels et outils prêts à l'emploi conçus pour gagner du temps dès le premier jour.",
          primaryCtaLabel: "Explorer le catalogue",
          primaryCtaHref: "/catalogue",
          secondaryCtaLabel: "Questions fréquentes",
          secondaryCtaHref: "/faq",
        },
      },
      {
        id: "sec-benefits",
        type: "benefits",
        visible: true,
        variant: "columns-3",
        settings: {
          heading: "Une approche directe et fiable",
          items: [
            {
              title: "Formats documentés",
              description:
                "Chaque fiche précise exactement les fichiers inclus, leurs formats et leurs prérequis avant l'achat.",
            },
            {
              title: "Paiement sécurisé Chariow",
              description:
                "Règlement encadré via les pages officielles Chariow et accès numérique automatisé après validation.",
            },
            {
              title: "Chargement ultra-rapide",
              description:
                "Pages légères optimisées pour rester fluides sur mobile comme sur connexion Internet modeste.",
            },
          ],
        },
      },
      {
        id: "sec-featured",
        type: "featured_products",
        visible: true,
        variant: "columns-3",
        settings: {
          heading: "Sélection du catalogue",
          subheading:
            "Les produits publiés depuis votre espace d'administration apparaissent ici automatiquement.",
          maxItems: 3,
          ctaLabel: "Voir tout le catalogue",
          ctaHref: "/catalogue",
        },
      },
      {
        id: "sec-categories",
        type: "categories_grid",
        visible: true,
        variant: "columns-3",
        settings: {
          heading: "Parcourir par catégorie",
          subheading: "Accédez directement aux thématiques disponibles.",
          maxItems: 6,
        },
      },
      {
        id: "sec-text-image",
        type: "text_image",
        visible: true,
        variant: "image-right",
        settings: {
          heading: "Pensé pour la clarté et la durée",
          bodyMarkdown:
            "Chaque ressource est rédigée en français avec un niveau d'exigence élevé : contenu structuré, zéro superflu et documentation avant-achat transparente.",
          ctaLabel: "En savoir plus",
          ctaHref: "/a-propos",
        },
      },
      {
        id: "sec-faq",
        type: "faq_preview",
        visible: true,
        variant: "accordion",
        settings: {
          heading: "Questions fréquentes",
          subheading: "L'essentiel sur la commande et l'accès à vos fichiers.",
          maxItems: 4,
          ctaLabel: "Consulter toute la FAQ",
          ctaHref: "/faq",
        },
      },
      {
        id: "sec-cta",
        type: "cta",
        visible: true,
        variant: "banner",
        settings: {
          heading: "Un besoin précis ou une question avant commande ?",
          description:
            "Notre équipe répond à vos questions de compatibilité ou de contenu avant votre achat.",
          buttonLabel: "Nous contacter",
          buttonHref: "/contact",
        },
      },
    ],
    updatedAt: INITIAL_TIMESTAMP,
  };
}

export function createDefaultSnapshotData(
  versionId: string,
): StoreSnapshotData {
  return {
    schemaVersion: 1,
    versionId,
    settings: createDefaultSettings(),
    categories: createDefaultCategories(),
    products: createDefaultProducts(),
    pages: createDefaultPages(),
    theme: { ...DEFAULT_THEME_CONFIG },
    homeLayout: createDefaultHomeLayout(),
    mediaRegistry: [],
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  };
}
