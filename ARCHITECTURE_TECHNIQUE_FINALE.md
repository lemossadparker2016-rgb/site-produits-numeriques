# Architecture Technique Finale — Site-Produits-Numeriques

| Champ | Valeur |
| --- | --- |
| **Nom du projet** | Site-Produits-Numeriques |
| **Nom commercial** | *À définir — aucun nom commercial n'est arrêté à ce stade* |
| **Document de référence** | [CAHIER_DES_CHARGES.md](./CAHIER_DES_CHARGES.md) (Version 1.0) |
| **Étape** | Étape 2 — Architecture technique définitive |
| **Statut** | Version 1.9 — Architecture technique finale consolidée, en attente de validation finale et des vérifications compte propriétaire |
| **Date** | 05/12/2026 |

---

## 1. Stack technique définitive et justifications

### 1.1 Choix validés

| Couche | Choix définitif | Justification technique |
| --- | --- | --- |
| **Framework web** | **Astro** (rendu hybride : `output: 'static'` + `export const prerender = false` par route dynamique) | Génère du HTML/CSS pur côté client public (0 Ko de JavaScript envoyé par défaut), optimal pour le SEO, la rapidité et les connexions Internet faibles. *Note technique vérifiée : depuis Astro 5 (et dans Astro 6), l'ancien `output: 'hybrid'` est unifié sous `output: 'static'` avec `prerender = false` sur les routes serveur.* |
| **Langage** | **TypeScript** (`strict: true`) | Détection précoce des erreurs sur les modèles de données, les schémas de validation, les routes API et les configurations de sections. |
| **Adaptateur d'hébergement** | **`@astrojs/netlify`** | Adaptateur officiel permettant de déployer les pages statiques sur le CDN Edge, les routes SSR (`prerender = false`) en fonctions Netlify et d'exploiter les en-têtes de cache CDN. |
| **Styles** | **Tailwind CSS** (v4 via `@tailwindcss/vite`) | CSS compilé à la demande sans runtime JavaScript, couplé à des variables CSS personnalisables pour le thème de l'éditeur visuel. |
| **Interface d'administration** | **React** (`@astrojs/react`), **strictement isolé dans `/admin`** | Écosystème éprouvé pour concevoir un back-office et un éditeur visuel structuré réactifs, sans exposer le runtime React aux visiteurs du site public. |
| **Stockage initial** | **Netlify Blobs** (`@netlify/blobs`) | Choix initial proposé **sous réserve des tests en Deploy Preview** : stockage clé-valeur / binaire intégré à Netlify, sans compte tiers au lancement. *Notes documentées : Netlify Blobs est actuellement présenté comme **Beta** dans la documentation des plans Netlify ; sa région de stockage (`eu-central-1` = Francfort disponible, `us-east-2` par défaut) est **distincte** de la région des Functions (`fra` = Francfort, soumise au plan Netlify) et doit être choisie explicitement avant l'étape 3, sans promettre de résidence complète des données dans l'UE.* |
| **Éditeur visuel** | **Modèle A — Éditeur structuré à sections configurables** | Permet de modifier couleurs, polices, textes, images, sections et variantes de disposition avec aperçu **Ordinateur / Tablette / Mobile**, tout en garantissant un rendu sobre et responsive. |
| **Formulaire de contact** | **Netlify Forms** (avec squelette statique `public/__forms.html`) | Solution gratuite intégrée à Netlify, sans serveur SMTP requis au lancement. Consigne officielle SSR : formulaire envoyé en `POST` `application/x-www-form-urlencoded` vers `/__forms.html`, à tester en Deploy Preview ; Netlify devra être mentionné comme prestataire de traitement dans la politique de confidentialité. |
| **Hébergement** | **Netlify** (**2 projets distincts** : Production + Essais) | Architecture à **deux projets Netlify distincts** (**Projet Production** et **Projet Essais / Test**) avec `siteID`, stores Blobs et variables séparés (aucun jeton ni identifiant de production exposé au projet de test), tout en conservant CDN, fonctions SSR, Netlify Blobs, Netlify Forms, HTTPS et Deploy Previews. |
| **Versionnement** | **Dépôt GitHub privé** | Historique contrôlé, branches et Pull Requests, tout en maintenant l'interdiction absolue de stocker des secrets ou des fichiers livrables privés dans Git. |
| **Paiement et livraison** | **Chariow — Palier 1** (liens de paiement officiels + livraison numérique native) | Délégation complète de l'encaissement et de la livraison numérique à Chariow dès la V1, sans exposition de clé API ni stockage de produits privés sur notre infrastructure. |

### 1.2 Compatibilité Node.js 24 (Netlify) et Node.js 26 (local Windows 11)
- **Environnement local** : Windows 11, **Node.js `v26.14.0`**, **npm `11.21.3`**. En raison de la politique d'exécution PowerShell restrictive par défaut, l'utilisation de **`npm.cmd` et `npx.cmd`** est la méthode retenue sous Windows (aucune modification de la politique PowerShell sans autorisation explicite).
- **Environnement Netlify** : la documentation officielle Netlify et les adaptateurs serverless s'appuient sur **Node.js 24 LTS** comme runtime serverless de référence (Astro 5 exige Node `>= 20.3.0` / `>= 22.0.0` ; Astro 6 exige `>= 22.23.4`). Forcer Node 26 sur les fonctions serverless Netlify exposerait à des avertissements ou incompatibilités de runtime Lambda.
- **Règle d'architecture retenue** :
  1. Épingler Netlify sur **Node.js 24** via `NODE_VERSION = "24"` dans `netlify.toml` et un fichier `.nvmrc` contenant `24` (pour les builds et fonctions Netlify).
  2. Déclarer `"engines": { "node": ">=22.23.4" }` dans `package.json`.
  3. Interdire l'usage d'APIs expérimentales propres à Node 25/26 et utiliser uniquement les APIs standard LTS communes à Node 24 et Node 26 (ex. `node:crypto`).
  4. Vérifier dès l'étape 3 le build et l'exécution à la fois en local (Node 26 via `npm.cmd`) et sur un **Deploy Preview Netlify** (Node 24).

### 1.3 Dépendances prévues (liste sobre et maîtrisée)
*Aucune dépendance n'est installée à cette étape ; la compatibilité exacte des versions résolues sera vérifiée à l'étape 3.*
- **Dépendances de production** :
  - `astro`, `@astrojs/netlify`
  - `@astrojs/react`, `react`, `react-dom` *(chargés uniquement par `/admin`)*
  - `tailwindcss`, `@tailwindcss/vite`
  - `@netlify/blobs`, `@netlify/cache` *(pour `import { purgeCache } from "@netlify/cache"`, API officielle documentée)*
  - `zod` *(validation stricte des schémas et devises ISO 4217)*
  - `marked` + `sanitize-html` *(ou équivalent léger vérifié pour convertir et assainir le Markdown des fiches produits et pages légales)*
  - *Outil d'archivage léger (ex. module ZIP sobre supportant un traitement borné / par parties, vérifié à l'étape 3)* pour l'export et la restauration de sauvegardes sans charger d'archive illimitée en mémoire.
- **Dépendances de développement** :
  - `typescript`, `@types/react`, `@types/react-dom`
  - `eslint`, `prettier`, `prettier-plugin-astro`
  - `vitest`

---

## 2. Schéma général de l'architecture

```text
┌─────────────────────────────────────┐         ┌──────────────────────────────────────┐
│        VISITEUR FRANCOPHONE         │         │         PROPRIÉTAIRE / ADMIN         │
│  Ordinateur · Tablette · Mobile/3G  │         │     Navigateur (accès protégé)       │
└──────────────────┬──────────────────┘         └──────────────────┬───────────────────┘
                   │ HTTPS                                         │ HTTPS + Cookie session
                   │                                               │ + Jeton CSRF
                   ▼                                               ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                                NETLIFY (Edge CDN + SSR)                              │
│                                                                                      │
│  ┌───────────────────────────────────────┐    ┌───────────────────────────────────┐  │
│  │  PAGES PUBLIQUES (Astro SSR + Cache)  │    │  ADMIN & ÉDITEUR (/admin/*)       │  │
│  │  • /, /catalogue, /categories/[slug]  │    │  • src/middleware.ts (Auth/CSRF)  │  │
│  │  • /produits/[slug], /a-propos, /faq  │    │  • Îlots React (client:only)      │  │
│  │  • /mentions-legales, /cgv, /contact  │    │  • Aperçu 3 vues via /admin/apercu│  │
│  │  • /sitemap.xml, /robots.txt          │    │  • API /api/admin/*               │  │
│  │  • Zéro React / HTML + CSS pur        │    │  • Cache-Control: no-store        │  │
│  └──────────┬──────────────┬─────────────┘    └──────────┬──────────────┬─────────┘  │
│             │              │                             │              │            │
│   Cache miss│              │ POST x-www-form-urlencoded  │ Écriture     │ Publier    │
│ (Netlify- │              │ vers /__forms.html          │ conditionnelle│ @netlify/  │
│ Cache-Tag)│              │ (test à effectuer en        │ unique sur   │ cache      │
│           │              │  Deploy Preview)            │ root-manifest│            │
│             ▼              ▼                             ▼              ▼            │
│  ┌────────────────────────────────────┐  ┌─────────────────┐  ┌───────────────────┐  │
│  │ 2 PROJETS NETLIFY DISTINCTS        │  │  NETLIFY FORMS  │  │ INVALIDATION CDN  │  │
│  │ (siteID, variables et stores       │  │ • Squelette     │  │ purgeCache({      │  │
│  │  strictement séparés ; défense     │  │   __forms.html  │  │   tags,           │  │
│  │  logique en prof. via CONTEXT +    │  │ • POST vers     │  │   deployAlias*    │  │
│  │  BLOBS_ENV_SCOPE + BLOBS_REGION)   │  │   /__forms.html │  │ })                │  │
│  │ • PROJET PRODUCTION (main) :       │  │ • Honeypot spam │  │ *obligatoire sur  │  │
│  │   spn-prod-shop-content            │  └─────────────────┘  │ Preview / Branch  │  │
│  │   spn-prod-shop-media              │                       │ + Cache-Status    │  │
│  │   spn-prod-admin-sessions          │                       └───────────────────┘  │
│  │   spn-prod-auth-ratelimit          │                                              │
│  │ • PROJET ESSAIS / TEST (Previews & │  /!\ AUCUN PRODUIT LIVRABLE PRIVÉ NI SECRET  │
│  │   Branch Deploys, 0 secret prod) : │      DANS GIT (MÊME PRIVÉ) NI DANS BLOBS     │
│  │   spn-preview-shop-content         │                                              │
│  │   spn-preview-shop-media           │                                              │
│  │   spn-preview-admin-sessions       │                                              │
│  │   spn-preview-auth-ratelimit       │                                              │
│  └────────────────────────────────────┘                                              │
└──────────────────┬───────────────────────────────────────────────────────────────────┘
                   │ Clic sur bouton d'achat (Lien officiel Chariow)
                   ▼
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                                 CHARIOW (Palier 1 V1)                                │
│  • Page de paiement officielle Chariow                                               │
│  • Livraison numérique native assurée par Chariow                                    │
│  • (Extensible Palier 2 après vérification : API v1 + Pulses HMAC-SHA256)            │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Organisation des dossiers et fichiers à prévoir

```text
Site-Produits-Numeriques/
├── CAHIER_DES_CHARGES.md                 # Référence fonctionnelle validée
├── ARCHITECTURE_TECHNIQUE_FINALE.md      # Présent document d'architecture
├── README.md                             # Documentation technique et commandes Windows
├── .gitignore                            # Exclut .env et .env.* (secrets) avec !.env.example
│                                         # versionnable, node_modules, dist, .astro, .netlify
├── .env.example                          # Modèle de variables sans secrets réels
├── .nvmrc                                # Contient "24" pour Netlify
├── netlify.toml                          # Configuration build, NODE_VERSION=24, headers sécurité
├── package.json                          # Dépendances sobres + scripts npm.cmd
├── tsconfig.json                         # TypeScript strict + path aliases
├── astro.config.mjs                      # output: 'static', adapter: netlify(), react(),
│                                         # tailwindcss(), define: BUILD_DEPLOY_CONTEXT
├── eslint.config.mjs                     # Règles qualité + interdiction React hors /admin
├── netlify/
│   ├── edge-functions/
│   │   └── login-rate-limit.ts       # Option compatible (à évaluer étape 3) : rateLimit sur /api/admin/login -> context.next()
│   └── functions/                    # Évolution future uniquement (non implémentée en V1)
│       └── restore-step-background.mts # Fonction Netlify dédiée (background: true), distincte d'Astro
├── public/
│   ├── __forms.html                      # Squelette statique obligatoire pour Netlify Forms
│   ├── favicon.svg                       # Icône par défaut paramétrable
│   └── icons/                            # Icônes statiques légères
└── src/
    ├── env.d.ts                          # Typage des variables d'environnement
    ├── middleware.ts                     # Auth /admin & /api/admin, CSRF, no-store, noindex
    ├── styles/
    │   ├── global.css                    # @import "tailwindcss" + variables CSS du thème
    │   └── theme-defaults.ts             # Palette et typographie sobres par défaut
    ├── lib/
    │   ├── types/
    │   │   ├── catalog.ts                # Product, Category
    │   │   ├── editorial.ts              # EditorialPage, SiteSettings
    │   │   ├── theme.ts                  # ThemeConfig, PageLayout, SectionConfig
    │   │   └── storage.ts                # RootStateManifest, RestoreCommitReceipt, Snapshot, BackupBundle
    │   ├── validation/                   # Schémas Zod (entrées admin, URLs Chariow, backups)
    │   ├── storage/
    │   │   ├── blobs.ts                  # Client Netlify Blobs (région explicite, fail-closed, ETag)
    │   │   ├── repository.ts             # Clés immuables drafts/*/snapshots/* + bascule state/root-manifest.json
    │   │   └── backup.ts                 # Archive complète (JSON + snapshots + thèmes + images) + SHA-256
    │   ├── auth/
    │   │   ├── password.ts               # Hachage scrypt + timingSafeEqual
    │   │   ├── session.ts                # Sessions opaques Blobs + rotation + expirations
    │   │   ├── csrf.ts                   # Vérification Origin/Referer (dont /login) + jeton CSRF
    │   │   └── rate-limit.ts             # Limitation des tentatives (écritures conditionnelles ETag)
    │   ├── cache/
    │   │   └── cdn.ts                    # Headers Netlify-CDN-Cache-Control, Netlify-Cache-Tag préfixés,
    │   │                                 # Cache-Status, import { purgeCache } from "@netlify/cache"
    │   ├── chariow/
    │   │   ├── links.ts                  # Validation domaines officiels Chariow observés (Palier 1)
    │   │   └── types.ts                  # Contrats préparés pour éventuel Palier 2 (non activé)
    │   └── seo/
    │       ├── meta.ts                   # Balises title, description, canonical, Open Graph
    │       └── markdown.ts               # Conversion Markdown -> HTML assaini
    ├── components/
    │   ├── layout/                       # BaseLayout.astro, Header.astro, Footer.astro, SEOHead.astro
    │   ├── sections/                     # Hero.astro, FeaturedProducts.astro, CategoriesGrid.astro,
    │   │                                 # Benefits.astro, TextImage.astro, FaqPreview.astro, Cta.astro
    │   ├── shop/                         # ProductCard.astro, ProductGallery.astro, BuyButton.astro
    │   └── admin/                        # SEUL dossier autorisé pour les composants React (.tsx)
    │       ├── AdminShell.tsx            # Navigation, déconnexion, alertes et état session
    │       ├── ProductManager.tsx        # CRUD produits + lien Chariow + formats/caractéristiques
    │       ├── CategoryManager.tsx       # CRUD catégories
    │       ├── PageEditor.tsx            # Éditeur des pages publiques et mentions légales
    │       ├── MediaLibrary.tsx          # Upload images publiques + optimisation navigateur selon format retenu
    │       ├── SettingsManager.tsx       # Paramètres généraux (futur nom commercial, SEO global)
    │       ├── BackupManager.tsx         # Export, restauration et rollback des snapshots
    │       └── VisualEditor/
    │           ├── VisualEditorApp.tsx   # Éditeur Modèle A (couleurs, polices, textes, sections)
    │           ├── DevicePreviewFrame.tsx# Sélecteur Ordinateur (1280px) / Tablette (768px) / Mobile (375px)
    │           └── SectionInspector.tsx  # Configuration des sections et dispositions
    └── pages/
        ├── index.astro                   # Accueil dynamique (prerender = false + cache CDN)
        ├── catalogue.astro               # Catalogue complet (prerender = false + cache CDN)
        ├── categories/
        │   └── [slug].astro              # Page catégorie (prerender = false + cache CDN)
        ├── produits/
        │   └── [slug].astro              # Fiche de vente (prerender = false + cache CDN)
        ├── a-propos.astro                # Page À propos (prerender = false + cache CDN)
        ├── contact.astro                 # Page Contact Netlify Forms (prerender = false)
        ├── faq.astro                     # FAQ structurée (prerender = false + cache CDN)
        ├── mentions-legales.astro        # Mentions légales (prerender = false + cache CDN)
        ├── politique-de-confidentialite.astro # Confidentialité (prerender = false + cache CDN)
        ├── cgv.astro                     # CGV numériques (prerender = false + cache CDN)
        ├── commande-confirmee.astro      # Confirmation post-paiement (prerender = false)
        ├── sitemap.xml.ts                # Sitemap XML dynamique (prerender = false)
        ├── robots.txt.ts                 # Robots.txt dynamique (prerender = false, interdit /admin)
        ├── theme.css.ts                  # Option A CSP : CSS dynamique ThemeConfig (prerender = false)
        ├── media/
        │   └── [id].ts                   # Diffusion immuable /media/[id]?v=<sha256> (v obligatoire, résolution exacte id+sha256, 400/404 sinon, prerender = false)
        ├── admin/                        # TOUTES les routes /admin/* ont prerender = false
        │   ├── login.astro               # Connexion admin (prerender = false)
        │   ├── index.astro               # Tableau de bord admin (prerender = false)
        │   ├── produits.astro            # Gestion produits (prerender = false)
        │   ├── categories.astro          # Gestion catégories (prerender = false)
        │   ├── pages.astro               # Gestion pages (prerender = false)
        │   ├── medias.astro              # Médiathèque (prerender = false)
        │   ├── parametres.astro          # Paramètres (prerender = false)
        │   ├── editeur.astro             # Éditeur visuel Modèle A (prerender = false)
        │   └── apercu.astro              # Aperçu brouillon protégé dans iframe (prerender = false)
        └── api/
            ├── admin/                    # TOUS les endpoints /api/admin/* ont prerender = false
            │   ├── login.ts              # POST auth + contrôle Origin + rate-limit ETag + session
            │   ├── logout.ts             # POST révocation session
            │   ├── draft.ts              # GET/PUT brouillons (clé immuable + bascule root-manifest.json préservant restoreCommitReceipts)
            │   ├── publish.ts            # POST snapshot (onlyIfNew) + bascule root-manifest.json (reçus préservés) + purgeCache({ tags })
            │   ├── rollback.ts           # POST bascule root-manifest.json vers snapshot antérieur (reçus préservés)
            │   ├── products.ts           # CRUD produits (lien Chariow optionnel en brouillon)
            │   ├── categories.ts         # CRUD catégories
            │   ├── pages.ts              # CRUD pages éditoriales
            │   ├── settings.ts           # Paramètres généraux
            │   ├── media.ts              # Upload (onlyIfNew, clé immuable images/<mediaId>/<sha256>.<ext>, non-écrasement) + suppression contrôlée
            │   └── backup/
            │       ├── export.ts         # GET manifeste / archive bornée (ou init export par parties)
            │       ├── export-part.ts    # GET téléchargement d'une partie (< limite 6 Mo / 20 Mo)
            │       ├── restore-init.ts   # POST init jobId + quotas + pré-sauvegarde (< 60 s)
            │       ├── restore-part.ts   # POST réception d'une partie <= 3 Mo + contrôle SHA-256 -> tmp/restore/
            │       ├── restore-step.ts   # POST lots synchrones (< 60 s) via jobId — seul mécanisme V1 (jamais une Background Function native)
            │       └── restore-commit.ts # POST bascule + RestoreCommitReceipt + nettoyage 2 temps + clôture sans masquer échec CDN
            └── webhooks/                 # Réservé Palier 2 Chariow (prerender = false, inactif en V1)
```

---

## 4. Architecture des pages publiques et de l'administration

### 4.1 Pages publiques, cartographie `prerender = false` et invariant de sécurité
- **Pourquoi `prerender = false` avec cache CDN sur les pages dynamiques** : sur Netlify, un site purement statique nécessiterait un nouveau build (15 crédits sur 300/mois) à chaque changement de prix, de texte ou de couleur depuis `/admin`. En rendant les pages publiques dynamiques côté serveur et en les mettant en cache sur le CDN Netlify via `Netlify-CDN-Cache-Control`, la page est servie depuis le Edge CDN tout en restant actualisable via `purgeCache({ tags })` lors d'une publication, sans consommer de déploiement.
- **Cartographie exhaustive des routes devant déclarer explicitement `export const prerender = false`** :
  1. **Pages publiques alimentées dynamiquement par Netlify Blobs** : `/`, `/catalogue`, `/categories/[slug]`, `/produits/[slug]`, `/a-propos`, `/contact`, `/faq`, `/mentions-legales`, `/politique-de-confidentialite`, `/cgv`, `/commande-confirmee`.
  2. **Routes administratives protégées** : `/admin/login`, `/admin`, `/admin/produits`, `/admin/categories`, `/admin/pages`, `/admin/medias`, `/admin/parametres`, `/admin/editeur`.
  3. **Route d'aperçu protégée** : `/admin/apercu` (qui manipule et rend l'état brouillon privé).
  4. **Endpoints API d'administration** : toutes les routes sous `/api/admin/*` (`login`, `logout`, `draft`, `publish`, `rollback`, `products`, `categories`, `pages`, `settings`, `media`, `backup/export`, `backup/export-part`, `backup/restore-init`, `backup/restore-part`, `backup/restore-step`, `backup/restore-commit`).
  5. **Route de diffusion des images publiques (`/media/[id]?v=<sha256>`) — contrat serveur strict** : `/media/[id]` (`export const prerender = false`) exige obligatoirement le paramètre de requête `v` (`^[a-f0-9]{64}$`) pour toute URL versionnée (`400 Bad Request` + `Cache-Control: no-store` s'il est absent ou mal formé). Le serveur résout **strictement** le `MediaAsset.blobKey` (`images/<mediaId>/<sha256>.<ext>`) correspondant au couple exact `(id, v)` dans les références autorisées (version publiée active et snapshots conservés via `state/root-manifest.json`, fenêtre de rétention post-purge pour les pages en cache CDN, plus brouillon actif uniquement via session admin autorisée sur `/admin/apercu`). **Le serveur ne sert jamais la dernière image active sous une ancienne URL portant une empreinte différente** ; toute empreinte inconnue, incohérente ou expirée est refusée (`404 Not Found` + `Cache-Control: no-store`). La conservation des anciennes versions reste strictement alignée sur les références des snapshots, les caches CDN et les pages susceptibles de les appeler.
  6. **Autres endpoints dynamiques** : `/sitemap.xml`, `/robots.txt` (génération dynamique avec `SITE_URL` et règles d'exclusion), `/theme.css` (si Option A CSP retenue) et tout futur endpoint sous `/api/webhooks/*`.
- **Invariant de sécurité impératif** : **aucune page administrative contenant des données privées (y compris `/admin/apercu` et les pages `/admin/*`) ne doit jamais être pré-rendue ni publiée comme fichier HTML statique accessible sans contrôle serveur.** Toute route administrative sans `export const prerender = false` constitue une faille bloquante à rejeter en revue et en test post-build.
- **Poids minimal sur connexion faible** :
  - Pages publiques écrites exclusivement en composants `.astro` ;
  - Filtrage léger du catalogue réalisable par liens d'URL (`/catalogue?categorie=...`) ou script natif minimal (< 2 Ko) ;
  - Images publiques servies via `/media/[id]?v=<sha256>` (résolution exacte `(id, sha256)` -> `images/<mediaId>/<sha256>.<ext>`, avec en-tête `max-age=31536000, immutable` uniquement sur réponse vérifiée `200 OK`, sans jamais écraser ni substituer les versions actives), dimensions explicites `width`/`height` (évitant les sauts de mise en page CLS) et `loading="lazy"` sous la ligne de flottaison.
- **Identité paramétrable** : le nom commercial, le logo, le favicon et les mentions de pied de page lisent `SiteSettings`, avec affichage générique sobre tant que le nom définitif n'est pas arrêté.

### 4.2 Isolation stricte des composants React de l'administration
Pour garantir que l'utilisation de React dans `/admin` n'alourdisse jamais les pages publiques :
1. **Séparation stricte des répertoires** : aucun import de `react` ou `react-dom` n'est autorisé dans `src/components/layout/`, `src/components/sections/`, `src/components/shop/` ni dans aucune page publique `src/pages/*.astro`.
2. **Montage exclusif sur `/admin`** : les composants React de `src/components/admin/` sont montés uniquement dans `src/pages/admin/*.astro` via la directive `client:only="react"`.
3. **Découpage automatique par Vite** : en n'important aucun module React dans les routes publiques, Vite isole le bundle React (`react`, `react-dom`, éditeur) dans des chunks JavaScript référencés **uniquement** par les pages `/admin/*`. Les visiteurs publics téléchargent **0 octet de React**.
4. **Double garde-fou automatisé** :
   - Règle ESLint `no-restricted-imports` interdisant d'importer `react`, `react-dom` ou `src/components/admin/**` hors de `src/components/admin/` et `src/pages/admin/` ;
   - Test automatisé post-build vérifiant qu'aucun HTML public généré ou rendu ne contient de référence à un chunk React.

### 4.3 Éditeur visuel structuré (Modèle A) et aperçu 3 écrans
- **Variables CSS pilotées par `ThemeConfig` (compatibles CSP sans `'unsafe-inline'`)** : les variables CSS (`--color-bg`, `--color-surface`, `--color-text`, `--color-primary`, `--color-accent`, `--font-heading`, `--font-body`, `--radius-base`, etc.) issues de la version publiée (ou du brouillon sur `/admin/apercu`) sont appliquées selon l'une des deux options strictes suivantes (sans jamais utiliser `'unsafe-inline'`, ni suggérer que `style-src 'self'` seul autorise une balise `<style>`) :
  - **Option A — Feuille CSS externe dédiée `/theme.css`** (`prerender = false`, `Netlify-Cache-Tag: <env>:theme`, `Cache-Control` cohérent) : permet de conserver `style-src 'self'` strict sans aucune balise `<style>` en ligne.
  - **Option B — Bloc `<style nonce={cspNonce}>` par requête SSR** dans `BaseLayout.astro` : impose la directive CSP `style-src 'self' 'nonce-<valeur-générée-pour-la-réponse>'`, avec génération cryptographique (`crypto.randomBytes`) d'un nonce unique par réponse SSR et correspondance stricte entre l'en-tête HTTP `Content-Security-Policy` et l'attribut `nonce` du `<style>` (incompatible avec un cache CDN partagé entre réponses portant des nonces différents, ou nécessitant de lier le HTML et son en-tête dans la même réponse mise en cache/invalidée).
- **Polices auto-hébergées (aucun appel tiers)** : le sélecteur de polices propose uniquement des polices système ou des fichiers WOFF2 **auto-hébergés dans le site** (zéro requête vers Google Fonts ou un CDN tiers), préservant la confidentialité des visiteurs (RGPD), une CSP stricte (`font-src 'self'`) et la rapidité sur connexion faible.
- **Sections modulaires configurables** : la page d'accueil (et, si souhaité, les blocs configurables) s'appuie sur un catalogue fermé de sections typées (`hero`, `featured_products`, `categories_grid`, `benefits`, `text_image`, `faq_preview`, `cta`), chacune disposant de champs structurés (textes, image, lien) et de variantes de disposition contrôlées (ex. grille 2/3/4 colonnes, alignement gauche/centré, image à gauche/droite).
- **Aperçu réel Ordinateur / Tablette / Mobile** :
  - `/admin/editeur` affiche le panneau de contrôle React à gauche et une `<iframe>` pointant vers `/admin/apercu` (route protégée par le même middleware admin, autorisée en `X-Frame-Options: SAMEORIGIN`).
  - L'iframe charge les véritables composants `.astro` et feuilles CSS avec les données **brouillon** (ou des mises à jour passées via `postMessage` contrôlé pour un retour instantané avant sauvegarde).
  - Un sélecteur redimensionne la largeur de l'iframe à **`1280px` (Ordinateur)**, **`768px` (Tablette)** et **`375px` (Mobile)** afin de vérifier exactement les points de rupture CSS réels.

### 4.4 Fonctionnement du formulaire de contact avec Astro hybride et Netlify Forms
En mode Astro hybride/SSR (`prerender = false`), Netlify ne détecte pas les formulaires rendus dynamiquement lors du build car son analyseur inspecte les fichiers HTML statiques générés, et un `POST /` classique serait intercepté par la route SSR Astro.

L'architecture applique la **consigne officielle documentée par Netlify** :
1. **Squelette statique caché `public/__forms.html`** : copié à la racine du build, il déclare le formulaire caché avec `data-netlify="true"`, l'attribut `netlify-honeypot="bot-field"` et **strictement les mêmes champs (`name`)** (`form-name`, `name`, `email`, `subject`, `message`, `bot-field`) que le formulaire affiché sur `/contact`.
2. **Activation dans Netlify UI** : activer explicitement *Form detection* dans la configuration des deux projets Netlify (Essais et Production) lors de l'étape 3/7.
3. **Page `src/pages/contact.astro` (`prerender = false`)** :
   - Affiche les textes/coordonnées éditables depuis `/admin` et le formulaire public avec exactement les mêmes attributs `name` et `<input type="hidden" name="form-name" value="contact" />` ;
   - Le formulaire **doit envoyer son `POST` encodé en `application/x-www-form-urlencoded` vers `/__forms.html`** (via soumission/fetch vers `/__forms.html`, jamais en JSON brut et jamais vers `/`) ;
   - **Test obligatoire en Deploy Preview** : un test réel en Deploy Preview sur le projet Netlify d'essais sera exécuté pour confirmer la **détection**, la **réception** et l'**affichage** des soumissions dans le tableau de bord Netlify Forms.
4. **Confidentialité et données** :
   - Aucune soumission du formulaire de contact n'est stockée dans Git ni dans Netlify Blobs ;
   - **Exigence légale et RGPD** : la page `/politique-de-confidentialite` devra **mentionner explicitement Netlify comme prestataire technique (sous-traitant) assurant la réception et le traitement des soumissions du formulaire de contact**.
   - Sur le plan gratuit à crédits, la documentation actuelle indique **0 crédit** pour les soumissions Netlify Forms *(à confirmer sur le compte Netlify réel du propriétaire)*.

---

## 5. Modèle de données

Toutes les structures sont validées par **Zod** et portent un champ `schemaVersion` pour faciliter les évolutions futures.

```typescript
// IMPORTANT : Un simple type TypeScript `string` (ou un Record<string, ...> qui élargit
// `keyof` en `string`) ne constitue PAS une validation ISO 4217.
// La table ci-dessous recense les exposants officiels ISO 4217 et ne préjuge PAS des
// devises acceptées par Chariow. Seules les devises vérifiées sur le compte Chariow
// du propriétaire (via `ENABLED_CHARIOW_CURRENCIES`) sont autorisées au runtime.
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

// Véritable union littérale stricte + validation Zod au runtime contre `ENABLED_CHARIOW_CURRENCIES`
// recoupé avec `ISO_4217_EXPONENTS`. Tout code inconnu, mal formé ou non activé est refusé.
export type Iso4217CurrencyCode = keyof typeof ISO_4217_EXPONENTS;

export interface SiteSettings {
  schemaVersion: 1;
  brandName: string;              // Paramétrable (générique tant que le nom définitif n'est pas choisi)
  tagline: string;
  logoMediaId?: string;
  faviconMediaId?: string;
  contactEmail: string;
  defaultCurrency: Iso4217CurrencyCode; // Code ISO 4217 aligné sur le compte Chariow
  socialLinks: Array<{ label: string; url: string }>;
  defaultSeo: {
    titleSuffix: string;
    description: string;
    ogImageMediaId?: string;
  };
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  seo: { metaTitle?: string; metaDescription?: string };
  updatedAt: string;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  status: 'draft' | 'published';
  title: string;
  shortDescription: string;
  descriptionMarkdown: string;
  // Prix stocké en entier strict (unités monétaires mineures selon l'exposant officiel
  // ISO_4217_EXPONENTS[currency], borné contre les valeurs aberrantes, contrôlé avant
  // enregistrement et avant affichage via Intl.NumberFormat : ex. 1999 pour 19,99 EUR,
  // 10000 pour 10 000 XOF) afin d'éviter toute erreur d'arrondi décimal.
  priceMinorUnits: number;
  currency: Iso4217CurrencyCode;  // Validé par Zod contre les devises activées sur Chariow
  features: string[];             // Caractéristiques clés
  deliverables: Array<{           // Formats et contenus livrés
    label: string;
    format: string;
    details?: string;
  }>;
  prePurchaseInfo: string;        // Prérequis, compatibilité, modalités de livraison Chariow
  images: Array<{
    mediaId: string;
    alt: string;
    order: number;
  }>;
  // Facultatif lorsque status === 'draft'.
  // OBLIGATOIRE et validé sur les domaines officiels Chariow observés dès status === 'published'.
  chariowPaymentUrl?: string;
  chariowProductId?: string;      // Champ optionnel réservé pour Palier 2
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    ogImageMediaId?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface EditorialPage {
  slug: 'a-propos' | 'contact' | 'faq' | 'mentions-legales' | 'politique-de-confidentialite' | 'cgv';
  title: string;
  bodyMarkdown: string;
  faqItems?: Array<{ question: string; answerMarkdown: string }>;
  seo: { metaTitle?: string; metaDescription?: string };
  updatedAt: string;
}

export interface ThemeConfig {
  schemaVersion: 1;
  colors: {
    background: string;
    surface: string;
    text: string;
    mutedText: string;
    primary: string;
    primaryText: string;
    accent: string;
    border: string;
  };
  typography: {
    // Polices système ou polices web WOFF2 auto-hébergées (aucun appel tiers Google Fonts)
    headingFont: 'system-sans' | 'inter' | 'lora' | 'plus-jakarta';
    bodyFont: 'system-sans' | 'inter' | 'source-sans';
    baseSizePx: 15 | 16 | 17;
  };
  layout: {
    borderRadius: 'none' | 'sm' | 'md' | 'lg';
    containerWidth: 'normal' | 'wide';
    sectionSpacing: 'compact' | 'normal' | 'airy';
  };
  updatedAt: string;
}

export interface SectionConfig {
  id: string;
  type: 'hero' | 'featured_products' | 'categories_grid' | 'benefits' | 'text_image' | 'faq_preview' | 'cta';
  visible: boolean;
  variant: string;                // Ex. "columns-3", "split-left", "centered"
  settings: Record<string, unknown>; // Validé par union discriminée Zod selon `type`
}

export interface PageLayout {
  schemaVersion: 1;
  sections: SectionConfig[];
  updatedAt: string;
}

export interface RestoreCommitReceipt {
  jobId: string;
  stagedDraftVersionId: string;
  stagedPublishedVersionId?: string;
  stagedRetainedSnapshotIds: string[];
  switchedAt: string;             // Horodatage ISO 8601 de la bascule atomique sur state/root-manifest.json
  // Renseignés lors de la clôture sans jamais transformer artificiellement `failed` en `succeeded` :
  finalStatus?: 'completed' | 'completed_with_cdn_purge_failure';
  cdnPurgeStatusAtFinalization?: 'not_required' | 'succeeded' | 'failed';
  legacyCleanupAuthorizationReason?: 'cdn_purge_succeeded' | 'cdn_purge_not_required' | 'retention_window_expired';
  legacyCleanupAuthorizedAt?: string; // Date ISO 8601 d'autorisation effective du nettoyage des anciennes versions
  finalizedAt?: string;           // Renseigné uniquement après clôture (`completed` ou `completed_with_cdn_purge_failure`)
  retainUntil: string;            // Conservation minimale (ex. >= 24 h après clôture) avant purge du reçu
}

export interface RootStateManifest {
  schemaVersion: 1;
  activeDraftVersionId: string;     // Pointe vers drafts/<draftVersionId>.json (immuable)
  publishedVersionId: string;       // Pointe vers snapshots/<publishedVersionId>.json (immuable)
  retainedSnapshotIds: string[];    // Jusqu'aux 10 derniers snapshots conservés
  // Preuves durables de bascule de restauration écrites atomiquement dans la même mutation
  // conditionnelle sur state/root-manifest.json. Toute édition, publication ou rollback
  // ultérieur doit préserver ces reçus tant que `finalizedAt` est absent ou `now <= retainUntil`.
  restoreCommitReceipts: RestoreCommitReceipt[];
  draftChecksumSha256: string;
  publishedChecksumSha256: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  // Stratégie d'immuabilité stricte des médias et contrat de route `/media/[id]?v=<sha256>` :
  // - Chaque version d'image reçoit une clé unique `images/<mediaId>/<sha256>.<ext>`.
  // - Un objet média existant n'est JAMAIS écrasé lors d'un remplacement ou d'une restauration.
  // - Tout nouvel objet média est écrit dans Netlify Blobs avec `onlyIfNew: true`.
  // - `blobKey` pointe vers la clé exacte de cette version de l'image.
  // - `/media/[id]` exige le paramètre `v` (`^[a-f0-9]{64}$`) pour les URL versionnées, résout
  //   strictement le couple `(id, v)` (refus 400/404 sinon), ne sert jamais une version plus récente
  //   sous une ancienne empreinte, et conserve les anciennes versions selon snapshots et caches CDN.
  // - Règle d'harmonisation extension / type MIME : `blobKey`, `extension`, `mimeType`
  //   et l'en-tête HTTP Content-Type doivent refléter fidèlement le format réel vérifié.
  blobKey: string;                // Clé immuable exacte "images/<mediaId>/<sha256>.<ext>" dans spn-<env>-shop-media
  sha256: string;                 // Empreinte SHA-256 exacte du contenu binaire de cette version
  filename: string;
  extension: 'webp' | 'avif' | 'png' | 'jpeg';
  mimeType: 'image/webp' | 'image/avif' | 'image/png' | 'image/jpeg';
  width: number;
  height: number;
  sizeBytes: number;
  alt: string;
  createdAt: string;
}
```

---

## 6. Stratégie de stockage, de cache, de brouillons et de sauvegarde

### 6.1 Organisation des stores Netlify Blobs, région, statut Beta et alternatives
*Limites vérifiées dans la documentation Netlify Blobs :* nom de store ≤ 64 octets, clé ≤ ~600 octets, métadonnées ≤ 2 Ko, objet ≤ 5 Go.
* **Note importante sur le statut et la région de Netlify Blobs** :
  - **Statut Beta** : Netlify Blobs est actuellement présenté comme **Beta** dans la documentation des plans Netlify. Il est conservé comme **choix initial proposé sous réserve des tests réels en Deploy Preview** (étapes 3 et 5).
  - **Choix explicite de région (séparation Blobs vs Functions)** :
    - La **région Netlify Blobs (`BLOBS_REGION`)** et la **région des Netlify Functions** sont deux paramètres distincts ;
    - Pour **Netlify Blobs**, **`eu-central-1`** correspond à **Francfort** (tandis que le stockage global sans région précisée utilise par défaut **`us-east-2`**) ;
    - Pour les **Netlify Functions**, **`fra`** correspond à **Francfort** (réglage disponible uniquement sur les plans **Pro / Enterprise** ; sur le plan **Free**, la région d'exécution des fonctions est gérée par défaut par Netlify) ;
    - Le choix d'une région Blobs **ne déplace pas automatiquement** les fonctions serveur ;
    - **Chaque appel au store** (centralisé dans `src/lib/storage/blobs.ts` via `BLOBS_REGION`) doit systématiquement reprendre **la même région explicitement configurée** : omettre `region` sur un seul appel `getStore()` bascule silencieusement vers `us-east-2` et fait apparaître le store comme vide. Toute valeur non supportée lève `InvalidBlobsRegionError` avant requête (validation *fail-fast* au démarrage) ;
    - **Migration ultérieure** : changer de région Blobs ne déplace pas automatiquement les données existantes ; une migration explicite (export complet puis réimportation vers la nouvelle région) serait nécessaire ;
    - Le choix définitif de `BLOBS_REGION` est une **décision à prendre avant la création des stores à l'étape 3** ; **aucune résidence complète des données dans l'Union européenne ne doit être promise** (les fonctions sur Free, le CDN Edge, Netlify Forms ou d'autres composants peuvent opérer hors UE).
  - **Alternative documentée : Netlify Database (PostgreSQL)** : Netlify propose également **Netlify Database** (PostgreSQL serverless basé sur Neon). Sur les offres à crédits (où l'offre **Free** dispose de **300 crédits mensuels partagés au niveau de l'équipe entre ses projets**), sa facturation officielle est de **10 crédits par unité de calcul consommée** (selon les unités de calcul allouées et le temps d'activité effectif) et **20 crédits par Go de bande passante sortante** *(bande passante facturée séparément)*, avec **1 unité de calcul minimale sur Free**, **une limite Free de 48 unités de calcul par base et par période de facturation**, et une **mise en veille automatique après 5 minutes d'inactivité sur Free et Personal** *(non modifiable sur ces offres)*. **Calcul explicatif :** `48 unités de calcul Database × 10 crédits = 480 crédits théoriques` — ce plafond de 48 unités par base ne représente donc **pas** 48 unités comprises gratuitement dans le forfait Free de 300 crédits, et les autres usages de l'équipe (Serverless Functions, Edge Functions via Web Requests, bande passante, builds) réduisent encore le budget disponible pour Database. À l'inverse, Netlify Blobs relève d'un stockage objet (sans lui attribuer de coût Database spécifique). Netlify Database constitue la recommandation officielle Netlify pour les données relationnelles/transactionnelles (sessions, compteurs exacts, Palier 2) ; **elle ne remplace pas automatiquement le choix provisoire Blobs en V1 sans justification ni arbitrage explicites**.
* **Règle impérative d'isolation des données (deux projets Netlify distincts + défense logique)** :
  - *Constat officiel documenté Netlify* : les stores ouverts avec `getStore()` sont des **stores globaux au site** accessibles depuis les différents contextes de déploiement d'un même projet (`production`, `deploy-preview`, `branch-deploy`). Les préfixes `spn-prod-*` et `spn-preview-*`, associés aux contrôles `BUILD_DEPLOY_CONTEXT` et `BLOBS_ENV_SCOPE`, constituent une **isolation logique au niveau de l'application** et **non une séparation d'autorisations garantie par Netlify**.
  - **Décision d'architecture retenue — deux projets Netlify distincts** : compte tenu de l'exigence de protection absolue des données de production, **un projet Netlify distinct est retenu pour les essais** (**Projet Production** et **Projet Essais / Test**), avec `siteID`, stores Blobs et variables d'environnement entièrement séparés. **Aucun jeton ni identifiant de production ne doit être exposé au projet de test.**
  - **Défense en profondeur applicative conservée (isolation logique par préfixes et contexte)** :
    - **Projet Production (`main`)** : `spn-prod-shop-content`, `spn-prod-shop-media`, `spn-prod-admin-sessions`, `spn-prod-auth-ratelimit` ;
    - **Projet Essais (Deploy Previews et Branch Deploys)** : `spn-preview-shop-content`, `spn-preview-shop-media`, `spn-preview-admin-sessions`, `spn-preview-auth-ratelimit` *(ou stores jetables par déploiement via `getDeployStore()`)* ;
    - **Développement local** : `spn-dev-shop-content`, `spn-dev-shop-media`, `spn-dev-admin-sessions`, `spn-dev-auth-ratelimit` (dans le bac à sable local Netlify Dev).
  - **Sélection côté serveur en mode *fail-closed* (point critique sur `CONTEXT`)** :
    - *Fait officiel Netlify vérifié* : `CONTEXT` (`production`, `deploy-preview`, `branch-deploy`) est fourni par Netlify au **build-time** uniquement, et **n'est pas disponible par défaut au runtime des Netlify Functions** (qui ne reçoivent par défaut que `URL`, `SITE_NAME`, `SITE_ID`).
    - `src/lib/storage/blobs.ts` exige donc la **double validation concordante** de **`BUILD_DEPLOY_CONTEXT`** (injecté au build depuis `process.env.CONTEXT` via `astro.config.mjs`) et de **`BLOBS_ENV_SCOPE`** (variable Netlify scopée aux `Functions` : `production` exclusivement sur le Projet Production, `preview` sur le Projet Essais, `dev` en local `.env`). Sans `BUILD_DEPLOY_CONTEXT === 'production'` **et** `BLOBS_ENV_SCOPE === 'production'`, aucun store `spn-prod-*` ne peut être ouvert. Tout appel direct à `getStore()` hors `src/lib/storage/blobs.ts` est interdit par ESLint.
* **Store contenus (`spn-prod-shop-content` / `spn-preview-shop-content`)** :
  - `state/root-manifest.json` : pointeur racine unique (`RootStateManifest`) référençant le brouillon actif (`activeDraftVersionId`), le snapshot publié actif (`publishedVersionId`), les instantanés conservés (`retainedSnapshotIds`) et les preuves durables de commit (`restoreCommitReceipts`) ;
  - `drafts/<draftVersionId>.json` : états complets immuables en cours d'édition (settings, categories, products, pages, theme, homeLayout, mediaRegistry) ;
  - `snapshots/<publishedVersionId>.json` : instantanés immuables des versions publiées (les 10 derniers conservés) ;
  - `backups/pre-restore-<timestamp>.json` : sauvegarde automatique avant toute restauration (max 5 conservées).
* **Store médias publics (`spn-prod-shop-media` / `spn-preview-shop-media`)** :
  - **`images/<mediaId>/<sha256>.<ext>`** (clé versionnée strictement immuable, écrite uniquement avec **`onlyIfNew: true`**, référencée avec précision par `MediaAsset.blobKey` en harmonie avec `MediaAsset.sha256`, `extension` et `mimeType`) : **uniquement** les images publiques de vitrine (fiches produits, sections, logo). **Une image existante n'est jamais écrasée lors d'un remplacement ou d'une restauration**, et la route `/media/[id]?v=<sha256>` exige `v` et résout exactement le couple `(id, v)` sans jamais servir la dernière image active sous une ancienne empreinte (refus `400`/`404` sinon). **Interdiction absolue d'y stocker un produit numérique livrable privé.**
* **Store sessions (`spn-prod-admin-sessions` / `spn-preview-admin-sessions`)** : sessions d'administration mono-utilisateur actives — **choix provisoire en V1 uniquement si ses limites sont explicitement acceptées** *(ne constitue pas la recommandation officielle Netlify, qui privilégie Netlify Database ; distinction et critères de migration détaillés en section 7.5)*.
* **Store limitation connexions (`spn-prod-auth-ratelimit` / `spn-preview-auth-ratelimit`)** : compteurs anti-bruteforce en *best-effort* applicatif — **choix provisoire complémentaire en V1** *(distinct des sessions, non transactionnel sous burst concurrent malgré `onlyIfMatch` ; à combiner avec l'Edge Function `rateLimit` et/ou à migrer vers Netlify Database selon les critères de la section 7.5)*.

### 6.2 Cohérence éventuelle vs forte, atomicité mono-clé et écritures conditionnelles par ETags
*Faits documentés Netlify Blobs :* par défaut, Netlify Blobs fonctionne en **cohérence éventuelle** (les nouveaux blobs sont disponibles immédiatement globalement, mais les mises à jour et suppressions sur une clé existante se propagent jusqu'en **60 secondes** ; sans protection conditionnelle, les écritures concurrentes suivent une règle *last write wins*). Une option **`consistency: 'strong'`** existe par store ou par lecture, ainsi que des primitives d'**écritures conditionnelles** atomiques basées sur les ETags : **`getWithMetadata()`**, **`onlyIfMatch`** et **`onlyIfNew`**. **Point d'architecture critique : Netlify Blobs garantit l'atomicité conditionnelle uniquement sur une clé individuelle**, et ne fournit aucune transaction atomique globale multi-objets ni transaction de base de données entre plusieurs clés ou stores (`onlyIfMatch` est une garde optimiste mono-clé et **ne transforme pas Blobs en base transactionnelle**).

**Architecture retenue (motif pointeur racine + objets et médias versionnés immuables) :**
1. **Lectures/écritures critiques toujours en `consistency: 'strong'`** :
   - Espace `/admin/*`, `/admin/apercu`, `/api/admin/*`, la clé `state/root-manifest.json`, les stores `spn-<env>-admin-sessions` et `spn-<env>-auth-ratelimit` utilisent systématiquement `getStore({ name, region: BLOBS_REGION, consistency: 'strong' })` via `src/lib/storage/blobs.ts`.
2. **Initialisation (*bootstrap*) sûre d'un store vierge** :
   - Lorsque `state/root-manifest.json` est encore absent sur un nouvel environnement, le serveur génère d'abord le premier brouillon immuable (`drafts/<initialDraftVersionId>.json`) et le premier instantané publié initial (`snapshots/<initialPublishedVersionId>.json`) avec **`onlyIfNew: true`**, puis crée **`state/root-manifest.json`** (`RootStateManifest`, `restoreCommitReceipts: []`) avec **`onlyIfNew: true`**. En cas de concurrence à l'initialisation (`onlyIfNew` refusé), le serveur relit simplement `state/root-manifest.json` déjà initialisé.
3. **Écritures immuables (états + médias), bascule atomique et conservation des reçus `restoreCommitReceipts`** :
   - Toute lecture de travail commence par `store.getWithMetadata('state/root-manifest.json', { consistency: 'strong', type: 'json' })`, qui retourne `{ data, etag, metadata }`, suivie de la lecture des objets immuables référencés (`drafts/<activeDraftVersionId>.json`, `snapshots/<publishedVersionId>.json`) et de leurs `MediaAsset.blobKey` (`images/<mediaId>/<sha256>.<ext>`).
   - Lors de tout ajout/remplacement d'image (`POST /api/admin/media`), modification de brouillon (`PUT /api/admin/draft`), publication, rollback ou restauration, les nouvelles images (`images/<mediaId>/<sha256>.<ext>`) et les **nouvelles clés d'état versionnées immuables** (`drafts/<newDraftVersionId>.json` et/ou `snapshots/<newPublishedVersionId>.json`) sont d'abord écrites avec **`onlyIfNew: true`**, sans jamais écraser une image ou version existante ni altérer l'état actif.
   - L'activation du nouvel état s'effectue ensuite par **une seule écriture conditionnelle atomique sur la clé unique `state/root-manifest.json`** via `onlyIfMatch: expectedRootEtag` (ou `onlyIfNew: true` à l'initialisation). **Règle impérative :** toute écriture sur `state/root-manifest.json` (`draft.ts`, `publish.ts`, `rollback.ts`, `restore-commit.ts`) **doit préserver** toutes les entrées de `restoreCommitReceipts` tant que `finalizedAt` est absent ou que `now <= retainUntil`.
   - **Gestion explicite des conflits et nouvelles tentatives** :
     - Sur les éditions humaines du brouillon, si `onlyIfMatch` sur `state/root-manifest.json` échoue (ETag modifié par un autre onglet ou une autre requête), le serveur renvoie `409 Conflict` avec le nouvel état/ETag afin d'inviter l'utilisateur à recharger avant de réappliquer sa modification sans écrasement silencieux.
     - Sur les écritures techniques internes à une clé unique (par ex. suivi *best-effort* `spn-<env>-auth-ratelimit` étudié en section 7.5), une boucle bornée de nouvelles tentatives (ex. maximum 3 tentatives avec relecture `getWithMetadata()` puis réécriture `onlyIfMatch`) limite les collisions sans prétendre offrir l'atomicité d'une base SQL.
   - **Conservation et nettoyage différé des anciennes clés** : les anciennes clés `drafts/*`, `snapshots/*` et `images/<mediaId>/<sha256>.<ext>` restent intégralement accessibles tant qu'un brouillon actif, le manifeste publié, un snapshot conservé **ou une fenêtre de rétention de cache CDN post-publication/post-restauration** les référence ; leur suppression n'est autorisée **qu'après confirmation de la bascule** de `state/root-manifest.json`, **réussite de la purge CDN (ou dépassement de la fenêtre de rétention sécurité)** et **vérification exhaustive de toutes les références**.
4. **Publication par snapshots immuables (`onlyIfNew`) et lectures cohérentes** :
   - Lors du clic sur **Publier** (`POST /api/admin/publish`) :
     1. Le serveur lit `state/root-manifest.json` et le brouillon actif `drafts/<activeDraftVersionId>.json` en `consistency: 'strong'`, puis valide l'intégralité des données via Zod (dont la présence obligatoire d'un lien Chariow valide pour tout produit `published` et l'existence des clés médias `MediaAsset.blobKey` référencées).
     2. Il écrit un **nouveau** blob immuable `snapshots/<newPublishedVersionId>.json` avec **`onlyIfNew: true`** (disponible immédiatement partout sans délai de 60 s).
     3. Il bascule `publishedVersionId` (et `retainedSnapshotIds`, tout en **préservant `restoreCommitReceipts`**) dans **`state/root-manifest.json`** via **`onlyIfMatch`** sur l'ETag du pointeur racine.
     4. Il déclenche l'invalidation du cache CDN via `purgeCache({ tags })` ; un éventuel nettoyage des snapshots hors rétention et médias orphelins reste subordonné à la réussite de la purge CDN (ou à l'écoulement de la fenêtre de sécurité CDN) et à la vérification exhaustive des références.
   - Lors d'un *cache miss* CDN (ou sur `/admin/apercu`), l'application résout toujours la version active depuis `state/root-manifest.json` lu en `{ consistency: 'strong' }`, puis lit uniquement le blob immuable référencé et ses `MediaAsset.blobKey` exactes : aucun visiteur ni administrateur ne peut jamais observer un mélange entre ancienne et nouvelle version, ni un état partiellement écrit présenté comme complet.

### 6.3 Stratégie de cache CDN et invalidation (`purgeCache`)
- **En-têtes des pages publiques (catalogue, fiches, accueil, pages légales, sitemap)** :
  - `Cache-Control: public, max-age=0, must-revalidate` *(évite qu'un navigateur ne conserve une version périmée après publication)* ;
  - `Netlify-CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=60` *(cache sur le Edge CDN Netlify pour économiser compute et requêtes)* ;
  - **`Netlify-Cache-Tag` préfixé par environnement** *(recommandé par Netlify car automatiquement retiré avant l'envoi au navigateur)* : étiquetage granulaire isolant Production et Previews, par exemple `prod:site-global,prod:theme,prod:products,prod:product-<slug>` en Production et `preview:...` en Preview/Branch.
- **En-têtes et contrat strict des médias publics (`/media/[id]?v=<sha256>`)** :
  - La route `/media/[id]` exige le paramètre `v` (`^[a-f0-9]{64}$`) pour les URL versionnées (`400 Bad Request` + `Cache-Control: no-store` si absent ou invalide) et résout **uniquement** le `MediaAsset.blobKey` (`images/<mediaId>/<sha256>.<ext>`) correspondant exactement à `(id, v)` dans les métadonnées autorisées (version publiée active, 10 snapshots conservés, fenêtre de rétention CDN post-purge, ou brouillon actif via session admin sur `/admin/apercu`).
  - **Zéro substitution :** une ancienne URL `/media/<id>?v=<ancienSha256>` ne reçoit **jamais** la dernière version active de l'image ; toute empreinte inconnue, non autorisée ou expirée reçoit `404 Not Found` (`Cache-Control: no-store`).
  - Seule une réponse vérifiée `200 OK` est servie avec `Cache-Control: public, max-age=31536000, immutable` et `Netlify-CDN-Cache-Control: public, max-age=31536000, immutable`.
- **En-têtes de l'administration (`/admin/*`, `/api/admin/*`)** :
  - `Cache-Control: private, no-store, max-age=0` et `Netlify-CDN-Cache-Control: no-store`.
- **Invalidation à la publication, isolation CDN et vérification (`purgeCache` + `Cache-Status`)** :
  - `POST /api/admin/publish` et `POST /api/admin/rollback` appellent l'API officielle documentée **`import { purgeCache } from "@netlify/cache"`** avec **`purgeCache({ tags: [...] })`**.
  - **Utilisation obligatoire de `deployAlias` en Preview et Branch Deploy** : la documentation officielle Netlify décrit le paramètre **`deployAlias`** sur `purgeCache()` afin de cibler exclusivement le déploiement concerné. En **Deploy Preview** et **Branch Deploy**, la purge **doit obligatoirement** passer **`deployAlias`** (avec des tags préfixés `preview:*`) ; en Production, seuls les tags `prod:*` sont purgés. Aucune Preview ne peut ainsi invalider le cache CDN de Production.
  - **Vérification du contexte et des jetons sous Astro / `@astrojs/netlify`** : la documentation indique que Netlify fournit automatiquement le contexte de site et le jeton de purge aux fonctions exécutées sur son infrastructure, mais **il faudra vérifier concrètement en Deploy Preview comment le runtime Astro + `@astrojs/netlify` transmet ces informations (`siteID`, `token`, `deployAlias`) à `purgeCache()`** (avec variable optionnelle `NETLIFY_PURGE_TOKEN` prévue uniquement si un jeton explicite s'avérait nécessaire). Ne pas supposer que l'accès fonctionne sans test préalable.
  - **Gestion des erreurs de purge** : `purgeCache({ tags })` est systématiquement encapsulé dans un bloc `try/catch`. Si l'appel échoue ponctuellement, la publication dans Netlify Blobs reste enregistrée, l'interface admin affiche un avertissement explicite avec un bouton **« Relancer la purge CDN »**, et le TTL CDN borné (3600 s) assure la convergence automatique.
  - **Contrôle avec `Cache-Status` et absence d'hypothèse d'instantanéité** : le comportement réel de mise en cache (`Hit`, `Miss`, `N/A`, Edge/Durable cache) et le délai effectif de propagation après `purgeCache({ tags })` devront être **mesurés et contrôlés en Deploy Preview via `Cache-Status`**. La propagation de l'invalidation du cache ne doit pas être présentée comme instantanée sans test préalable.

### 6.4 Sauvegarde complète, limites des fonctions Netlify et transfert fractionné
1. **Historique glissant automatique** : conservation des **10 derniers snapshots publiés** (`snapshots/<versionId>.json`) dans le store contenus du contexte courant, permettant un retour arrière en 1 clic depuis `/admin`.
2. **Règle stricte d'immuabilité et de non-suppression des images référencées** :
   - Toute image importée ou restaurée reçoit une clé immuable unique `images/<mediaId>/<sha256>.<ext>` écrite avec **`onlyIfNew: true`** ; **aucune image existante n'est jamais écrasée** lors d'un remplacement ou d'une restauration.
   - Avant toute suppression d'une image dans `/admin/medias` (ou lors du nettoyage post-restauration), le serveur vérifie **toutes les références à `MediaAsset.blobKey`** dans le brouillon actif (`drafts/<activeDraftVersionId>.json`), dans l'instantané publié actif (`snapshots/<publishedVersionId>.json` pointé par `state/root-manifest.json`), dans **l'ensemble des instantanés conservés** (`snapshots/*`) et vis-à-vis de la **fenêtre de rétention CDN des pages mises en cache** susceptibles d'appeler `/media/[id]?v=<sha256>`.
   - **Toute clé image encore référencée par au moins un brouillon actif, une version publiée, un snapshot conservé ou un cache CDN actif reste intacte et accessible**, afin de garantir l'intégrité des rollbacks et des pages en cache. Le nettoyage n'est autorisé qu'après réussite de la purge CDN (ou écoulement de la fenêtre de rétention sécurité) et vérification exhaustive de toutes les références.
3. **Limites des fonctions Netlify (transfert ET durée d'exécution) — règle de conception** :
   - **Durée d'exécution synchrone maximale** : **60 secondes** ;
   - ***Background Functions* (mode asynchrone natif Netlify — évolution future hors V1)** : disponibles sur les **offres à crédits Netlify (y compris Free, Personal et Pro) ainsi que sur Enterprise**, avec une durée maximale d'exécution de **15 minutes**, une **charge utile maximale de 256 Ko** et une **réponse HTTP initiale `202 Accepted`** lors de l'invocation asynchrone. **Précision d'architecture stricte :** une route API Astro ordinaire (`src/pages/api/admin/backup/restore-step.ts`) n'est **jamais** une *Background Function* native ; une *Background Function* exige une fonction Netlify dédiée, placée séparément (ex. `netlify/functions/restore-step-background.mts`) et configurée explicitement avec `background: true` ;
   - Requête / réponse tamponnée : **6 Mo** ;
   - Réponse en streaming : **20 Mo** ;
   - Requête binaire entrante : **environ 4,5 Mo effectifs**.
   - **Interdictions absolues** : ne jamais charger une archive ZIP de taille illimitée en mémoire dans une fonction synchrone, ne jamais prétendre exécuter une transaction atomique globale multi-objets dans Netlify Blobs, ne jamais présenter une route Astro ordinaire comme une *Background Function*, et en cas d'activation ultérieure d'une *Background Function*, ne jamais dépasser **256 Ko** de charge utile de déclenchement (les fichiers restent dans Netlify Blobs ; seul `jobId` + métadonnées minimales sont transmis).
4. **Exportation complète (`GET /api/admin/backup/export` et `export-part.ts`)** :
   - Contenu de la sauvegarde : pointeur racine (`state/root-manifest.json`), brouillon actif (`drafts/<activeDraftVersionId>.json`), instantanés conservés (`snapshots/*.json`), paramètres et thèmes (`SiteSettings`, `ThemeConfig`, `PageLayout`), métadonnées `MediaAsset[]` (incluant les clés exactes `blobKey` de forme `images/<mediaId>/<sha256>.<ext>` et `sha256`) et **fichiers images publics réellement stockés dans le store médias du contexte courant** (avec extension et type MIME réels).
   - **Mode direct ou fractionné selon la taille** :
     - Si le volume total reste strictement sous les seuils sûrs de taille et de temps (ex. ≤ 4 Mo en tamponné, ou ≤ 15 Mo en streaming contrôlé < 60 s), téléchargement direct d'une archive `.zip` avec manifeste + empreintes `SHA-256` ;
     - Au-delà, **exportation fractionnée par parties** : génération d'un manifeste de sauvegarde puis téléchargement séquentiel de parties bornées (≤ 4 Mo chacune via `export-part.ts`), évitant tout dépassement mémoire, plafond 6 Mo / 20 Mo ou timeout 60 s.
   - **Exclusion impérative** : l'archive ne contient **jamais** de produit numérique livrable privé, ni de variable d'environnement, ni de mot de passe ou secret. Le propriétaire conserve ses sauvegardes en lieu sûr **en dehors du dépôt Git**.
5. **Restauration reprenable par lots (`restore-init.ts`, `restore-part.ts`, `restore-step.ts`, `restore-commit.ts`) — preuve durable de commit et nettoyage encadré** :
   - **Confinement strict Production / Essais** : toutes les opérations passent par `src/lib/storage/blobs.ts` sur le projet Netlify et les stores du contexte vérifié ; `manifest.json` de l'archive inclut `sourceEnvironment` pour empêcher toute confusion d'environnement.
   - **Périmètre V1 effectif pour le traitement des lots (synchrone par défaut vs évolution future)** :
     - **En V1, seuls les lots synchrones bornés (< 60 s par appel) exécutés via la route Astro `src/pages/api/admin/backup/restore-step.ts` sont implémentés.**
     - Le recours à une *Background Function* Netlify native constitue uniquement une **évolution future non implémentée en V1** : si elle était ajoutée après la V1, elle reposerait sur la fonction distincte `netlify/functions/restore-step-background.mts` (`background: true`, limite 15 min), déclenchée par l'endpoint admin authentifié avec uniquement `jobId` et des métadonnées minimales (**≤ 256 Ko**), tandis que les parties d'archive resteraient stockées dans Netlify Blobs (`tmp/restore/<jobId>/*`) et que la fonction appliquerait sa propre authentification serveur hors `src/middleware.ts`.
   - **Modèle persistant d'état `tmp/restore/<jobId>/job.json` (`consistency: 'strong'`)** :
     - Enregistre l'avancement complet de manière à distinguer sans ambiguïté chaque phase et à séparer nettoyage des fichiers temporaires et nettoyage des anciennes versions :
       - `status` : `'initialized' | 'uploading' | 'staging' | 'prepared' | 'manifest_switched' | 'awaiting_final_cleanup' | 'completed' | 'completed_with_cdn_purge_failure' | 'failed'` ;
       - `manifestSwitched: boolean`, `switchedAt?: string` ;
       - `cdnPurgeStatus` : `'not_required' | 'pending' | 'succeeded' | 'failed'` *(résultat réel conservé tel quel — **ne jamais transformer artificiellement `'failed'` en `'succeeded'`** ; plus `cdnPurgedAt?: string`, `cdnPurgeError?: string`)* ;
       - `tempCleanupStatus` : `'pending' | 'succeeded' | 'failed'` *(suppression des morceaux temporaires `tmp/restore/<jobId>/part-*`)* ;
       - `legacyCleanupStatus` : `'deferred' | 'pending' | 'succeeded' | 'failed'` *(suppression des anciennes clés `drafts/*`, `snapshots/*` et `images/<mediaId>/<sha256>.<ext>`)* ;
       - `legacyCleanupAuthorizationReason` : `'none' | 'cdn_purge_succeeded' | 'cdn_purge_not_required' | 'retention_window_expired'` *(motif exact d'autorisation du nettoyage définitif)* ;
       - `legacyCleanupAuthorizedAt?: string` *(date ISO 8601 exacte à laquelle le nettoyage définitif est devenu autorisé)*, `legacyCleanupEligibleAfter?: string`, `cleanupError?: string` ;
       - `stagedDraftVersionId`, `stagedPublishedVersionId`, `stagedRetainedSnapshotIds`, `expectedRootEtag` *(ETag initialement relevé avant bascule)*, `targetCdnTags`, `preRestoreBackupKey`, `expectedParts`, `receivedParts[]` (avec `SHA-256`), `processedEntriesCount`, `totalEntries`, curseur de lot courant et `expiresAt`.
     - En cas de coupure réseau ou de timeout avant confirmation, le client admin relance de façon **idempotente** sans ré-uploader les parties déjà vérifiées.
   - **Séquence en 4 opérations (aucune fenêtre de perte entre `state/root-manifest.json` et `job.json` ; aucune suppression prématurée après échec CDN)** :
     1. **`restore-init.ts`** : crée `jobId`, relève l'ETag courant de `state/root-manifest.json` (`expectedRootEtag`), valide les plafonds déclarés et crée la pré-sauvegarde d'urgence (`backups/pre-restore-<timestamp>.json`, max **5** conservées) avant toute modification.
     2. **`restore-part.ts`** : reçoit chaque morceau ≤ 3 Mo (sous la limite entrante ~4,5 Mo), vérifie son empreinte **`SHA-256`** et le stocke sous **`tmp/restore/<jobId>/part-<n>`**.
     3. **`restore-step.ts`** (lots synchrones bornés < 60 s en V1) : traite un lot d'entrées/médias : validation anti-**Zip Slip** (rejet de `..`, chemins absolus, caractères nuls, liens symboliques), anti-**Zip Bomb** (lecture bornée en flux, arrêt dès dépassement de taille déclarée/plafond, ratio excessif), vérification **plafonds globaux** (ex. ≤ 500 fichiers, ≤ 50 Mo décompressés), contrôle `SHA-256` et validation binaire/MIME/dimensions de chaque image publique. Chaque image restaurée est écrite sous sa **clé immuable `images/<mediaId>/<sha256>.<ext>` avec `onlyIfNew: true`** (réutilisation idempotente sans erreur si cette empreinte exacte existe déjà, et **jamais d'écrasement d'une clé active**). Les nouveaux objets immuables `drafts/<restoredDraftVersionId>.json` et `snapshots/<restoredPublishedVersionId>.json` référencent explicitement ces `MediaAsset.blobKey` exactes et sont écrits avec `onlyIfNew: true` sans jamais modifier `state/root-manifest.json`. Une fois 100 % des lots traités, `job.json` passe à `status: 'prepared'`, `cdnPurgeStatus` à `'pending'` (ou `'not_required'`), `tempCleanupStatus` à `'pending'`, `legacyCleanupStatus` à `'deferred'` et `legacyCleanupAuthorizationReason` à `'none'`.
     4. **`restore-commit.ts` (preuve durable dans `state/root-manifest.json`, reprise post-concurrence et nettoyage en deux temps)** :
        - **Étape A — Preuve durable atomique (`RestoreCommitReceipt`) et détection de bascule** :
          - Lors de la bascule initiale, l'écriture conditionnelle unique sur **`state/root-manifest.json`** (`onlyIfMatch: expectedRootEtag`, ou `onlyIfNew: true` sur store vierge) active les nouveaux pointeurs **et ajoute simultanément dans le même objet** le reçu `RestoreCommitReceipt` (`jobId`, `stagedDraftVersionId`, `stagedPublishedVersionId`, `stagedRetainedSnapshotIds`, `switchedAt`, `retainUntil`) dans `rootManifest.restoreCommitReceipts`. Il n'existe donc aucune fenêtre entre l'activation des données et la preuve durable du commit.
          - À chaque appel (initial ou reprise après interruption de `job.json`, perte HTTP ou publication ultérieure), `restore-commit.ts` relit `job.json` et `state/root-manifest.json` en `consistency: 'strong'` et recherche en priorité `jobId` dans **`rootManifest.restoreCommitReceipts`** :
            - **Si le reçu pour `jobId` est présent dans `state/root-manifest.json`** *(même si l'écriture de `job.json` a été interrompue juste après la bascule, ou si une édition, publication ou rollback ultérieur a déjà fait avancer `state/root-manifest.json` vers des versions et un ETag plus récents)* : la bascule est **prouvée acquise** ; **ne jamais retenter d'écriture conditionnelle avec l'ancien `expectedRootEtag` et ne jamais écraser les versions plus récentes**. `job.json` est synchronisé à `manifestSwitched: true`, `switchedAt: receipt.switchedAt` et `status: 'manifest_switched'`, puis la reprise continue directement aux étapes B et C.
            - **Si aucun reçu pour `jobId` ne figure dans `state/root-manifest.json`** : si l'ETag courant diffère de `expectedRootEtag`, **rejeter en `409 Conflict`** (protection intégrale contre une modification concurrente réelle avant bascule). Sinon, vérifier la présence et l'intégrité des médias `MediaAsset.blobKey` et des clés préparées, puis exécuter la bascule conditionnelle unique avec ajout du `RestoreCommitReceipt`, suivie de la mise à jour de `job.json`.
          - **Conservation du reçu** : toute mutation ultérieure de `state/root-manifest.json` (`draft.ts`, `publish.ts`, `rollback.ts`, restauration suivante) préserve obligatoirement chaque reçu tant qu'il n'est pas clôturé (`finalizedAt` absent) ou que `now <= retainUntil`. Une fois la restauration clôturée (`completed` ou `completed_with_cdn_purge_failure`), `restore-commit.ts` renseigne `finalStatus`, `cdnPurgeStatusAtFinalization`, `legacyCleanupAuthorizationReason`, `legacyCleanupAuthorizedAt`, `finalizedAt` et `retainUntil` (ex. ≥ 24 h après clôture) sur le reçu ; la purge du reçu n'est autorisée qu'une fois `finalizedAt` posé **et** `now > retainUntil`.
        - **Étape B — Purge CDN reprenable (`cdnPurgeStatus`)** : si `cdnPurgeStatus` vaut `'pending'` ou `'failed'`, exécuter `purgeCache({ tags: targetCdnTags, deployAlias? })` dans un `try/catch`. En cas de succès, enregistrer `cdnPurgeStatus: 'succeeded'`, `cdnPurgedAt` et fixer `legacyCleanupEligibleAfter = cdnPurgedAt + fenêtre de sécurité` (ex. 5 minutes). En cas d'échec, conserver **`cdnPurgeStatus: 'failed'`** (sans jamais le maquiller en `'succeeded'`), enregistrer `cdnPurgeError` et fixer `legacyCleanupEligibleAfter = switchedAt + fenêtre de rétention sécurité` (ex. ≥ 75 minutes, strictement supérieure au TTL public maximal `max-age=3600 + stale-while-revalidate=60` + marge). **Une erreur de purge CDN ne doit jamais faire croire que les données restaurées n'ont pas été activées** : la réponse HTTP et `/admin` confirment explicitement que la bascule dans Blobs est active (`manifestSwitched: true`), tout en permettant une reprise ultérieure.
        - **Étape C — Nettoyage en deux temps strictement encadré et clôture cohérente** :
          1. **Fichiers temporaires du job (`tempCleanupStatus`)** : dès que `manifestSwitched === true` est confirmé par le reçu, les morceaux d'upload `tmp/restore/<jobId>/part-*` peuvent être supprimés selon leur propre règle de sécurité, indépendamment de l'état CDN.
          2. **Autorisation et exécution du nettoyage des anciennes versions (`legacyCleanupStatus`)** : tant que `cdnPurgeStatus` vaut `'pending'` ou (`cdnPurgeStatus === 'failed'` avec `now < legacyCleanupEligibleAfter`), **aucune ancienne image `images/<mediaId>/<sha256>.<ext>` ni ancienne version encore susceptible d'être appelée par des pages en cache CDN ne doit être supprimée** (`legacyCleanupStatus` reste `'deferred'`, `status: 'awaiting_final_cleanup'`). Le nettoyage définitif n'est autorisé — avec enregistrement explicite de `legacyCleanupAuthorizationReason` et `legacyCleanupAuthorizedAt = now` — que dans l'un des trois cas suivants :
             - `cdnPurgeStatus === 'not_required'` (`legacyCleanupAuthorizationReason: 'cdn_purge_not_required'`) ;
             - `cdnPurgeStatus === 'succeeded'` et `now >= legacyCleanupEligibleAfter` (`legacyCleanupAuthorizationReason: 'cdn_purge_succeeded'`) ;
             - `cdnPurgeStatus === 'failed'` **mais** fenêtre de rétention sécurité entièrement écoulée `now >= legacyCleanupEligibleAfter` (`legacyCleanupAuthorizationReason: 'retention_window_expired'`).
             Avant toute suppression effective, `restore-commit.ts` **réinspecte l'état courant de `state/root-manifest.json`** (y compris toute publication plus récente), le brouillon actif, le snapshot publié et les 10 snapshots conservés : **toute clé encore référencée reste strictement interdite de suppression dans tous les cas**.
          3. **Clôture cohérente sans masquer un échec CDN** : dès que `manifestSwitched === true`, `tempCleanupStatus === 'succeeded'` et `legacyCleanupStatus === 'succeeded'` :
             - si `cdnPurgeStatus` vaut `'succeeded'` ou `'not_required'`, clôturer le job avec **`status: 'completed'`** et reporter `finalStatus: 'completed'` sur `RestoreCommitReceipt` ;
             - si `cdnPurgeStatus === 'failed'` et que le nettoyage a été terminé au titre de `'retention_window_expired'`, conserver `cdnPurgeStatus: 'failed'` tel quel et clôturer le job avec **`status: 'completed_with_cdn_purge_failure'`** (reporté dans `RestoreCommitReceipt` avec `cdnPurgeStatusAtFinalization: 'failed'`, `legacyCleanupAuthorizationReason: 'retention_window_expired'` et `legacyCleanupAuthorizedAt`). Si la purge avait échoué et que la fenêtre de rétention n'était pas encore écoulée, le job reste en `'awaiting_final_cleanup'` pour permettre soit une reprise réussie de la purge, soit le nettoyage et la clôture après expiration de la fenêtre.
   - **Nettoyage contrôlé en cas d'échec pré-bascule** : en cas d'annulation ou d'échec définitif avant création du reçu dans `state/root-manifest.json`, purge systématique de `tmp/restore/<jobId>/*` et des clés préparées non référencées, et purge opportuniste des tâches temporaires expirées (> 1 heure).

---

## 7. Sécurité complète

### 7.1 Protection de l'administration et authentification serveur
- `src/middleware.ts` intercepte **toutes** les routes `/admin/*` (excepté `/admin/login`) et `/api/admin/*` (excepté `/api/admin/login`).
- Toute requête non authentifiée vers `/api/admin/*` reçoit `401 Unauthorized` ; vers `/admin/*`, une redirection serveur `302` vers `/admin/login`.
- Toutes les pages `/admin/*` renvoient `X-Robots-Tag: noindex, nofollow` et `Cache-Control: private, no-store`.
- *Edge Gate éventuel sur `/api/admin/login` :* si la fonction dédiée `netlify/edge-functions/login-rate-limit.ts` (`rateLimit`) est activée, elle filtre les rafales IP/domaine au niveau Edge puis passe la requête autorisée à Astro via `return context.next()` sans se substituer au contrôle de `src/middleware.ts`.
- *Évolution future hors V1 :* si une fonction dédiée `netlify/functions/restore-step-background.mts` (`background: true`) était ajoutée après la V1, elle s'exécuterait hors `src/middleware.ts` et devrait impérativement implémenter son propre contrôle d'authentification et d'autorisation côté serveur.

### 7.2 Hachage du mot de passe
- Identifiants administrateur configurés **uniquement** via variables d'environnement Netlify (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`) — jamais dans le code source ni dans Blobs.
- Algorithme : **`scrypt`** via `node:crypto` (paramètres robustes, sel aléatoire 16 octets encodé avec le hash au format `scrypt$N$r$p$salt$hash`).
- Comparaison systématique en temps constant via `crypto.timingSafeEqual` (après dérivation identique) afin d'empêcher les attaques temporelles, y compris si l'e-mail est inconnu (exécution d'un hash factice).

### 7.3 Sessions sécurisées, expiration et nettoyage
- À la connexion réussie : création d'un identifiant de session opaque aléatoire de **256 bits** (`crypto.randomBytes(32).toString('hex')`).
- Enregistrement côté serveur dans le store `spn-<env>-admin-sessions` (`consistency: 'strong'`) contenant : `{ sessionIdHash, createdAt, lastActivityAt, absoluteExpiresAt, csrfToken, userAgentHash }`.
- Cookie transmis au navigateur :
  - Nom : `__Host-spn_session` en HTTPS production (`spn_session` en HTTP local `localhost`) ;
  - Attributs : `HttpOnly; Secure; SameSite=Lax; Path=/` ;
  - **Rotation d'identifiant** systématique à chaque nouvelle connexion ;
  - **Double expiration** : expiration par inactivité après **2 heures** (`lastActivityAt` rafraîchi avec lissage borné, ex. au plus 1 écriture toutes les 5 minutes pour limiter les écritures sur Blobs) et expiration absolue après **12 heures** ;
  - **Révocation immédiate, absence de TTL natif et statut provisoire sur Blobs** : lors du clic sur *Déconnexion*, suppression immédiate dans `spn-<env>-admin-sessions` et effacement du cookie, complétés par une **suppression paresseuse (*lazy cleanup*)** des sessions expirées à la lecture. **Précision impérative :** ce stockage des sessions dans Netlify Blobs **ne constitue pas la recommandation officielle Netlify** (qui recommande **Netlify Database**) ; il n'est retenu en V1 que comme **choix provisoire strictement limité à une administration mono-utilisateur (1 propriétaire, faible fréquence d'écriture)** et **uniquement si ses limites sont explicitement acceptées** (arbitrage et critères de migration en section 7.5).

### 7.4 Protection CSRF et contrôle d'origine
1. **Contrôle d'origine sur la route de connexion (`POST /api/admin/login`)** : vérification stricte de l'en-tête `Origin` (ou à défaut `Referer`) correspondant exactement à l'origine du site, afin de bloquer toute soumission de connexion depuis un site tiers (*Login CSRF*).
2. **Double contrôle sur toute requête mutante (`/api/admin/*` authentifiées)** en `POST`, `PUT`, `PATCH`, `DELETE` :
   - Vérification stricte de `Origin` (ou à défaut `Referer`) correspondant à l'origine du site ;
   - Présence d'un en-tête personnalisé `X-CSRF-Token` dont la valeur correspond (via `timingSafeEqual`) au `csrfToken` lié à la session serveur active (transmis aux îlots React via les propriétés serveur de la page `/admin/*.astro` authentifiée).

### 7.5 Réexamen du stockage des sessions et des compteurs de connexion (`spn-<env>-admin-sessions` et `spn-<env>-auth-ratelimit`)
- **Constat officiel vérifié dans la documentation Netlify (Blobs vs Netlify Database)** :
  - Netlify Blobs est conçu pour le stockage clé-valeur/objets à **lectures fréquentes et écritures peu fréquentes** (médias, cache, configuration légère). Il **n'est pas une base de données transactionnelle**.
  - La documentation et les guides officiels Netlify **déconseillent explicitement d'implémenter des compteurs, soldes ou logiques *read-modify-write* sur une clé Blobs**, et recommandent **Netlify Database** autant pour les compteurs transactionnels que pour les sessions utilisateurs. **Stocker les sessions ou les compteurs dans Netlify Blobs n'est donc pas la recommandation officielle de Netlify.**
  - **Limite critique :** bien que `getWithMetadata()` + `onlyIfNew` + `onlyIfMatch` empêchent l'écrasement silencieux sur une clé individuelle, **`onlyIfMatch` est uniquement un verrou optimiste mono-clé et ne transforme pas Netlify Blobs en base transactionnelle**. Sous un burst concurrent sur `/api/admin/login`, les collisions d'ETag peuvent épuiser la boucle bornée de nouvelles tentatives (ex. 3 essais), provoquer un sous-comptage ponctuel ou générer une contention accrue.
- **Possibilités réelles et compatibilité Astro de *Netlify Rate Limiting*** *(vérifiées dans la documentation officielle)* :
  - **Quotas de règles par offre Netlify :**
    - **Free** : **2 règles** de limitation par projet ;
    - **Pro et Enterprise** : **5 règles** par projet ;
    - **Enterprise avec High-Performance Edge** : jusqu'à **100 règles** par projet.
  - **Capacités par mode :**
    - Les **règles par code** ciblent des chemins (`path`), définissent une fenêtre (`windowLimit`, `windowSize` — plafonnée à **180 secondes** dans la documentation) et peuvent agréger par **IP** et **domaine** (`aggregateBy: ["ip", "domain"]`) ;
    - Les **conditions avancées via l'interface** (IP, géolocalisation, cookie et en-têtes) sont réservées à **Enterprise avec High-Performance Edge**.
  - **Limites opérationnelles officielles de *Netlify Rate Limiting* :**
    - **Délai d'application pouvant atteindre 10 secondes :** le comptage s'effectuant hors du chemin critique pour éviter toute latence, Netlify peut prendre **jusqu'à 10 secondes** après le dépassement du seuil avant de commencer à bloquer ou réécrire les requêtes ; **des requêtes supplémentaires peuvent donc atteindre la route pendant ce délai**.
    - **Validation silencieuse au déploiement :** une règle de limitation invalide **ne provoque pas nécessairement l'échec du déploiement**. Les règles doivent impérativement être **vérifiées dans les journaux de déploiement (*deploy logs*), notamment après le post-traitement (*post-processing*)**, puis **testées en conditions réelles avec un véritable dépassement du seuil** pour observer effectivement le blocage **HTTP `429`**.
    - **Non-substitution absolue :** en raison de ce délai pouvant aller jusqu'à 10 secondes et d'un filtrage uniquement par **IP et domaine**, **la protection Edge ne doit jamais être présentée comme une protection instantanée ni comme un remplacement du rate-limit applicatif** basé sur les échecs réels de connexion et l'empreinte e-mail.
  - **Compatibilité réelle avec la route Astro `POST /api/admin/login` et calibrage (`windowLimit` / `windowSize`) :**
    - Une route API Astro ordinaire (`src/pages/api/admin/login.ts`) compilée via `@astrojs/netlify` **n'accepte pas automatiquement un objet `export const config = { rateLimit: ... }` Netlify**. L'intégration documentée compatible consiste à placer devant la route Astro une **Netlify Edge Function dédiée** (`netlify/edge-functions/login-rate-limit.ts`) déclarant `export const config: Config = { path: "/api/admin/login", rateLimit: { windowLimit, windowSize, aggregateBy: ["ip", "domain"] } }` et relayant vers Astro via `return context.next()` *(ou, en alternative de repli si un comportement de routage l'imposait, d'extraire `/api/admin/login` dans une Netlify Function dédiée `netlify/functions/`)*.
    - **Coût architectural de cette protection Edge :** ajout d'un point d'entrée Netlify hors `src/pages/api/`, consommation de **1 des 2 règles** allouées sur le plan Free, comptage générique par IP/domaine uniquement et comptabilisation des appels dans le compteur **Web Requests** (sans consommation de GB-heure Serverless).
    - **Valeurs finales à définir avant production et valeurs initiales proposées :** les valeurs définitives de `windowLimit` et `windowSize` doivent être **arrêtées avant l'activation en production** après tests en Deploy Preview. **Proposition initiale argumentée et réglable** (cohérente avec `windowSize <= 180 s` et avec le verrouillage applicatif de **5 tentatives infructueuses sur 15 minutes**) : **`windowLimit: 10, windowSize: 60`** *(10 requêtes/minute par couple IP+domaine — ou `windowLimit: 15, windowSize: 180` sur la fenêtre maximale de 3 minutes)*, offrant une tolérance suffisante pour des connexions légitimes ou une IP partagée tout en stoppant les rafales soutenues en complément du blocage applicatif ciblé.
- **Compteurs réels de facturation des offres à crédits et arbitrage Blobs vs Netlify Database :**
  - **Rappel des compteurs officiels Netlify :** l'offre **Free** dispose de **300 crédits mensuels partagés au niveau de l'équipe entre ses projets** (Production + Essais inclus), consommés selon les compteurs suivants :
    - **Netlify Blobs** : stockage objet *(sans coût Database spécifique attribué)* ;
    - **Serverless Functions** : calcul facturé à **10 crédits par GB-heure** ;
    - **Edge Functions** : pas de consommation du compteur de calcul en GB-heure, mais requêtes comptabilisées dans le compteur **Web Requests** ;
    - **Requêtes Web (*Web Requests*)** : **2 crédits par 10 000 requêtes** ;
    - **Bande passante** : **20 crédits par Go transféré** ;
    - **Netlify Database** : **10 crédits par unité de calcul consommée** et **20 crédits par Go de bande passante sortante** *(1 unité minimale sur Free, plafond Free de 48 unités de calcul par base et par période de facturation, mise en veille après 5 min d'inactivité sur Free et Personal)*.
  - **Calcul explicatif sur le plafond Free de Netlify Database :** `48 unités de calcul Database × 10 crédits = 480 crédits théoriques`. Ce plafond de 48 unités par base ne représente donc **pas** 48 unités comprises gratuitement dans le forfait Free de 300 crédits d'équipe, et les autres usages de l'équipe (Functions, Web Requests, bande passante, builds) réduisent encore le budget disponible pour Database.
- **Distinction sessions administrateur vs compteurs anti-bruteforce et comparaison des options :**

| Option | Sessions admin vs compteurs anti-bruteforce | Impact réel sur les compteurs à crédits (300 crédits/mois partagés par l'équipe sur Free) | Sécurité, architecture & critères d'arbitrage |
| --- | --- | --- | --- |
| **1. Conserver Netlify Blobs en V1 comme choix provisoire encadré** *(si limites explicitement acceptées)* | **Sessions (`spn-*-admin-sessions`) :** mono-administrateur uniquement (1 propriétaire, rares écritures, `lastActivityAt` lissé ≥ 5 min). **Compteurs (`spn-*-auth-ratelimit`) :** suivi *best-effort* complémentaire non transactionnel (distinct des sessions). | **Stockage objet Blobs** (sans coût Database spécifique), **Web Requests** (2 crédits / 10 000 requêtes), **Serverless Functions** (10 crédits / GB-heure) et **bande passante** (20 crédits / Go) déduits du pool d'équipe de 300 crédits/mois — aucun crédit Database consommé. | **Ne suit pas la recommandation officielle Netlify pour sessions/compteurs** : admissible provisoirement en V1 **uniquement** si ses limites sont assumées et combinées avec mot de passe fort (≥ 16 car.), `scrypt` + ~400 ms, contrôle `Origin` et tests de contention en Deploy Preview. |
| **2. Netlify Database (PostgreSQL géré via Neon)** *(recommandation officielle Netlify pour sessions/compteurs)* | Transactions ACID réelles (`INSERT ... ON CONFLICT DO UPDATE`), compteurs strictement exacts sous burst concurrent, sessions relationnelles et expiration SQL native ; prêt pour Palier 2. | S'ajoute aux compteurs Web Requests / Serverless Functions / bande passante du pool d'équipe (300 crédits sur Free) : **10 crédits par unité de calcul consommée** (CU × temps actif) + **20 crédits/Go** de bande passante sortante, **1 CU min** et **plafond 48 CU/base/période sur Free** (`48 × 10 = 480 crédits théoriques > 300`), mise en veille auto après **5 min** d'inactivité (Free/Personal). | **Sécurité transactionnelle maximale** pour compteurs et sessions, au prix de migrations SQL, d'une consommation de crédits Database sur le pool partagé d'équipe et d'une latence de réveil à froid sur `/admin` après 5 min d'inactivité (Blobs restant requis pour les images). |
| **3. Complément Edge `netlify/edge-functions/login-rate-limit.ts` (ou Redis externe)** | Protège `/api/admin/login` en amont d'Astro par IP/domaine via `config.rateLimit` + `context.next()` (délai jusqu'à **10 s**, ne remplace pas le rate-limit applicatif par échec/e-mail). Un Redis externe apporterait `INCR`+TTL atomique. | **Edge Function Netlify :** aucune consommation du compteur GB-heure Serverless, mais requêtes comptabilisées en **Web Requests** (2 crédits / 10 000 requêtes) et bande passante sur le pool d'équipe ; soumise aux quotas **2 règles (Free)** / 5 / 100. **Redis externe :** compte/coût tiers + latence externe. | **Edge Function dédiée** compatible avec Astro sans changer la stack ni stocker d'état hors Netlify (à vérifier dans les journaux post-traitement et par test `429` réel à l'étape 3). **Redis externe non retenu en V1** (dette opérationnelle injustifiée sans besoin démontré). |

- **Décision argumentée et critères explicites de migration vers Netlify Database (sans modification automatique de la stack)** :
  1. **Choix provisoire maintenu en V1 :** conserver Netlify Blobs derrière `src/lib/auth/session.ts` et `src/lib/auth/rate-limit.ts` **à la condition expresse que le propriétaire accepte explicitement les limites suivantes** : stockage des sessions mono-admin non conforme à la recommandation Database de Netlify (acceptable grâce à la faible fréquence d'écriture), et suivi applicatif des échecs de connexion de nature **best-effort** (non transactionnel sous burst concurrent), couplé au test en étape 3 de l'Edge Function `netlify/edge-functions/login-rate-limit.ts` en protection frontale IP/domaine complémentaire.
  2. **Critères déclenchant la migration vers Netlify Database :** le passage des modules `session.ts` et `rate-limit.ts` vers **Netlify Database** (en tenant compte du calcul `48 × 10 = 480` sur le pool d'équipe de 300 crédits et de la mise en veille à **5 min**) devient requis dès que l'un des critères suivants survient :
     - refus par le propriétaire du compromis provisoire Blobs lors de la clôture de l'étape 2 ;
     - contention excessive mesurée sur `spn-preview-auth-ratelimit` lors des tests de burst en Deploy Preview (étapes 3/5) ou incompatibilité constatée de `login-rate-limit.ts` ;
     - ouverture à plusieurs comptes administrateurs/rédacteurs ou activation de fonctionnalités transactionnelles du **Palier 2**.

### 7.6 Secrets, validation des médias, liens Chariow et CSP
- **Aucun secret dans Git ou côté navigateur** : aucun secret dans `PUBLIC_*` (préfixe Astro exposé au client). Les variables sensibles restent uniquement dans `.env` local (ignoré par `.gitignore`) et dans l'interface sécurisée Netlify.
- **Aucun fichier numérique livrable privé dans le dépôt Git (même privé) ni dans un store Netlify Blobs (`spn-*-shop-media` ou `spn-*-shop-content`)**.
- **Validation stricte des images publiques (`POST /api/admin/media`)** :
  - Contrôle côté serveur (sans faire confiance à l'extension déclarée par le navigateur) : vérification des signatures binaires (*magic bytes*) et des seuls formats autorisés (`image/webp`, `image/avif`, `image/png`, `image/jpeg`), **refus strict du SVG uploadé et de tout fichier exécutable ou script** ;
  - Plafonds stricts de **poids maximal** (ex. ≤ 2 Mo par image) et de **dimensions maximales** (ex. largeur/hauteur ≤ 2560 px), avec rejet immédiat si dépassés ;
  - Immuabilité et harmonisation stricte : calcul de `MediaAsset.sha256`, écriture sous la clé versionnée unique **`images/<mediaId>/<sha256>.<ext>`** via **`onlyIfNew: true`** (aucun écrasement d'une version existante), et concordance exacte entre format réel vérifié, `MediaAsset.blobKey`, `MediaAsset.extension` et `MediaAsset.mimeType`.
- **Validation des liens de paiement Chariow** :
  - Validation par Zod : protocole `https://` strictement obligatoire (blocage de `http://`, `javascript:`, `data:`) et **liste blanche restreinte aux domaines officiels Chariow effectivement observés** sur le compte du propriétaire (`CHARIOW_ALLOWED_DOMAINS`, confirmé avant l'étape 4) ;
  - Règle de cycle de vie : facultatif tant que le produit est en `status: 'draft'`, **obligatoire au moment de sa publication (`status: 'published'`)**.
- **Assainissement HTML et en-têtes HTTP (`netlify.toml` + middleware)** :
  - Assainissement HTML strict (`sanitize-html`) après conversion Markdown ;
  - En-têtes : `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (indispensable pour l'iframe `/admin/apercu`), `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictive ;
  - **CSP stricte sans `'unsafe-inline'` ni appel tiers** : `default-src 'self'`, `font-src 'self'` (polices auto-hébergées uniquement), `img-src 'self' data: blob:` (prévisualisation/compression côté `/admin`), et pour les variables CSS de `ThemeConfig` (sans jamais utiliser `'unsafe-inline'`, et sans jamais compter sur `style-src 'self'` seul pour une balise `<style>`) :
    - **Option A (`/theme.css` externe)** : `style-src 'self'` strict ;
    - **Option B (`<style nonce={cspNonce}>` par réponse SSR)** : `style-src 'self' 'nonce-<valeur-générée-pour-la-réponse>'` avec nonce cryptographique unique par réponse SSR, identique entre l'en-tête `Content-Security-Policy` et la balise `<style>` ;
  - **Séparation CSP explicite entre formulaires et navigation Chariow** : la directive **`form-action 'self'`** restreint uniquement les soumissions de formulaires HTML internes (`/api/admin/*`, formulaire de contact Netlify Forms). Les boutons d'achat vers Chariow sont des **liens hypertextes de navigation (`<a href="https://..." rel="noopener noreferrer">`)** ou redirections, qui ne sont pas soumis à `form-action` et restent clairement séparés des cibles de formulaires dans la politique CSP.

### 7.7 Isolation stricte Production / Essais (Netlify Projets, Blobs et CDN)
- **Séparation physique retenue par deux projets Netlify distincts** : parce que les stores ouverts avec `getStore()` ont une portée globale au site et que les préfixes applicatifs ne constituent pas une séparation d'autorisations garantie par Netlify, le projet **Essais / Staging** et le projet **Production** sont deux projets Netlify séparés (`siteID`, stores Blobs et variables distincts). **Aucun jeton, clé ni identifiant de production ne doit être exposé au projet de test.**
- **Défense en profondeur applicative conservée** : l'ouverture des stores reste centralisée dans `src/lib/storage/blobs.ts` (interdiction ESLint d'importer `@netlify/blobs` ailleurs). L'accès aux stores `spn-prod-*` requiert la double validation serveur **`BUILD_DEPLOY_CONTEXT === 'production'` ET `BLOBS_ENV_SCOPE === 'production'`** ; tout autre cas bascule vers `spn-preview-*` / `spn-dev-*` ou lève une erreur bloquante.
- **Isolation obligatoire de la purge CDN** : en Deploy Preview et Branch Deploy, `purgeCache()` **doit obligatoirement** passer **`deployAlias`** et n'émettre que des tags préfixés `preview:*` (`prod:*` étant réservé au Projet Production).
- **Cloisonnement des identifiants, sessions et sauvegardes** : les variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `BLOBS_ENV_SCOPE`) sont propres à chaque projet Netlify, et les opérations `export`, `restore` et `rollback` s'exécutent exclusivement sur les stores du contexte vérifié.

---

## 8. Intégration Chariow (Palier 1 et extensibilité Palier 2)

### 8.1 Palier 1 — Périmètre V1 validé (capacités documentées vs paramètres de compte à relever)
- **Capacités générales officiellement documentées par Chariow** :
  1. Existence de liens de paiement directs hébergés par produit ;
  2. Livraison numérique native assurée par Chariow après paiement (sans stockage de fichiers livrables sur notre site ni dans GitHub, et sans clé API requise pour le Palier 1).
- **Fonctionnement retenu côté boutique** :
  3. **Cycle brouillon vs publication commerciale** : dans `/admin`, un produit en brouillon (`status: 'draft'`) peut ne pas encore posséder de lien Chariow ; la présence d'un `chariowPaymentUrl` valide (en `https://`, restreint aux domaines officiels relevés sur le compte) devient **obligatoire au moment de sa publication commerciale (`status: 'published'`)**.
  4. Sur la fiche produit (`/produits/[slug]`), le bouton d'achat redirige l'acheteur vers le lien officiel Chariow (`rel="noopener noreferrer"`).
  5. La page publique `/commande-confirmee` est prévue dans l'architecture pour afficher la confirmation et rappeler l'accès via Chariow, **sous réserve** que la redirection post-achat sur lien direct soit disponible sur le compte.
- **Paramètres propres au compte du propriétaire (NON ENCORE VÉRIFIÉS — requis pour la clôture de l'étape 2 selon `CAHIER_DES_CHARGES.md`)** :
  - Aucun de ces paramètres de compte n'est supposé vérifié à ce stade ; le propriétaire doit relever directement sur son compte Chariow avant la clôture de l'étape 2 / avant développement des flux concernés :
    - Les **domaines exacts des liens de paiement** (`CHARIOW_ALLOWED_DOMAINS`) ;
    - Les **devises ISO 4217 réellement activées** (`ENABLED_CHARIOW_CURRENCIES`) ;
    - Les **moyens de paiement disponibles** pour la clientèle francophone visée ;
    - La **possibilité de configurer une redirection post-achat** vers `/commande-confirmee` sur un lien direct.

### 8.2 Extensibilité vers le Palier 2 (non implémenté sans vérification préalable)
- **Préparation structurelle non intrusive** :
  - Champ optionnel `chariowProductId` dans le modèle `Product` ;
  - Dossier `src/lib/chariow/` isolant la logique Chariow ;
  - Dossier `src/pages/api/webhooks/` réservé (sans endpoint actif tant que le Palier 2 n'est pas validé).
- **Éléments documentés (`chariow.dev`) à vérifier sur votre compte réel avant tout passage au Palier 2** :
  - API REST `https://api.chariow.com/v1` (clé API privée serveur) et endpoint `POST /checkout` ;
  - Webhooks « Pulses » signés en HMAC-SHA256 (`x-chariow-signature`, `x-pulse-delivery-id`, jusqu'à 5 réessais) ;
  - Disponibilité effective de ces fonctions sur votre compte, format réel des payloads reçus en test, et besoin métier réel (journal de ventes, déblocage d'accès côté site ou automatisation).

---

## 9. Stratégie GitHub et Netlify

- **Dépôt GitHub privé** :
  - Branche `main` réservée au code validé et déployé en production ;
  - Développement sur branches (`feat/...`, `fix/...`) avec Pull Requests ;
  - Workflow GitHub Actions gratuit léger : lint (`eslint`), contrôle de types (`astro check` / `tsc --noEmit`), tests (`vitest`), contrôle d'isolation React et build de vérification ;
  - **Règle `.gitignore` corrigée** : exclure `.env` et `.env.*` (tous les fichiers locaux contenant des secrets), tout en conservant explicitement **`!.env.example`** versionnable (avec `node_modules/`, `dist/`, `.astro/`, `.netlify/`, sauvegardes locales).
- **Netlify (deux projets distincts + séparation des régions)** :
  - **Architecture à deux projets Netlify distincts** :
    - **Projet Netlify Production** : relié exclusivement à la branche `main`, `siteID` dédié, stores `spn-prod-*`, identifiants/secrets de production uniquement ;
    - **Projet Netlify Essais / Staging** : relié aux branches de travail, **Deploy Previews et Branch Deploys**, `siteID` distinct, stores `spn-preview-*`, identifiants de test uniquement (**aucun jeton ni identifiant de production exposé au projet d'essais**) ;
  - `netlify.toml` fixant `NODE_VERSION = "24"` et les en-têtes de sécurité ;
  - **Configuration opérationnelle des régions (séparée)** :
    - **Région des Netlify Functions** (paramètre opérationnel distinct) : `fra` correspond à **Francfort** (configurable uniquement sur plans **Pro / Enterprise** ; sur le plan **Free**, gérée par défaut par Netlify) ;
    - **Région Netlify Blobs (`BLOBS_REGION`)** : `eu-central-1` correspond à **Francfort** (défaut `us-east-2` si non renseigné ; choix explicite avant création des stores à l'étape 3) ;
    - *Rappel* : aucune résidence complète des données dans l'Union européenne n'est promise tant que tous les composants (Functions sur Free, Edge, Forms) ne sont pas contraints en UE.
  - **Matrice des variables d'environnement par projet et contexte** :

| Variable | Portée Netlify | Projet Production (`main`) | Projet Essais (Previews & Branch Deploys) | Local (`.env` hors Git) | Secret |
| --- | --- | --- | --- | --- | --- |
| `NODE_VERSION` | Builds (`netlify.toml`) | `24` | `24` | *Local : `v26.14.0`* | Non |
| *Région Functions* | Config site / plan | Défaut Netlify (Free) ou `fra` (Pro+) | Défaut Netlify (Free) ou `fra` (Pro+) | Local | Non |
| `BLOBS_REGION` | Functions | ex. `eu-central-1` *(à décider)* | identique (`eu-central-1` ou choisi) | ignoré en sandbox | Non |
| `BLOBS_ENV_SCOPE` | Builds + Functions | `production` | `preview` | `dev` | Non |
| `SITE_URL` | Builds + Functions | URL prod finale | URL du projet d'essais / preview | `http://localhost:4321` | Non |
| `ADMIN_EMAIL` | Functions | E-mail admin prod | E-mail admin de test distinct | E-mail local test | Sensible |
| `ADMIN_PASSWORD_HASH` | Functions | Hash `scrypt` prod | Hash `scrypt` test distinct | Hash local test | **Oui** |
| `ENABLED_CHARIOW_CURRENCIES` | Functions | Codes ISO 4217 relevés sur compte | Codes ISO 4217 de test | Codes de test | Non |
| `CHARIOW_ALLOWED_DOMAINS` | Functions | Domaines Chariow relevés sur compte | Domaines Chariow observés | Domaines observés | Non |
| `NETLIFY_PURGE_TOKEN` | Functions | *Optionnel (si requis par test étape 3)* | *Optionnel (jeton du projet d'essais uniquement)* | Non utilisé | **Oui** |

  *(Note : `CONTEXT` est fourni en lecture seule par Netlify au build-time et injecté en `BUILD_DEPLOY_CONTEXT` dans le bundle serveur via `astro.config.mjs`.)*
  - **Maîtrise des 300 crédits/mois de l'offre Free (pool partagé d'équipe et compteurs exacts)** :
    - **Pool d'équipe partagé :** l'offre **Free** dispose de **300 crédits mensuels partagés au niveau de l'équipe entre ses projets** (Projet Production + Projet Essais consomment sur cette même enveloppe) ;
    - **Déploiements de production** : chaque déploiement réussi sur `main` consomme **15 crédits** (regroupement des fusions sur `main` pour limiter ces déploiements) ;
    - **Deploy Previews et Branch Deploys** : absence du coût fixe de déploiement de production (15 crédits), mais leurs usages actifs sollicitent les compteurs communs de l'équipe : **Serverless Functions** (**10 crédits par GB-heure** de calcul), **Edge Functions** (pas de consommation en GB-heure, mais comptabilisées en **Web Requests**), **Web Requests** (**2 crédits par 10 000 requêtes**) et **bande passante** (**20 crédits par Go transféré**) ;
    - **Netlify Blobs vs Netlify Database :** Blobs correspond à du stockage objet (sans lui attribuer un coût Database spécifique) ; à titre comparatif, **Netlify Database** est facturé à **10 crédits par unité de calcul consommée** et **20 crédits par Go de bande passante sortante** (`48 unités de calcul × 10 crédits = 480 crédits théoriques`, donc non compris gratuitement dans les 300 crédits Free) ;
    - **Éditions via `/admin` et cache CDN Edge :** aucun redéploiement lors des modifications `/admin`, mise en cache CDN des pages publiques et compression des images pour réduire les appels Serverless/Web Requests et la bande passante (20 crédits/Go) ;
    - **Formulaire de contact** : Netlify Forms (0 crédit documenté sur le plan à crédits, à confirmer sur le compte réel).

---

## 10. Tests techniques et fonctionnels

1. **Tests unitaires et d'intégration légers (`Vitest`)** :
   - Validation Zod des produits, catégories, pages, sections Modèle A ;
   - Prix en unités mineures (`priceMinorUnits`), validation Zod stricte des devises **ISO 4217** contre la table `ISO_4217_EXPONENTS` et `ENABLED_CHARIOW_CURRENCIES` (rejet des codes inconnus ou non activés sur Chariow, zéro erreur d'arrondi décimal à l'enregistrement et à l'affichage) ;
   - Cycle produit : brouillon autorisé sans lien Chariow vs publication commerciale bloquée sans `chariowPaymentUrl` valide sur les domaines officiels Chariow observés (`CHARIOW_ALLOWED_DOMAINS`, rejet `http://`, `javascript:`, domaines non autorisés) ;
   - Validation serveur, immuabilité et contrat strict `/media/[id]?v=<sha256>` : signature binaire, type MIME, `MediaAsset.sha256`, clé immuable `images/<mediaId>/<sha256>.<ext>` écrite avec `onlyIfNew: true`, non-écrasement lors d'un remplacement ou d'une restauration, **paramètre `v` obligatoire** (`400` si absent ou invalide), **refus strict (`404`) d'une empreinte inconnue ou expirée**, **vérification qu'une ancienne URL portant un ancien hash ne sert jamais la dernière image active**, exactitude du couple `(id, v)` servi (`200 OK` + `immutable`), et blocage de suppression tant qu'une clé reste référencée par le brouillon actif, le manifeste publié, un snapshot conservé ou la fenêtre de rétention CDN ;
   - Authentification : hachage/vérification `scrypt`, comparaison temps constant, rotation de session, lissage `lastActivityAt`, expiration inactivité (2 h) et absolue (12 h), révocation et nettoyage paresseux dans `spn-<env>-admin-sessions` ;
   - Sécurité et limites Blobs : contrôle `Origin`/`Referer` sur `POST /api/admin/login`, rejet CSRF sans jeton ou origine invalide sur `/api/admin/*`, suivi *best-effort* des échecs sur `spn-<env>-auth-ratelimit` (5 tentatives / 15 min, `429`, délai ~400 ms, nettoyage paresseux, test explicite des collisions d'ETag `onlyIfMatch` sous accès concurrents), assainissement XSS du Markdown/HTML ;
   - Initialisation (*bootstrap*), écritures conditionnelles et conservation des reçus (`state/root-manifest.json`) : amorçage sûr du manifeste racine et des premières versions immuables (`onlyIfNew: true`, y compris en concurrence), préservation obligatoire des entrées non finalisées/non expirées de `restoreCommitReceipts` lors de toute édition (`draft.ts`), publication (`publish.ts`) ou rollback (`rollback.ts`), détection des conflits `409` et retries bornés ;
   - Backup/Restore reprenable par lots synchrones V1 (`restore-step.ts` < 60 s via `jobId`), preuve durable `RestoreCommitReceipt` et nettoyage en deux temps (`restore-commit.ts`) : transfert fractionné, suivi d'état `job.json` (`prepared`, `manifest_switched`, `awaiting_final_cleanup`, `completed`, `completed_with_cdn_purge_failure`, `cdnPurgeStatus`, `tempCleanupStatus`, `legacyCleanupStatus`, `legacyCleanupAuthorizationReason`, `legacyCleanupAuthorizedAt`), préparation immuable sans altérer l'état actif, **scénario critique obligatoire : bascule réussie dans `state/root-manifest.json` -> écriture de `job.json` interrompue -> nouvelle publication concurrente avançant `state/root-manifest.json` (reçu préservé) -> nouvelle tentative de `restore-commit.ts` reconnaissant la bascule via `RestoreCommitReceipt` sans retenter l'ancien ETag et sans écraser la nouvelle publication**, **4 scénarios obligatoires de purge et de nettoyage** : (1) purge CDN réussie puis nettoyage après délai (`status: 'completed'`, motif `cdn_purge_succeeded`), (2) purge CDN échouée puis reprise réussie de la purge et nettoyage (`status: 'completed'`), (3) purge CDN toujours échouée (`cdnPurgeStatus: 'failed'` **jamais transformé artificiellement en `'succeeded'`**) mais fenêtre de rétention entièrement écoulée -> nettoyage autorisé (`retention_window_expired`, `legacyCleanupAuthorizedAt` posé) et clôture en `status: 'completed_with_cdn_purge_failure'`, (4) présence d'une ancienne image encore référencée -> **suppression strictement interdite dans tous les cas**, plus bascule OK + perte HTTP, rejet `409 Conflict` sans reçu du `jobId`, purge du reçu après `finalizedAt` + `now > retainUntil`, plafonds/rejet **Zip Slip** & **Zip Bomb** et conservation bornée (max 5) des `backups/pre-restore-*` ;
   - **Isolation Production / Essais (`src/lib/storage/blobs.ts` et `src/lib/cache/cdn.ts`)** : tests automatisés démontrant que `deploy-preview`, `branch-deploy`, `dev`, un `BUILD_DEPLOY_CONTEXT` absent ou une divergence `BUILD_DEPLOY_CONTEXT` / `BLOBS_ENV_SCOPE` ne peuvent **jamais** ouvrir `spn-prod-*` ni émettre/purger des tags `prod:*`, que `deployAlias` est systématiquement exigé pour toute purge hors Production, que seule la Production validée résout `spn-prod-*`, que `export`, `restore` et `rollback` restent strictement confinés aux stores du contexte courant, et que chaque appel au store transmet explicitement `BLOBS_REGION` (erreur *fail-fast* si région invalide).
2. **Tests de build, d'isolation et de routes `prerender = false`** :
   - Compilation TypeScript strict (`astro check`) + ESLint (règle d'interdiction React hors `/admin` et **règle d'interdiction d'appel direct à `@netlify/blobs` / `getStore()` hors `src/lib/storage/blobs.ts`**) ;
   - Script de vérification post-build contrôlant qu'aucune page publique ne charge `react` / `react-dom` **et qu'aucune page `/admin/*` (dont `/admin/apercu`) n'a été générée comme fichier HTML statique** ;
   - Double validation de build : localement sur Node 26 (`npm.cmd run build`) et sur le Projet Netlify d'essais sur Node 24.
3. **Tests fonctionnels sur Deploy Preview du Projet Netlify d'Essais (étapes 3 et 5)** :
   - **Test impératif d'isolation physique et logique** : vérification que le Projet Essais dispose de son propre `siteID`, d'aucun jeton/identifiant de production, et que toutes les opérations écrivent uniquement dans `spn-preview-*` sans accès possible aux données de production ;
   - Persistance réelle Netlify Blobs dans `BLOBS_REGION` (`eu-central-1` = Francfort ou autre région choisie explicitement, `consistency: 'strong'`, `getWithMetadata`, `onlyIfMatch`, `onlyIfNew`) **et test de burst concurrent sur `POST /api/admin/login`** : mesure réelle de la contention `spn-preview-auth-ratelimit` ; validation de `netlify/edge-functions/login-rate-limit.ts` (`config.rateLimit` -> `context.next()`, respect du quota **2 règles sur Free**, calibrage initial type `windowLimit: 10, windowSize: 60`) avec **vérification obligatoire des journaux de déploiement après le post-traitement** *(car une règle invalide ne fait pas nécessairement échouer le déploiement)*, suivie d'un **test réel avec véritable dépassement du seuil** pour observer le blocage **HTTP `429`** en tenant compte du **délai pouvant atteindre 10 secondes** (et vérification que le rate-limit applicatif basé sur les échecs et l'empreinte e-mail reste actif en complément) ;
   - Workflow complet Brouillon → Aperçu (`/admin/apercu` en Ordinateur `1280px`, Tablette `768px`, Mobile `375px`) → Publication → `import { purgeCache } from "@netlify/cache"` avec **`tags: ['preview:...']` et `deployAlias` obligatoire** → **vérification effective du contexte/jeton sous Astro/`@astrojs/netlify`**, **contrôle du contrat `/media/[id]?v=<sha256>`** (`200` exact, `400` sans/avec mauvais `v`, `404` inconnu) et **contrôle réel de `Netlify-Cache-Tag` et de `Cache-Status`** (sans supposer une propagation instantanée avant observation) ;
   - Rollback vers un snapshot antérieur + export/restauration reprenable par lots synchrones V1 (`restore-init` → `restore-part` → `restore-step` en lots < 60 s → `restore-commit` couvrant interruption `job.json`, publication concurrente, échec simulé de purge CDN puis reprise réussie ou clôture `completed_with_cdn_purge_failure` après fenêtre de rétention) ;
   - **Test réel Netlify Forms en SSR** : soumission en `POST` `application/x-www-form-urlencoded` vers `/__forms.html` depuis `/contact` en Deploy Preview pour confirmer la **détection** (*Form detection*), la **réception** et l'**affichage** des soumissions dans le tableau de bord Netlify ;
   - Vérification des liens directs de paiement Chariow sur fiches produits.
4. **Tests de performance, responsive, SEO et sécurité (étapes 5 et 6)** :
   - Audit **Chrome DevTools** (déjà actif) en simulation réseau **3G lente** et vue mobile/tablette/desktop ;
   - Vérification Lighthouse (Performance, SEO, Accessibilité, Bonnes pratiques), balises Open Graph, `sitemap.xml`, `robots.txt` ;
   - Audit sécurité : tentative d'accès direct `/admin`, `/admin/apercu` et `/api/admin/*` sans session, contrôle `HttpOnly`/`Secure`/`no-store`/`noindex`, CSP sans `'unsafe-inline'` ni appel Google Fonts tiers (contrôle strict soit de `style-src 'self'` avec `/theme.css`, soit de `style-src 'self' 'nonce-<valeur>'` avec correspondance exacte du `<style nonce>`), séparation `form-action 'self'` vs navigation Chariow, absence de secrets et de fichiers livrables privés dans Git/Blobs.

---

## 11. Risques identifiés, solutions et points encore impossibles à confirmer

### 11.1 Risques identifiés et mitigations

| Risque | Impact | Solution / Mitigation retenue |
| --- | --- | --- |
| **Plafond strict de 300 crédits/mois partagés au niveau de l'équipe sur Netlify Free** | Coupure temporaire des projets de l'équipe si l'enveloppe partagée atteint 0 crédit. | Cache CDN (`Netlify-CDN-Cache-Control` + `Netlify-Cache-Tag`), compression des images et zéro redéploiement lors des éditions `/admin` pour réduire **Serverless Functions** (10 crédits/GB-h), **Web Requests** (2 crédits/10 000 req, incluant Edge Functions) et **bande passante** (20 crédits/Go). Les Previews consomment sur ce même pool partagé d'équipe : usage maîtrisé et fusions regroupées sur `main`. Si le trafic augmente, externalisation des images ou passage au plan Personal (9 \$/mois). |
| **Partage des stores `getStore()` entre contextes et purge CDN** | Les stores `getStore()` sont globaux au site et accessibles entre contextes ; les préfixes et variables ne sont qu'une isolation logique applicative (non une frontière d'autorisations Netlify). | **Deux projets Netlify distincts** (Production et Essais, avec `siteID`, stores et variables séparés, zéro secret prod exposé au projet d'essais) ; défense logique *fail-closed* conservée (`BUILD_DEPLOY_CONTEXT` + `BLOBS_ENV_SCOPE`, préfixes `spn-prod-*`/`spn-preview-*`, ESLint) ; **`deployAlias` obligatoire** et tags `preview:*` pour toute purge depuis Preview/Branch Deploy. |
| **Statut Beta, séparation de régions (`eu-central-1` Blobs vs `fra` Functions) et atomicité mono-clé** | Latence, store apparaissant vide si `region` omis, absence de résidence UE complète si fonctions hors UE, ou état partiellement écrit si plusieurs objets sont mutés séparément sans transaction multi-objets. | Choix explicite de `BLOBS_REGION` (`eu-central-1` = Francfort) avant l'étape 3, distinct de la région des Functions (`fra` = Francfort sur Pro/Enterprise, défaut Netlify sur Free), aucune promesse de résidence UE complète ; passage systématique de `BLOBS_REGION` dans `src/lib/storage/blobs.ts`, `consistency: 'strong'`, création de médias (`images/<mediaId>/<sha256>.<ext>`) et d'états (`drafts/*`, `snapshots/*`) immuables (`onlyIfNew`) puis **bascule conditionnelle sur une seule clé `state/root-manifest.json` embarquant atomiquement `RestoreCommitReceipt`** (`getWithMetadata`, `onlyIfMatch`) ; **Netlify Database** documentée comme alternative. |
| **Limites des fonctions Netlify (60 s synchrone, 15 min / 256 Ko / `202` en Background Function, 6 Mo / 20 Mo / ~4,5 Mo) et ZIP malveillants** | Timeout à 60 s lors d'une décompression monolithique, interruption après bascule avant écriture de `job.json`, publication concurrente avant reprise, échec de purge CDN ou attaque **Zip Slip** / **Zip Bomb**. | Interdiction de charger/décompresser une archive volumineuse en une seule exécution ; export fractionné et **restauration reprenable en V1 uniquement par lots synchrones** (`restore-init`, `restore-part` ≤ 3 Mo, `restore-step.ts` borné < 60 s via `jobId` ; *Background Function* dédiée `netlify/functions/restore-step-background.mts` avec `background: true` réservée à une évolution future avec payload ≤ 256 Ko), **preuve durable `RestoreCommitReceipt` stockée atomiquement dans `state/root-manifest.json`** (préservée par les éditions/publications/rollbacks jusqu'après clôture + `retainUntil`, reprise sans retenter l'ancien ETag), **nettoyage en deux temps et clôture cohérente** (`tempCleanupStatus` vs `legacyCleanupStatus`, motif `legacyCleanupAuthorizationReason` + `legacyCleanupAuthorizedAt`, clôture en `completed` ou **`completed_with_cdn_purge_failure` sans jamais masquer `cdnPurgeStatus: 'failed'`**), `SHA-256`, plafonds et contrôles anti-**Zip Slip** / **Zip Bomb**. |
| **Écart Node.js 26 local vs Node.js 24 Netlify** | Erreur de runtime ou de dépendances au déploiement. | Épinglage `NODE_VERSION = "24"` (`netlify.toml` + `.nvmrc`), interdiction d'APIs propres à Node 26, test précoce sur Deploy Preview dès l'étape 3. |
| **Échec, erreur d'accès ou délai de `purgeCache({ tags, deployAlias })`** | Purge refusée faute de contexte/jeton sous Astro, délai CDN ou suppression prématurée d'anciens médias encore appelés par des pages en cache. | Import officiel **`@netlify/cache`**, `deployAlias` obligatoire en Preview/Branch Deploy, test réel du contexte/jeton Astro en Deploy Preview (avec `NETLIFY_PURGE_TOKEN` en recours si requis), encapsulation `try/catch`, reprise idempotente dans `restore-commit.ts` sans masquer l'activation effective (`manifestSwitched: true`) ni transformer `failed` en `succeeded`, **blocage strict de `legacyCleanupStatus` tant que la purge CDN n'a pas réussi + fenêtre de sécurité (clôture possible uniquement en `completed_with_cdn_purge_failure` après expiration complète de la fenêtre de rétention sécurité)**, contrôle via **`Cache-Status`**, bouton manuel de relance dans `/admin`. |
| **Perte de données, écrasement d'image active, URL périmée ou suppression référencée** | Rollback cassé, substitution d'une mauvaise version sous `/media/[id]?v=<sha256>` ou perte de visuel. | Clés médias strictement immuables **`images/<mediaId>/<sha256>.<ext>`** (`onlyIfNew: true`), contrat serveur strict `/media/[id]?v=<sha256>` (`v` obligatoire `400`, couple `(id, v)` exact `404` sinon, jamais de substitution par l'image active), suppression interdite dans tous les cas tant qu'une référence subsiste (brouillon actif, manifeste publié, 10 snapshots conservés, publication concurrente ou fenêtre de rétention sécurité), pré-sauvegarde avant restauration (max 5 conservées), **export complet** conservé hors Git. |
| **Contention sur `spn-<env>-auth-ratelimit`, compromis provisoire Blobs et limites *Rate Limiting*** | `onlyIfMatch` **ne transforme pas Blobs en base transactionnelle** ; Blobs n'est **pas la recommandation officielle Netlify** pour sessions ni compteurs ; *Rate Limiting* Free = 2 règles, **délai jusqu'à 10 s** avant blocage (requêtes possibles pendant ce délai) et **règle invalide ne faisant pas échouer le déploiement** ; Netlify Database (`48 unités × 10 crédits = 480 crédits théoriques` sur pool d'équipe de 300 crédits, veille 5 min, bande passante à 20 crédits/Go). | Choix provisoire en V1 **uniquement si ses limites sont explicitement acceptées**, en distinguant **sessions mono-admin** (faible fréquence d'écriture, `lastActivityAt` lissé) et **compteurs anti-bruteforce *best-effort*** (`getWithMetadata` + `onlyIfMatch`, ≥ 16 car., `scrypt` + ~400 ms, `Origin`). En complément (et **sans remplacer la limitation applicative**), l'Edge Function dédiée **`netlify/edge-functions/login-rate-limit.ts`** (`config.rateLimit` -> `context.next()`, calibrage initial `10 / 60 s` à figer avant production) doit être **vérifiée dans les journaux de déploiement post-traitement** puis **testée par véritable dépassement du seuil (`HTTP 429`)** ; migration vers Netlify Database déclenchée uniquement selon les critères de la section 7.5. |
| **Évolution future au-delà d'un simple stockage clé-valeur** | Besoin de requêtes SQL complexes si le Palier 2 (commandes/clients) est activé à grande échelle. | Couche d'abstraction `src/lib/storage/repository.ts` isolant les pages de Netlify Blobs pour permettre une migration ciblée (ex. vers Netlify Database ou Turso) sans refonte de l'application. |

### 11.2 Points encore impossibles à confirmer sans vérification réelle
Les éléments suivants **ne doivent pas être tenus pour acquis** avant vérification effective :
1. **Paramètres propres à votre compte Chariow (NON ENCORE VÉRIFIÉS — requis pour la clôture de l'étape 2 selon `CAHIER_DES_CHARGES.md`)** :
   - **Domaines exacts des liens de paiement** générés par votre compte (`CHARIOW_ALLOWED_DOMAINS`) ;
   - **Devises ISO 4217 réellement activées** sur votre compte (`ENABLED_CHARIOW_CURRENCIES`) ;
   - **Moyens de paiement disponibles** pour la clientèle francophone visée ;
   - **Possibilité de configurer une redirection post-achat** vers `/commande-confirmee` sur un lien direct de paiement (Palier 1) ;
   - Limites de taille/formats des fichiers numériques hébergés chez Chariow et accès éventuel aux clés API/Pulses si un Palier 2 est envisagé plus tard.
2. **Paramètres et comportements réels sur votre compte Netlify (à tester en Deploy Preview du Projet Essais)** :
   - Confirmation du modèle tarifaire exact de votre compte (300 crédits mensuels partagés au niveau de l'équipe sur Free ou ancien compte hérité) et coût réel en crédits des soumissions Netlify Forms ;
   - Disponibilité effective et région retenue pour **Netlify Blobs** (`eu-central-1` = Francfort ou autre, distincte de la région des Functions `fra` réservée Pro+ / défaut Free), validation de la séparation des deux projets Netlify et de l'isolation logique (`BUILD_DEPLOY_CONTEXT` + `BLOBS_ENV_SCOPE=preview`), tenue réelle sous burst de `spn-<env>-auth-ratelimit` (`onlyIfMatch`), **vérification dans les journaux de déploiement après post-traitement et test réel de dépassement (`HTTP 429` dans les 10 s)** de `netlify/edge-functions/login-rate-limit.ts` (`config.rateLimit` -> `context.next()`, quota 2 règles sur Free), et fixation des valeurs finales de `windowLimit` / `windowSize` avant la mise en production *(sans bascule automatique vers **Netlify Database**, dont le calcul `48 unités × 10 crédits = 480 crédits théoriques` excède les 300 crédits d'équipe avant même les autres usages)* ;
   - Comportement réel de `Netlify-Cache-Tag` préfixé, de **`import { purgeCache } from "@netlify/cache"`** (transmission effective du contexte/jeton et de `deployAlias` sous Astro + `@astrojs/netlify`), de **`Cache-Status`** et délai effectif de propagation de l'invalidation CDN ;
   - Validation du transfert fractionné, de la restauration reprenable V1 en lots synchrones (< 60 s, `~4,5 Mo` / `6 Mo` / `20 Mo`), du contrat strict `/media/[id]?v=<sha256>` (`400`/`404`/zéro substitution vers `images/<mediaId>/<sha256>.<ext>`), de la preuve durable `RestoreCommitReceipt` dans `state/root-manifest.json` (interruption de `job.json` + publication concurrente), du nettoyage en deux temps et de la clôture sans masquer un échec CDN (`completed` vs `completed_with_cdn_purge_failure`, `legacyCleanupAuthorizationReason`, `legacyCleanupAuthorizedAt`) *(une éventuelle Background Function dédiée `netlify/functions/restore-step-background.mts` avec `background: true` reste hors périmètre V1)*, de l'option CSP retenue (`/theme.css` vs `<style nonce>`), ainsi que confirmation en Deploy Preview de la **détection, réception et affichage** des soumissions `POST` `application/x-www-form-urlencoded` vers `/__forms.html` (*Form detection* activée).
3. **Résolution exacte des paquets npm à l'étape 3** :
   - Version majeure exacte installée lors de l'initialisation (`Astro 5` vs `Astro 6`) et compatibilité complète des dépendances (`@astrojs/netlify`, `@astrojs/react`, Tailwind v4, `@netlify/blobs`, `@netlify/cache`, archiveur ZIP sobre) avec `Node.js v26.14.0` et `npm.cmd 11.21.3` sous Windows 11.
4. **Données métier et légales du propriétaire (requises avant développement/lancement)** :
   - Nom commercial définitif et nom de domaine ;
   - Informations légales officielles (éditeur, pays d'établissement, mentions légales, CGV adaptées au numérique, et **mention explicite de Netlify comme prestataire de traitement des soumissions du formulaire de contact** dans la politique de confidentialité) ;
   - Devise principale et devises secondaires éventuelles (ISO 4217 activées sur Chariow), catégories de départ et premiers produits ;
   - Politique de formats pour la médiathèque (conversion systématique en WebP à l'upload vs conservation multi-formats `webp`/`avif`/`png`/`jpeg`).

---

## 12. Ordre précis des prochaines opérations

Conformément aux 8 étapes validées dans [CAHIER_DES_CHARGES.md](./CAHIER_DES_CHARGES.md) :

1. **Clôture de l'Étape 2 (Architecture technique — conformément à `CAHIER_DES_CHARGES.md` section 4)**
   - Examen et validation du présent document `ARCHITECTURE_TECHNIQUE_FINALE.md` (Version 1.9) par le propriétaire, incluant le choix final entre Option A (`/theme.css`) et Option B (`<style nonce>`) pour la CSP et l'**acceptation explicite du choix provisoire Blobs en V1** (en distinguant sessions mono-admin et compteurs anti-bruteforce *best-effort*, avec l'Edge Function `login-rate-limit.ts` à évaluer vs migration vers **Netlify Database** uniquement selon les critères de la section 7.5 ; la restauration V1 restant arrêtée sur les lots synchrones < 60 s avec *Background Function* dédiée réservée en évolution future) ;
   - **Vérifications compte Chariow du propriétaire (préalables à la clôture complète de l'étape 2)** : relever les domaines officiels des liens de paiement, la liste des devises ISO 4217 activées, les moyens de paiement disponibles et la possibilité de redirection post-achat ;
   - **Décisions Netlify du propriétaire** : choix explicite de `BLOBS_REGION` (ex. `eu-central-1` = Francfort) et prise en compte de la séparation en **deux projets Netlify distincts** (Production et Essais, aucun secret prod exposé au projet d'essais ; enveloppe de 300 crédits/mois partagée au niveau de l'équipe sur Free).
2. **Étape 3 — Préparation de l'environnement**
   - **Sous-phase 3.1 (obligatoire)** : audit, sélection et configuration selon les 5 critères du cahier des charges des **Skills**, **extensions/plugins**, **serveurs MCP** (dont vérification de l'intégration GitHub, du serveur MCP *Google Developer Knowledge* actuellement en erreur/reporté, et des éventuels connecteurs utiles) et **outils de tests/débogage** (en complément de `Modern Web Guidance` et `Chrome DevTools` déjà actifs).
   - **Sous-phase 3.2** : initialisation du projet Astro (`output: 'static'` + `export const prerender = false` sur routes dynamiques/admin) + `@astrojs/netlify` + TypeScript strict + Tailwind CSS v4 + React isolé + `@netlify/blobs` (région explicite) + `@netlify/cache` + `.gitignore` (excluant `.env` / `.env.*` tout en conservant `!.env.example`), `.env.example`, `.nvmrc` (`24`), `netlify.toml`, `public/__forms.html`, ESLint/Prettier/Vitest via `npm.cmd`, et création/liaison des deux projets Netlify (Essais et Production) avec leurs variables propres.
   - **Sous-phase 3.3** : vérification du build local (Node 26) et contrôle d'absence de fichiers HTML statiques pour `/admin/*`, premier commit propre sur GitHub privé, puis tests techniques en **Deploy Preview sur le Projet Netlify d'Essais** (Node 24, isolation physique `siteID` distinct + défense logique `spn-preview-*`, Blobs `strong` dans `BLOBS_REGION` + bootstrap, `state/root-manifest.json` avec reçus `RestoreCommitReceipt` et contrat strict `/media/[id]?v=<sha256>` vers `images/<mediaId>/<sha256>.<ext>`, `import { purgeCache } from "@netlify/cache"` avec `tags` `preview:*` et `deployAlias` obligatoire + contrôle `Cache-Status`, test de burst `POST /api/admin/login` + vérification dans les **journaux de déploiement post-traitement** et **test réel de dépassement (`HTTP 429` sous 10 s)** de `netlify/edge-functions/login-rate-limit.ts` [`config.rateLimit` -> `context.next()`] avec quota **2 règles sur Free**, contrôle CSP Option A ou B, test `POST` `application/x-www-form-urlencoded` vers `/__forms.html` confirmant détection/réception/affichage Netlify Forms, test de restauration reprenable V1 par lots synchrones `< 60 s` via `jobId` couvrant interruption de `job.json`, publication concurrente, les 4 scénarios purge CDN / nettoyage en deux temps et clôture cohérente `completed` vs `completed_with_cdn_purge_failure`).
3. **Étape 4 — Développement (incrémental)**
   - Socle sécurité/auth/sessions/Origin/CSRF/rate-limit (avec arbitrage validé Blobs provisoire + Edge Function `login-rate-limit.ts` vs Netlify Database) + couche Netlify Blobs conditionnelle (bootstrap, objets immuables dont médias `images/<mediaId>/<sha256>.<ext>`, préservation `restoreCommitReceipts`) + export/restauration par lots synchrones V1 avec `restore-commit.ts` reprenable et clôture cohérente sans masquer d'échec CDN ;
   - Pages publiques (`prerender = false` + cache CDN) et diffusion `/media/[id]?v=<sha256>` avec vérification stricte `(id, v)` et refus `400`/`404`, catalogue, fiches produits (prix en unités mineures ISO 4217, intégration Chariow Palier 1) et page Contact ;
   - Interface `/admin` (CRUD produits avec lien Chariow facultatif en brouillon / obligatoire à la publication, catégories, pages, médiathèque immuable avec validation binaire/dimensions/poids, `onlyIfNew: true` et suppression après vérification exhaustive des références et caches CDN, paramètres) ;
   - Éditeur visuel Modèle A + aperçu `/admin/apercu` (Ordinateur/Tablette/Mobile) + publication/purge CDN ;
   - SEO (`sitemap.xml`, `robots.txt`, Open Graph, métadonnées) et optimisation poids/performances.
4. **Étape 5 — Tests**
   - Tests unitaires Vitest, tests d'isolation React et `prerender = false`, tests fonctionnels complets en Deploy Preview (`Cache-Status`, Netlify Forms, Blobs, archive complète), tests responsive et simulation connexion faible via Chrome DevTools.
5. **Étape 6 — Vérification de la sécurité**
   - Audit complet auth, contrôle `Origin` sur `/login`, CSRF, rate-limit, validation images/URLs Chariow, XSS, séparation CSP (`form-action` vs liens Chariow), variables d'environnement et contrôle d'absence totale de secrets ou fichiers livrables privés dans Git/Blobs.
6. **Étape 7 — Préparation du déploiement**
   - Configuration finale des variables de production Netlify, **validation des valeurs définitives `windowLimit` et `windowSize` de `login-rate-limit.ts` avant activation en production** (vérifiées dans les journaux post-traitement et testées en seuil `HTTP 429`), du domaine personnalisé/HTTPS, des pages légales complétées (dont mention Netlify pour le formulaire de contact) et contrôle de pré-production.
7. **Étape 8 — Mise en production**
   - **Uniquement après autorisation explicite du propriétaire.**
