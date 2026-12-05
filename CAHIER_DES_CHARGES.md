# Cahier des charges — Site-Produits-Numeriques

| Champ | Valeur |
| --- | --- |
| **Nom du projet** | Site-Produits-Numeriques |
| **Nom commercial** | *À définir — aucun nom commercial n'est arrêté à ce stade* |
| **Langue du site** | Français |
| **Public cible** | Clientèle francophone internationale |
| **Statut du document** | Version 1.0 — Document de référence central |
| **Date de création** | 05/12/2026 |

> **Rôle du document** : Ce cahier des charges constitue la référence centrale unique du projet **Site-Produits-Numeriques**. Il encadre toutes les décisions d'architecture, de conception, de développement, de sécurité, de test et de mise en production. Aucune évolution technique structurante ne doit contredire les principes établis ci-dessous sans mise à jour préalable et validée de ce document.

---

## 1. Contexte et objectifs généraux du projet

### 1.1 Ambition du projet
Le projet vise à concevoir et déployer une **boutique professionnelle de produits numériques** rédigée en **français**, responsive, rapide et accessible à une **clientèle francophone internationale**.

### 1.2 Écosystème technique et services prévus
Les services et environnements prévus pour le cycle de vie du projet sont les suivants :
- **Antigravity** : développement assisté par IA ;
- **GitHub** : hébergement et gestion du code source ;
- **Netlify** : hébergement web et déploiement ;
- **Chariow** : gestion prévue du paiement et de la livraison des produits numériques *(sous réserve des vérifications techniques officielles détaillées en section 5.4)*.

### 1.3 État initial constaté (référence d'audit)
Lors de l'audit technique initial du dossier `Site-Produits-Numeriques` :
- Le répertoire applicatif est vierge (aucun code source, aucune dépendance, aucun fichier de configuration applicatif) ;
- Le dépôt Git local est initialisé sur la branche `main` (0 commit) et relié au dépôt distant GitHub (`origin`) encore vide ;
- L'environnement local Windows dispose de Git (`2.56.1`), Node.js (`v26.14.0`) et npm (`11.21.3`), avec une politique d'exécution PowerShell restrictive par défaut ; l'utilisation de `npm.cmd` et `npx.cmd` est la méthode retenue sous Windows (aucune modification de la politique d'exécution PowerShell ne doit être effectuée sans autorisation explicite du propriétaire).

---

## 2. Périmètre fonctionnel détaillé

### 2.1 Site public
Le site public doit offrir une expérience de navigation claire, fiable et adaptée aux écrans ordinateur, tablette et mobile. Il comprend les espaces et pages suivants :
- **Page d'accueil professionnelle** : présentation de la proposition de valeur, mise en avant des produits phares ou nouveautés, accès rapide aux catégories et éléments de réassurance ;
- **Catalogue de produits** : vue d'ensemble des produits numériques disponibles avec navigation fluide et filtrage/tri à concevoir selon la taille du catalogue ;
- **Catégories de produits** : classement structuré par thématiques ou types de produits, avec pages dédiées par catégorie ;
- **Pages individuelles de vente** : pages produit dédiées présentant chaque offre en détail ;
- **Page À propos** : présentation de l'activité, de l'approche et des garanties ;
- **Page Contact** : point de contact accessible pour les questions avant-achat et le support client ;
- **FAQ** : réponses structurées aux questions fréquentes (paiement, livraison numérique, formats, accès, support) ;
- **Pages légales** :
  - Mentions légales ;
  - Politique de confidentialité ;
  - Conditions Générales de Vente (CGV) adaptées à la vente de produits numériques.

### 2.2 Fiches produits
Chaque page individuelle de vente (fiche produit) doit permettre de présenter de manière claire et structurée :
- **Titre et description** (accroche courte et présentation détaillée) ;
- **Images et visuels** (aperçus du produit, captures, couverture) ;
- **Prix** ;
- **Caractéristiques du produit** (points clés, bénéfices, public visé) ;
- **Formats et contenus livrés** (type de fichiers, volume/contenu inclus, modalités d'accès) ;
- **Bouton d'achat** (déclenchant le parcours de paiement Chariow) ;
- **Informations utiles avant l'achat** (prérequis techniques ou logiciels éventuels, compatibilité, modalités de livraison numérique, conditions applicables).

### 2.3 Paiement et livraison numérique (Chariow)
- L'intégration de **Chariow** est prévue pour le paiement et la livraison des produits numériques.
- Lorsque cela est possible, l'intégration doit privilégier les **liens de paiement officiels** fournis par Chariow.
- Toute utilisation d'**API** ou de **webhooks** Chariow est soumise à une **vérification préalable officielle** de leur existence, de leur documentation, de leurs modalités de sécurité et de leurs limites.
- Le parcours client doit inclure une **confirmation de commande** claire.
- La **livraison numérique** doit reposer exclusivement sur les fonctionnalités réellement disponibles et vérifiées de Chariow (aucune fonctionnalité non confirmée ne doit être tenue pour acquise).
- **Règle impérative** : aucune supposition ne doit être faite concernant les capacités techniques de Chariow tant qu'elles n'ont pas été vérifiées directement auprès des ressources officielles de la plateforme.

### 2.4 Interface d'administration protégée
Une interface d'administration sécurisée doit permettre au propriétaire de gérer l'ensemble de la boutique sans modifier manuellement le code source :
- **Produits** : création, modification, activation/désactivation, suppression, gestion des visuels, caractéristiques, formats et informations avant-achat ;
- **Catégories** : création, modification, réorganisation, association aux produits ;
- **Textes et images** : mise à jour des contenus rédactionnels et des visuels du site ;
- **Prix et liens de paiement** : mise à jour des tarifs et des liens de paiement Chariow associés à chaque produit ;
- **Contenus des pages** : édition des pages publiques (Accueil, À propos, Contact, FAQ, pages légales) ;
- **Paramètres généraux du site** : identité (dont futur nom commercial, logo), coordonnées de contact, liens utiles, paramètres SEO globaux.

### 2.5 Éditeur visuel intégré
Le projet doit prévoir un **éditeur visuel** permettant d'ajuster l'apparence et la structure du site sans intervention technique :
- Modification des **couleurs** ;
- Modification des **polices** ;
- Modification des **textes** ;
- Modification des **images** ;
- Gestion des **sections** (ajout, affichage/masquage, réorganisation selon le périmètre conçu) ;
- Ajustement de la **disposition des éléments** ;
- **Aperçu multi-écrans** obligatoire permettant de visualiser le rendu en versions :
  - **Ordinateur** ;
  - **Tablette** ;
  - **Mobile**.

### 2.6 Identité visuelle
- Le site doit projeter une image **professionnelle, moderne, sobre et cohérente**, inspirant confiance dès l'arrivée sur la boutique.
- Le **nom commercial définitif reste à choisir** : aucun nom de marque n'est inventé dans ce document. L'architecture et les interfaces devront prévoir des emplacements génériques et facilement paramétrables (nom de boutique, logo, favicon, mentions de copyright) afin d'y intégrer le nom définitif dès qu'il sera validé.

---

## 3. Exigences non fonctionnelles

### 3.1 Sécurité
- **Protection de l'administration** : l'accès à l'interface d'administration et à l'éditeur visuel doit être strictement protégé par un mécanisme d'authentification et de contrôle d'accès robuste.
- **Protection des informations sensibles** : aucune donnée sensible (identifiants, secrets, informations clients ou administrateur) ne doit être exposée publiquement.
- **Aucune clé API dans le code public** : aucune clé secrète, jeton privé ou identifiant sensible ne doit figurer dans le code source versionné ni dans le code exécuté côté navigateur.
- **Aucun fichier de livraison numérique privé dans le dépôt Git** : les produits numériques livrés aux acheteurs ne doivent jamais être stockés dans le dépôt Git — **même lorsque celui-ci est privé** — ni dans un dossier statique librement accessible par URL directe.
- **Gestion des variables d'environnement** : les secrets et configurations sensibles doivent transiter exclusivement par des variables d'environnement sécurisées (en local hors Git et via l'interface sécurisée de Netlify).
- **Vérification des paiements** : lorsque l'intégration technique retenue le permet et si une livraison côté site ou un suivi de commande est impliqué, le statut réel du paiement doit être vérifié de manière fiable côté serveur avant toute action de livraison ou d'accès.

### 3.2 Référencement naturel (SEO) et performance
- **Structure SEO propre** : balisage HTML sémantique, hiérarchie logique des titres (`h1` à `h6`), URLs lisibles et cohérentes en français.
- **Métadonnées** : gestion des balises `<title>`, `meta description` et URLs canoniques pour les pages publiques et fiches produits.
- **Open Graph** : balises Open Graph configurables pour un partage propre sur les réseaux sociaux et messageries.
- **Indexation** : génération et mise à disposition des fichiers `sitemap.xml` et `robots.txt`.
- **Optimisation des images** : compression, dimensions adaptées aux écrans et chargement performant.
- **Chargement rapide** : réduction maximale du poids des pages et du JavaScript envoyé au navigateur.
- **Compatibilité mobile** : affichage et ergonomie soignés sur smartphone, tablette et ordinateur.

### 3.3 Contraintes techniques et budgétaires
- **Maîtrise des coûts** : privilégier systématiquement des solutions gratuites ou peu coûteuses, adaptées à un lancement maîtrisé tout en restant professionnelles.
- **Résilience aux connexions faibles** : concevoir le site public et l'interface d'administration pour rester utilisables et réactifs même avec une connexion Internet parfois faible ou instable (actifs légers, requêtes limitées, absence de chargements superflus).
- **Sobriété des dépendances** : éviter les bibliothèques et dépendances inutiles afin de limiter les risques de sécurité, la dette technique et la complexité de maintenance.
- **Compatibilité vérifiée** : vérifier la compatibilité de chaque technologie envisagée avec l'environnement local, Node.js, GitHub, Netlify et Chariow avant son adoption.
- **Maintenabilité et évolutivité** : architecture claire, code structuré et documenté, permettant de faire évoluer le catalogue, le design et les intégrations sans refonte lourde.

---

## 4. Méthode de travail et étapes validées

Le projet doit impérativement progresser selon les **8 étapes séquentielles** suivantes, avec validation explicite avant passage à l'étape suivante :

| Étape | Intitulé | Objectif principal | Condition de passage |
| --- | --- | --- | --- |
| **1** | **Cahier des charges** *(étape en cours)* | Fixer le cadre fonctionnel, les contraintes, les zones d'incertitude et les décisions préalables. | Validation de `CAHIER_DES_CHARGES.md` par le propriétaire. |
| **2** | **Architecture technique** | Choisir la stack, le modèle de données, l'intégration Chariow vérifiée, l'hébergement des médias et l'architecture de l'admin/éditeur visuel. | Levée des vérifications externes et validation des choix d'architecture. |
| **3** | **Préparation de l'environnement** | Initialiser la structure du projet, la configuration locale, `.gitignore`, `.env.example`, les outils de qualité, la liaison GitHub/Netlify, ainsi que la sous-phase d'audit, sélection et configuration de l'écosystème d'outils (voir section 4.1). | Environnement local fonctionnel, reproductible et écosystème d'outils validé. |
| **4** | **Développement** | Implémenter par incréments le site public, les fiches produits, Chariow, l'administration et l'éditeur visuel. | Fonctionnalités conformes au cahier des charges. |
| **5** | **Tests** | Vérifier le fonctionnement complet (parcours d'achat, responsive, SEO, performances, administration, éditeur visuel). | Tests validés sans anomalie bloquante. |
| **6** | **Vérification de la sécurité** | Auditer les accès admin, les variables d'environnement, l'absence de secrets/fichiers privés exposés et la fiabilité du flux de paiement. | Aucun défaut de sécurité critique ou majeur. |
| **7** | **Préparation du déploiement** | Configurer l'environnement Netlify, les variables de production, les redirections, le domaine et les vérifications de pré-production. | Environnement de pré-production validé. |
| **8** | **Mise en production** | Publier la boutique en ligne et activer le service réel. | **Uniquement après autorisation explicite du propriétaire.** |

### 4.1 Sous-phase de l'étape 3 : audit, sélection et configuration des outils et intégrations
Lors de l'étape 3 (*Préparation de l'environnement*), une sous-phase dédiée doit auditer, sélectionner et configurer de manière maîtrisée :
- **Skills** ;
- **Extensions et plugins** ;
- **Serveurs MCP** ;
- **Connecteurs et intégrations** ;
- **Outils de tests et de débogage**.

Chaque outil ou intégration retenu devra satisfaire les critères de sélection suivants :
- **Utilité réelle pour le projet** ;
- **Compatibilité avec Antigravity et l'environnement technique** ;
- **Sécurité et permissions minimales nécessaires** ;
- **Coût et limites des versions gratuites** ;
- **Fiabilité et provenance des outils**.

### 4.2 État initial des intégrations déjà examinées
À la date de référence du présent cahier des charges, l'état constaté des intégrations examinées est le suivant :
- **Modern Web Guidance** : installé et actif ;
- **Chrome DevTools** : installé et actif ;
- **Google Developer Knowledge** : installé, mais serveur MCP en erreur de démarrage, configuration reportée ;
- **Firebase** : non installé, décision reportée à l'architecture ;
- **GitHub** : dépôt distant relié et accès Git vérifié par terminal, intégration native Antigravity non confirmée.

---

## 5. Distinction claire des statuts du projet

Cette section sépare strictement ce qui est acquis de ce qui reste à concevoir, arbitrer ou vérifier auprès de tiers.

### 5.1 Exigences confirmées
Les éléments suivants sont considérés comme **fermement actés** :
1. Boutique professionnelle de produits numériques en **langue française**, ciblant une **clientèle francophone internationale**.
2. Écosystème cible reposant sur **Antigravity**, **GitHub**, **Netlify** et **Chariow**.
3. Présence obligatoire sur le site public de : page d'accueil, catalogue, catégories, pages individuelles de vente, À propos, Contact, FAQ, Mentions légales, Politique de confidentialité et CGV.
4. Contenu minimal de chaque fiche produit : titre, description, images/visuels, prix, caractéristiques, formats et contenus livrés, bouton d'achat, informations utiles avant l'achat.
5. Intégration de **Chariow** en utilisant les liens de paiement officiels lorsque cela est possible, et uniquement des capacités API/webhooks/livraison préalablement vérifiées.
6. Présence d'une **interface d'administration protégée** (produits, catégories, textes/images, prix/liens de paiement, contenus des pages, paramètres généraux).
7. Présence d'un **éditeur visuel** (couleurs, polices, textes, images, sections, disposition des éléments) avec **aperçu ordinateur, tablette et mobile**.
8. Identité visuelle sobre, moderne, professionnelle et cohérente, sans nom commercial inventé à ce stade.
9. Respect strict des règles de sécurité (protection admin, aucune clé API dans le code public, aucun fichier de livraison numérique privé dans le dépôt Git — même lorsque celui-ci est privé —, variables d'environnement, vérification des paiements lorsque possible).
10. Respect des exigences SEO/performance (structure propre, métadonnées, Open Graph, sitemap, robots.txt, images optimisées, chargement rapide, mobile-first/responsive).
11. Contraintes de coût faible/gratuit, d'adaptation aux connexions parfois faibles, de sobriété des dépendances et de maintenabilité.
12. Application stricte de la méthode en 8 étapes — incluant à l'étape 3 la sous-phase d'audit, sélection et configuration des Skills, extensions, plugins, serveurs MCP, connecteurs/intégrations et outils de tests/débogage selon les 5 critères définis — et interdiction de mise en production sans autorisation explicite du propriétaire.

### 5.2 Fonctionnalités à concevoir
Ces éléments font partie du périmètre validé, mais leur fonctionnement détaillé et leur ergonomie doivent être conçus lors de la phase d'architecture et de design :
- **Architecture de l'information et UX du site public** : arborescence exacte, navigation, filtres/recherche du catalogue, structure type des pages catégories et fiches produits ;
- **Parcours d'achat et de confirmation de commande** : expérience entre le clic sur le bouton d'achat, la redirection ou l'interface Chariow, le retour éventuel vers la boutique et l'affichage de la confirmation ;
- **Modèle de données de la boutique** : structure des produits, catégories, pages éditoriales, paramètres généraux et thèmes visuels ;
- **Conception de l'interface d'administration** : ergonomie des formulaires, tableau de bord, gestion des statuts (brouillon / publié), gestion des médias ;
- **Conception de l'éditeur visuel** : modèle de personnalisation (variables de thème, catalogue de sections configurables, réordonnancement/disposition), mécanisme d'aperçu ordinateur/tablette/mobile et workflow brouillon/publication ;
- **Gestion et optimisation des médias** : redimensionnement, compression et formatage des images publiques pour préserver la vitesse sur connexion faible ;
- **Traitement du formulaire de contact** : validation, protection anti-spam sobre et acheminement des messages ;
- **Contenus légaux et de réassurance** : gabarits structurés pour Mentions légales, Politique de confidentialité, CGV et FAQ à compléter avec les informations du propriétaire.

### 5.3 Décisions techniques encore ouvertes
*Conformément au principe de neutralité de cette phase, aucune technologie, base de données ou solution d'implémentation n'est choisie arbitrairement ici.* Les choix suivants restent entièrement ouverts pour l'étape d'architecture :
- **Stack front-end / full-stack** : choix du framework web (génération statique, rendu hybride ou application full-stack compatible Netlify et adaptée aux connexions faibles) et du système de styles ;
- **Persistance des données** : choix du mécanisme de stockage pour les produits, catégories, pages, paramètres et réglages de l'éditeur visuel (base de données managée gratuite/peu coûteuse, CMS headless ou stockage structuré via dépôt/API, selon la dynamique de mise à jour voulue) ;
- **Stockage et diffusion des images publiques** : hébergement dans le dépôt, service de stockage objet ou CDN média avec optimisation automatique ;
- **Authentification de l'administration** : méthode de sécurisation de l'accès admin (fournisseur d'identité externe, authentification intégrée au framework ou solution compatible Netlify) ;
- **Architecture technique de l'éditeur visuel** : degré de liberté d'édition (thème paramétrable + blocs/sections modulaires vs éditeur de mise en page plus avancé) et manière dont les changements sont enregistrés et déployés sur Netlify ;
- **Gestion des formulaires et e-mails** : solution pour les messages issus de la page Contact (formulaires Netlify, service d'e-mail transactionnel gratuit/peu coûteux, etc.) ;
- **Devises et tarification internationale** : affichage d'une devise unique ou multi-devises, cohérence avec Chariow ;
- **Outillage de qualité, tests et CI/CD** : choix des outils de formatage, lint, tests automatisés et pipeline GitHub/Netlify.

### 5.4 Éléments nécessitant une vérification externe
Avant de figer l'architecture technique et d'écrire la première ligne de code, les points suivants doivent être vérifiés auprès de sources officielles et documentées :

| Domaine | Éléments précis à vérifier | Impact sur le projet |
| --- | --- | --- |
| **Chariow** *(prioritaire)* | - Fonctionnement exact des liens de paiement officiels.<br>- Existence, accessibilité et documentation officielle d'une API publique.<br>- Existence et fonctionnement de webhooks (événements de paiement réussi, signature cryptographique).<br>- Modalités réelles de livraison numérique gérées nativement par Chariow (hébergement des fichiers, envoi par e-mail, page de téléchargement, limites de taille/format).<br>- Possibilité de définir une URL de retour/confirmation personnalisée après paiement.<br>- Moyens de paiement et devises supportés pour une clientèle francophone internationale.<br>- Gestion des reçus/factures et frais/tarification appliqués. | Détermine si la boutique s'appuie uniquement sur des liens de paiement et la livraison native Chariow, ou si un suivi serveur/confirmation avancée est techniquement possible. |
| **Netlify** | - Quotas actuels du plan gratuit (ou plan envisagé) : bande passante mensuelle, minutes de build, fonctions serverless/Edge, formulaires.<br>- Contraintes liées aux sites dynamiques vs statiques et temps d'exécution.<br>- Gestion des variables d'environnement et des domaines personnalisés (HTTPS). | Conditionne le choix de la stack (statique, SSR ou hybride) et l'architecture de l'administration/éditeur visuel afin de rester gratuit ou peu coûteux. |
| **Compatibilité technique** | - Compatibilité des frameworks et outils candidats avec **Node.js `v26.14.0`** et **npm `11.21.3`** installés localement, avec l'environnement Windows (utilisation retenue de `npm.cmd` et `npx.cmd`, sans modification non autorisée de la politique PowerShell) et avec les images de build Netlify. | Évite tout blocage d'installation, de build local ou de déploiement continu. |
| **Intégrations Antigravity, serveurs MCP et GitHub** | - Confirmation ou non de l'intégration native GitHub dans Antigravity (l'accès Git par terminal étant déjà vérifié).<br>- Résolution éventuelle et utilité réelle du serveur MCP **Google Developer Knowledge** (actuellement en erreur de démarrage, configuration reportée).<br>- Pertinence, permissions minimales et disponibilité de toute autre intégration ou connecteur (ex. Netlify, Firebase) avant l'étape 3. | Encadre la sous-phase de sélection des outils de l'étape 3 sans dépendre d'intégrations non confirmées ou défaillantes. |
| **Cadre juridique, fiscal et marque** | - Pays d'établissement légal de l'éditeur de la boutique.<br>- Obligations légales applicables (mentions légales, RGPD ou réglementation locale équivalente, droit de rétractation et clause spécifique aux contenus numériques, fiscalité/TVA sur les ventes numériques internationales).<br>- Disponibilité du futur nom commercial et du nom de domaine associé. | Indispensable pour rédiger des pages légales exactes et configurer correctement le nom commercial et les prix/taxes. |

---

## 6. Décisions à prendre avant le début du développement

Avant le début du développement, les décisions suivantes devront être prises et validées (les décisions métier, juridiques et vérifications externes étant menées en amont, et les arbitrages d'architecture technique étant tranchés lors de l'étape 2 — Architecture technique, sans modifier l'ordre des 8 étapes validées) :

1. **Identité et cadre légal**
   - Arrêter le **nom commercial définitif** de la boutique et le nom de domaine visé.
   - Définir les orientations visuelles souhaitées pour l'identité initiale (tonalité sobre, préférences de couleurs/typographie de départ).
   - Fournir les éléments juridiques de l'éditeur (statut, pays d'établissement, coordonnées officielles) nécessaires aux mentions légales, à la politique de confidentialité et aux CGV.

2. **Offre commerciale et catalogue**
   - Préciser les types de produits numériques vendus au lancement (ex. documents, modèles, guides, ressources numériques, etc.) et le volume initial estimé.
   - Définir la liste des catégories de départ.
   - Choisir la ou les devises d'affichage des prix en cohérence avec ce que Chariow supporte réellement.

3. **Vérification et choix du mode d'intégration Chariow**
   - Recueillir et vérifier la documentation officielle de Chariow (liens de paiement, livraison native, éventuelles API/webhooks, URLs de retour).
   - Décider du modèle exact de parcours d'achat et de livraison en fonction des capacités réellement confirmées.

4. **Arbitrages d'architecture technique (à coût nul ou réduit)**
   - Choisir le **framework web** adapté à Netlify, au SEO, aux connexions faibles et à l'existence d'un back-office.
   - Choisir la **solution de stockage des données** (produits, catégories, pages, réglages visuels) et le mode d'hébergement des images publiques.
   - Choisir la **méthode d'authentification sécurisée** de l'interface d'administration.
   - Choisir la solution d'envoi/réception pour la page **Contact**.

5. **Périmètre exact de l'éditeur visuel pour la V1**
   - Valider de manière ouverte le niveau de personnalisation souhaité dès la première version (par exemple : éditeur structuré reposant sur des réglages de thème et des sections configurables vs éditeur de mise en page plus libre), en garantissant l'aperçu ordinateur/tablette/mobile, et préciser le mode de mise en ligne des modifications (publication immédiate ou flux brouillon/validation).

6. **Cadre budgétaire et exploitation**
   - Confirmer le plafond budgétaire acceptable (objectif 100 % gratuit au lancement ou budget mensuel maximal toléré pour base de données/nom de domaine/e-mailing).
   - Définir l'adresse e-mail professionnelle de contact et les modalités de sauvegarde des contenus du site.
