<p align="center">
  <img src="docs/design/logos/logo5-couleur.svg" alt="Logo du Panier Solidaire 91 : un panier dont l'anse est formée de deux bras qui se serrent la main" width="140">
</p>

<h1 align="center">Le Panier Solidaire 91</h1>

<p align="center">
  Plateforme web (PWA) qui met en relation les <strong>commerces donateurs</strong> et les <strong>associations d'aide alimentaire</strong> de l'Essonne pour sauver les invendus du gaspillage, sous la supervision d'une <strong>coordination départementale</strong>.
</p>

<p align="center">
  <a href="../../actions/workflows/ci.yml"><img src="../../actions/workflows/ci.yml/badge.svg" alt="État de la CI"></a>
</p>

> Projet réalisé pour le titre RNCP 36146 « Concepteur Développeur de Solutions Digitales » (session janvier 2027). Le sujet, les organisations et les personnes citées sont fictifs.

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Design](#design)
3. [Architecture et stack](#architecture-et-stack)
4. [Modèle de données](#modèle-de-données)
5. [Diagrammes UML](#diagrammes-uml)
6. [API REST](#api-rest)
7. [Structure du dépôt](#structure-du-dépôt)
8. [Installation](#installation)
9. [Lancement](#lancement)
10. [Tests et qualité](#tests-et-qualité)
11. [Comptes de démonstration](#comptes-de-démonstration)
12. [Méthode de travail](#méthode-de-travail)
13. [Sécurité, RGPD et accessibilité](#sécurité-rgpd-et-accessibilité)
14. [Avancement](#avancement)
15. [Usage de l'IA](#usage-de-lia)

## Fonctionnalités

| Profil            | Ce qu'il peut faire (MVP)                                                                                                   | User stories        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Commerce donateur | Déclarer un lot (catégorie, poids, date limite, créneau), suivre ses lots, télécharger ses attestations de don en PDF       | US-COM-01 à 03      |
| Association       | Consulter les lots disponibles, réserver un lot, obtenir un bon d'enlèvement, confirmer la collecte avec le code de retrait | US-ASSO-01 à 03     |
| Coordination      | Valider les inscriptions, suivre les flux du département, produire les attestations de dons par commerce et par période     | US-COORD-01, 02, 04 |
| Tous              | Se connecter, se déconnecter, demander une inscription, réinitialiser son mot de passe par e-mail                           | US-AUTH-01 à 04     |

Cycle de vie d'un lot : `Disponible → Réservé → Collecté → Attesté`, avec les sorties `Annulé` et `Expiré`.

## Design

Design system **D « La main tendue »**, validé le 19/12/2026 après trois séries de pistes (wireframes, puis six directions de style, puis maquettes v1 à v4).

<p align="center">
  <img src="docs/design/design-system.png" alt="Planche du design system : couleurs, typographie, boutons, statuts, cartes de lot" width="900">
</p>

### Logo

L'anse du panier est un arceau formé de deux bras, vert d'eau et corail, qui se serrent la main : le don entre un commerce et une association.

|                                    Couleur                                    |                                  Noir                                   |                                          Blanc sur vert                                          |                                   Icône d'application                                    |
| :---------------------------------------------------------------------------: | :---------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------: |
| <img src="docs/design/logos/logo5-couleur.svg" width="96" alt="Logo couleur"> | <img src="docs/design/logos/logo5-noir.svg" width="96" alt="Logo noir"> | <img src="docs/design/logos/logo5-blanc-sur-vert.svg" width="96" alt="Logo blanc sur fond vert"> | <img src="docs/design/logos/logo5-icone-appli.svg" width="96" alt="Icône d'application"> |

### Fondations

| Jeton           | Valeur    | Contraste sur blanc | Usage                           |
| --------------- | --------- | ------------------- | ------------------------------- |
| `primary`       | `#0F5F5C` | 7,5:1               | Boutons, liens, en-têtes        |
| `primary-hover` | `#0A4745` | 10,5:1              | Survol, appui                   |
| `teal`          | `#0F7B74` | 5,1:1               | Accents, main gauche du logo    |
| `coral`         | `#D64A2B` | 4,3:1               | Aplat seulement (logo, urgence) |
| `coral-text`    | `#B4370F` | 6,0:1               | Texte d'urgence                 |
| `bg`            | `#F2F7F6` | —                   | Fond d'application              |
| `text`          | `#14302F` | 14,1:1              | Texte courant                   |
| `muted`         | `#4A5E5D` | 6,9:1               | Texte secondaire                |
| `border`        | `#748A89` | 3,7:1               | Bordures de champs              |
| `focus`         | `#0B57D0` | 5,9:1               | Anneau de focus clavier 3 px    |
| `error`         | `#B3261E` | 6,5:1               | Erreurs de saisie               |

- **Typographie** : titres en Nunito ExtraBold (28 et 22 px), texte en Atkinson Hyperlegible Next (16/24, légende 14/20). Polices auto-hébergées avec Fontsource, sans appel à Google Fonts.
- **Formes** : rayon de 24 px pour les cartes et les champs ; tout élément de 48 px ou moins devient une pilule ou un cercle.
- **Cibles tactiles** de 48 px minimum, espacements 4, 8, 12, 16, 24, 32 px.
- **Statuts d'un lot** : toujours une icône et un libellé, jamais la couleur seule.

| Statut     | Texte     | Fond      |
| ---------- | --------- | --------- |
| Disponible | `#1D4F91` | `#E6EEF9` |
| Réservé    | `#8A4B00` | `#FDF0DC` |
| Collecté   | `#1E6B45` | `#E3F2E9` |
| Annulé     | `#4A5058` | `#ECEEF0` |
| Expiré     | `#A3241B` | `#FBE7E5` |
| Attesté    | `#5B3A99` | `#EFE9FA` |

Les jetons sont dans [`docs/design/tokens.json`](docs/design/tokens.json) (format Tokens Studio, importable dans Figma) et repris dans le thème Tailwind de [`apps/web/src/app/globals.css`](apps/web/src/app/globals.css). Fiche complète : [`docs/design/design-system.md`](docs/design/design-system.md).

### Maquettes

25 écrans mobiles et desktop. Toutes les maquettes sont dans [`docs/design/maquettes/`](docs/design/maquettes/), et un prototype cliquable hors ligne dans [`docs/design/prototype-cliquable.html`](docs/design/prototype-cliquable.html) (à télécharger puis ouvrir dans un navigateur).

|                                      Connexion                                       |                                      Commerce : déclarer un lot                                       |                                Association : lots disponibles                                |                              Association : confirmer la collecte                              |
| :----------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------: |
| <img src="docs/design/maquettes/E-AUTH-01.png" width="180" alt="Écran de connexion"> | <img src="docs/design/maquettes/E-COM-02.png" width="180" alt="Déclaration d'un lot, étape 1 : quoi"> | <img src="docs/design/maquettes/E-ASSO-01.png" width="180" alt="Liste des lots disponibles"> | <img src="docs/design/maquettes/E-ASSO-04.png" width="180" alt="Confirmation de la collecte"> |

<p align="center">
  <img src="docs/design/maquettes/E-COORD-02.png" alt="Coordination : suivi des lots par urgence" width="900">
</p>

| Code écran      | Écrans                                                                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-AUTH-01 à 03  | Connexion, mot de passe oublié, demande d'inscription                                                                                               |
| E-COM-01 à 08   | Accueil commerce, déclaration d'un lot en 3 étapes (quoi, combien, quand), détail d'un lot, mes attestations, mes lots, profil                      |
| E-ASSO-01 à 08  | Lots disponibles, détail d'un lot, ma réservation (hors ligne), confirmer la collecte, mes réservations, profil, détail d'un lot sec, notifications |
| E-COORD-01 à 05 | Inscriptions à valider, suivi des lots par urgence (et menu replié 02b), produire une attestation, partenaires, fiche d'un lot                      |

## Architecture et stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16"> <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.9"> <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"> <img src="https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js 22"> <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5"> <img src="https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white" alt="Zod 4"> <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma 7"> <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 17">
  <br>
  <img src="https://img.shields.io/badge/pdfkit-0.21-B30B00?logo=adobeacrobatreader&logoColor=white" alt="pdfkit 0.21"> <img src="https://img.shields.io/badge/Vitest-tests-6E9F18?logo=vitest&logoColor=white" alt="Vitest tests"> <img src="https://img.shields.io/badge/ESLint-10-4B32C3?logo=eslint&logoColor=white" alt="ESLint 10"> <img src="https://img.shields.io/badge/Prettier-format-1A2B34?logo=prettier&logoColor=F7B93E" alt="Prettier format"> <img src="https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions&logoColor=white" alt="GitHub Actions CI"> <img src="https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white" alt="Docker compose"> <img src="https://img.shields.io/badge/Jira-Scrum-0052CC?logo=jira&logoColor=white" alt="Jira Scrum"> <img src="https://img.shields.io/badge/Figma-design-F24E1E?logo=figma&logoColor=white" alt="Figma design">
</p>

```mermaid
flowchart LR
    subgraph Navigateur["Navigateur · PWA"]
        WEB["Next.js 16 · React 19<br>Tailwind 4 · composants shadcn"]
    end
    subgraph API["API REST /api/v1 · Node 22 + Express 5"]
        direction TB
        R["routes/<br>HTTP, rôles"] --> SC["schemas/<br>validation Zod"]
        R --> SV["services/<br>règles métier, transactions"]
        SV --> L["lib/<br>calculs purs, PDF, jetons"]
    end
    DB[("PostgreSQL 17")]
    WEB -- "/api/v1 (réécriture Next,<br>cookie httpOnly même origine)" --> R
    SV -- "Prisma 7" --> DB
```

Le front et l'API sont servis sur la même origine : Next.js réécrit `/api/v1/*` vers l'API, ce qui garde la session dans un cookie `httpOnly` sans exposer de jeton au JavaScript. Côté API, une route ne contient pas de logique métier : elle valide l'entrée (`schemas/`), appelle un service (`services/`) qui applique les règles et parle à la base, et les calculs sensibles (attestations, codes) sont des fonctions pures testées unitairement (`lib/`).

| Couche     | Technologies                                                                                                                                                                                                                                                                                                                                               | Choix                                                  | Pourquoi                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| Front      | <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16"> <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19"> <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.9">                          | Next.js 16 (App Router), React 19, TypeScript          | PWA installable, rendu serveur, un seul langage sur tout le projet   |
| Interface  | <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"> <img src="https://img.shields.io/badge/shadcn%2Fui-style-000000?logo=shadcnui&logoColor=white" alt="shadcn%2Fui style"> <img src="https://img.shields.io/badge/Lucide-icônes-F56565?logo=lucide&logoColor=white" alt="Lucide icônes"> | Tailwind CSS 4, composants au format shadcn/ui, Lucide | Composants accessibles que l'on possède, thème piloté par les jetons |
| API        | <img src="https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js 22"> <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express 5"> <img src="https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white" alt="Zod 4">                                               | Node.js 22, Express 5, Zod                             | API REST simple, validation stricte des entrées                      |
| Données    | <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 17"> <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma 7">                                                                                                                                      | PostgreSQL 17, Prisma 7                                | Relationnel adapté au cycle de vie d'un lot, migrations versionnées  |
| Documents  | <img src="https://img.shields.io/badge/pdfkit-0.21-B30B00?logo=adobeacrobatreader&logoColor=white" alt="pdfkit 0.21">                                                                                                                                                                                                                                      | pdfkit                                                 | Attestations PDF générées côté serveur, sans navigateur              |
| Tests      | <img src="https://img.shields.io/badge/Vitest-tests-6E9F18?logo=vitest&logoColor=white" alt="Vitest tests">                                                                                                                                                                                                                                                | Vitest, Supertest                                      | Tests unitaires et d'intégration de l'API                            |
| Qualité    | <img src="https://img.shields.io/badge/ESLint-10-4B32C3?logo=eslint&logoColor=white" alt="ESLint 10"> <img src="https://img.shields.io/badge/Prettier-format-1A2B34?logo=prettier&logoColor=F7B93E" alt="Prettier format">                                                                                                                                 | ESLint, Prettier, Husky, lint-staged, commitlint       | Style homogène, commits conventionnels vérifiés                      |
| CI         | <img src="https://img.shields.io/badge/GitHub_Actions-CI-2088FF?logo=githubactions&logoColor=white" alt="GitHub Actions CI">                                                                                                                                                                                                                               | GitHub Actions                                         | Lint, types, migrations, tests, build et audit à chaque push         |
| Conteneurs | <img src="https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white" alt="Docker compose">                                                                                                                                                                                                                                            | Docker, Docker Compose                                 | Environnement identique en local, en CI et en recette                |
| Projet     | <img src="https://img.shields.io/badge/Jira-Scrum-0052CC?logo=jira&logoColor=white" alt="Jira Scrum"> <img src="https://img.shields.io/badge/Figma-design-F24E1E?logo=figma&logoColor=white" alt="Figma design">                                                                                                                                           | Jira Software, Figma                                   | Backlog Scrum et sprints, maquettes et design system                 |

## Modèle de données

Schéma Prisma : [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma). Toutes les tables ont une clé primaire UUID, et les noms de colonnes sont en `snake_case` en base.

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "emploie"
    ORGANIZATION ||--o{ FOOD_LOT : "donne (commerce)"
    ORGANIZATION ||--o{ COLLECTION_VOUCHER : "réserve (association)"
    ORGANIZATION ||--o{ TAX_CERTIFICATE : "reçoit (commerce)"
    FOOD_LOT ||--o| COLLECTION_VOUCHER : "fait l'objet de"
    TAX_CERTIFICATE ||--|{ COLLECTION_VOUCHER : "atteste"
    USER |o--o{ TAX_CERTIFICATE : "émet (coordination)"
    USER |o--o{ USER : "instruit (coordination)"
    USER ||--o{ PASSWORD_RESET_TOKEN : "demande"

    ORGANIZATION {
        uuid id PK
        varchar name
        enum type "DONOR_COMMERCE ou BENEFICIARY_ASSO"
        char siret UK "commerce, 14 chiffres"
        varchar rna_number UK "association"
        varchar address
        char postal_code
        varchar city
        boolean has_cold_vehicle
    }
    USER {
        uuid id PK
        varchar email UK
        varchar password_hash "bcrypt"
        varchar first_name
        varchar last_name
        enum role "COMMERCE, ASSOCIATION, COORDINATION"
        enum status "PENDING, ACTIVE, SUSPENDED, REJECTED"
        timestamp privacy_consent_at "consentement RGPD"
        uuid reviewed_by_id FK "coordination"
        varchar review_note "motif du refus"
        uuid organization_id FK
    }
    FOOD_LOT {
        uuid id PK
        varchar title
        enum category "DRY, FRESH, FROZEN"
        decimal weight_kg
        decimal market_value_eur
        date expiration_date
        enum expiration_type "DLC ou DDM"
        timestamp pickup_start
        timestamp pickup_end
        enum status "cycle de vie du lot"
        uuid donor_id FK
    }
    COLLECTION_VOUCHER {
        uuid id PK
        varchar code UK "bon PS91-XXXXX"
        char pickup_code "code de retrait, 6 chiffres"
        uuid lot_id FK,UK
        uuid association_id FK
        timestamp reserved_at
        timestamp collected_at
        decimal collected_weight_kg "poids réel"
        decimal collected_value_eur "valeur réelle"
        timestamp cancelled_at
        uuid certificate_id FK
    }
    TAX_CERTIFICATE {
        uuid id PK
        varchar number UK "ATT-AAAA-NNNN"
        uuid donor_id FK
        date period_start
        date period_end
        decimal value_eur "total figé"
        decimal weight_kg "total figé"
        timestamp issued_at
        uuid issued_by_id FK
    }
    PASSWORD_RESET_TOKEN {
        uuid id PK
        uuid user_id FK
        char token_hash UK "SHA-256, jamais le jeton en clair"
        timestamp expires_at "30 minutes"
        timestamp used_at "usage unique"
    }
```

| Table                  | Rôle                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `organization`         | Commerce donateur ou association bénéficiaire. Le SIRET (commerce) et le numéro RNA (association) sont uniques.                          |
| `user`                 | Compte de connexion, rattaché à une organisation (sauf la coordination). Un compte `PENDING` ne peut pas se connecter.                   |
| `food_lot`             | Lot d'invendus déclaré par un commerce : poids et valeur **déclarés**, date limite, créneau de retrait, statut.                          |
| `collection_voucher`   | Bon d'enlèvement créé à la réservation (un seul par lot) ; porte le code de retrait, puis le poids et la valeur **réels** à la collecte. |
| `tax_certificate`      | Attestation de dons d'un commerce sur une période : regroupe plusieurs bons, totaux figés à l'émission, numéro unique.                   |
| `password_reset_token` | Lien « mot de passe oublié » : hachage du jeton, expiration à 30 minutes, usage unique. Seule table supprimée en cascade avec le compte. |

**Règles garanties par la base** : un lot n'a qu'un bon (`lot_id` unique), un bon n'appartient qu'à une attestation (`certificate_id`), les suppressions en cascade sont interdites (`ON DELETE RESTRICT`) pour ne jamais perdre l'historique d'un don, et les montants sont en `DECIMAL` (pas de flottants pour de l'argent).

### Cycle de vie d'un lot

```mermaid
stateDiagram-v2
    direction LR
    [*] --> AVAILABLE : le commerce déclare le lot
    AVAILABLE --> RESERVED : une association réserve
    AVAILABLE --> CANCELLED : le commerce annule
    AVAILABLE --> EXPIRED : date limite dépassée
    RESERVED --> COLLECTED : retrait confirmé avec le code
    RESERVED --> CANCELLED : annulation
    COLLECTED --> CERTIFIED : attestation émise
    CERTIFIED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

Chaque transition est une mise à jour **conditionnelle** (`UPDATE … WHERE status = 'AVAILABLE'`) : si deux associations réservent le même lot au même instant, une seule réussit, l'autre reçoit une erreur 409.

## Diagrammes UML

### Cas d'utilisation

```mermaid
flowchart LR
    C(["👤 Commerce<br>donateur"])
    A(["👤 Association"])
    K(["👤 Coordination"])

    subgraph Systeme["Le Panier Solidaire 91"]
        direction LR
        subgraph SC[" "]
            direction TB
            D(("Déclarer<br>un lot"))
            S(("Suivre et<br>annuler ses lots"))
            T(("Télécharger ses<br>attestations PDF"))
        end
        subgraph SA[" "]
            direction TB
            V(("Consulter les<br>lots disponibles"))
            R(("Réserver<br>un lot"))
            B(("Obtenir le bon<br>d'enlèvement"))
            Q(("Confirmer la collecte<br>avec le code"))
        end
        subgraph SK[" "]
            direction TB
            I(("Valider les<br>inscriptions"))
            G(("Produire une<br>attestation de dons"))
            F(("Superviser<br>les flux"))
        end
        AUTH(("Se connecter /<br>se déconnecter"))
    end

    C --- D & S & T
    A --- V & R & Q
    I & G & F --- K
    C & A --- AUTH --- K
    R -. "«include»" .-> B
    G -. "«include»" .-> T
```

### Séquence : réserver un lot (US-ASSO-02)

```mermaid
sequenceDiagram
    autonumber
    actor A as Association
    participant W as PWA Next.js
    participant API as API Express
    participant DB as PostgreSQL

    A->>W: « Réserver ce lot »
    W->>API: POST /api/v1/lots/:id/claim (cookie de session)
    API->>API: requireAuth + requireRole(ASSOCIATION)
    API->>DB: BEGIN
    API->>DB: UPDATE food_lot SET status = RESERVED<br>WHERE id = :id AND status = AVAILABLE
    alt 1 ligne modifiée
        API->>DB: INSERT collection_voucher (code PS91-XXXXX, code de retrait)
        API->>DB: COMMIT
        API-->>W: 201 { reservation }
        W-->>A: Bon d'enlèvement affiché
    else 0 ligne (déjà réservé par une autre association)
        API->>DB: ROLLBACK
        API-->>W: 409 LOT_ALREADY_RESERVED
        W-->>A: « Ce lot vient d'être réservé »
    end
```

### Séquence : confirmer la collecte (US-ASSO-03)

```mermaid
sequenceDiagram
    autonumber
    actor A as Bénévole (association)
    actor C as Commerçant
    participant API as API Express
    participant DB as PostgreSQL

    C->>A: Montre le code de retrait à 6 chiffres (visible du seul commerce)
    A->>API: POST /api/v1/lots/:id/collect { code, poids et valeur réels }
    API->>API: Limite : 10 codes faux par quart d'heure
    API->>DB: Bon de cette association pour ce lot ?
    alt code correct (comparaison à temps constant)
        API->>DB: lot RESERVED → COLLECTED, bon : collected_at, poids, valeur
        API-->>A: 200 « Collecte confirmée »
    else code faux
        API-->>A: 422 WRONG_CODE
    end
```

### Séquence : produire une attestation de dons (US-COORD-02, US-COM-03)

```mermaid
sequenceDiagram
    autonumber
    actor K as Coordination
    actor C as Commerce
    participant API as API Express
    participant DB as PostgreSQL

    K->>API: GET /coordination/certificates/preview?donorId&from&to
    API->>DB: Bons COLLECTED non attestés du commerce sur la période
    API-->>K: Lots inclus, totaux sur les valeurs réelles
    K->>API: POST /coordination/certificates
    API->>DB: BEGIN
    API->>DB: UPDATE food_lot SET status = CERTIFIED WHERE status = COLLECTED
    alt tous les lots basculent
        API->>DB: INSERT tax_certificate (ATT-AAAA-NNNN, totaux figés)
        API->>DB: Rattache les bons, COMMIT
        API-->>K: 201 { certificate }
    else un lot attesté entre-temps
        API->>DB: ROLLBACK
        API-->>K: 409 ALREADY_CERTIFIED
    end
    C->>API: GET /certificates/:id/pdf
    API->>DB: Attestation de ce commerce ? (sinon 404)
    API-->>C: PDF (reçu art. 238 bis CGI, modèle Cerfa 16216*01)
```

## API REST

Toutes les routes sont préfixées par `/api/v1`. Les erreurs suivent le format `{ "error": "CODE", "message": "texte en français" }`.

| Méthode | Route                                     | Rôle                   | Effet                                                                 |
| ------- | ----------------------------------------- | ---------------------- | --------------------------------------------------------------------- |
| GET     | `/health`                                 | public                 | Sonde de vie (Docker, CI)                                             |
| POST    | `/auth/login`                             | public                 | Connexion, pose le cookie `httpOnly` (limité en débit)                |
| POST    | `/auth/register`                          | public                 | Demande d'inscription, compte en attente (limité en débit)            |
| POST    | `/auth/logout`                            | connecté               | Déconnexion                                                           |
| GET     | `/auth/me`                                | connecté               | Profil de l'utilisateur connecté                                      |
| POST    | `/auth/password/forgot`                   | public                 | Envoie un lien de réinitialisation (réponse neutre)                   |
| GET     | `/auth/password/reset/:token`             | public                 | Le lien est-il encore valable ?                                       |
| POST    | `/auth/password/reset`                    | public                 | Nouveau mot de passe, lien à usage unique (30 min)                    |
| GET     | `/lookup/company?siret=…` ou `?rna=…`     | public                 | Nom et adresse depuis l'annuaire des entreprises (limité)             |
| POST    | `/lots`                                   | COMMERCE               | Déclarer un lot                                                       |
| GET     | `/lots/mine`                              | COMMERCE               | Mes lots, avec le code de retrait des lots réservés                   |
| POST    | `/lots/:id/cancel`                        | COMMERCE               | Annuler un lot disponible                                             |
| GET     | `/lots/available`                         | ASSOCIATION            | Lots disponibles (filtrés selon le véhicule froid)                    |
| GET     | `/lots/:id/offer`                         | ASSOCIATION            | Détail d'un lot disponible                                            |
| POST    | `/lots/:id/claim`                         | ASSOCIATION            | Réserver, crée le bon d'enlèvement                                    |
| POST    | `/lots/:id/collect`                       | ASSOCIATION            | Confirmer la collecte avec le code de retrait                         |
| GET     | `/reservations`, `/reservations/:id`      | ASSOCIATION            | Mes réservations et le détail d'un bon                                |
| GET     | `/coordination/registrations`             | COORDINATION           | Demandes d'inscription en attente                                     |
| GET     | `/coordination/registrations/count`       | COORDINATION           | Nombre de demandes en attente                                         |
| POST    | `/coordination/registrations/:id/approve` | COORDINATION           | Valider une inscription                                               |
| POST    | `/coordination/registrations/:id/reject`  | COORDINATION           | Refuser avec un motif, envoyé par e-mail                              |
| GET     | `/coordination/donors`                    | COORDINATION           | Commerces donateurs                                                   |
| GET     | `/coordination/lots`                      | COORDINATION           | Lots du réseau filtrés et triés par urgence, indicateurs              |
| GET     | `/coordination/lots/:id`                  | COORDINATION           | Fiche d'un lot et historique de ses statuts                           |
| GET     | `/coordination/impact?from&to`            | COORDINATION           | Bilan d'impact (kilos, repas, valeur, par mois, principaux donateurs) |
| GET     | `/coordination/certificates/preview`      | COORDINATION           | Aperçu d'une attestation (lots inclus, totaux)                        |
| GET     | `/coordination/certificates`              | COORDINATION           | Attestations émises                                                   |
| POST    | `/coordination/certificates`              | COORDINATION           | Émettre une attestation                                               |
| GET     | `/certificates`                           | COMMERCE               | Mes attestations                                                      |
| GET     | `/certificates/:id/pdf`                   | COMMERCE, COORDINATION | PDF de l'attestation (404 si elle n'est pas la vôtre)                 |

## Structure du dépôt

```
.
├── apps/
│   ├── api/                 API Express + Prisma
│   │   ├── prisma/          schéma, migrations, jeu de démonstration
│   │   ├── assets/          logo noir des attestations PDF
│   │   ├── src/             app.ts, server.ts
│   │   │   ├── routes/      routeurs Express (HTTP, rôles)
│   │   │   ├── schemas/     validation Zod des entrées
│   │   │   ├── services/    règles métier et accès aux données
│   │   │   ├── lib/         fonctions pures (calcul des attestations, PDF, codes, jetons)
│   │   │   └── middlewares/ authentification et rôles
│   │   └── test/            tests Vitest + Supertest
│   └── web/                 PWA Next.js
│       ├── public/brand/    logos et icônes
│       └── src/             app/ (pages, manifeste), components/ (design system)
├── docs/design/             logos, maquettes, jetons, prototype, fiche du design system
├── .github/                 CI et modèle de pull request
├── docker-compose.yml
└── .env.example
```

## Installation

Prérequis : **Node.js 22** ou plus, **npm 10**, et **Docker** (ou un PostgreSQL 16+ local).

```bash
git clone https://github.com/YannMIAMBANZILA/panier-solidaire-91.git
cd panier-solidaire-91
cp .env.example .env
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local   # facultatif
npm install
```

## Lancement

### Tout avec Docker

```bash
docker compose up --build
```

- Application web : http://localhost:3000
- API : http://localhost:4000/api/v1/health
- Boîte mail de test (Mailpit) : http://localhost:8025, tous les e-mails de l'application y arrivent

Puis, une seule fois, le jeu de démonstration :

```bash
docker compose exec api npx prisma db seed
```

### En développement (rechargement à chaud)

```bash
docker compose up -d db mailpit   # PostgreSQL et la boîte mail de test
npm run db:migrate          # applique les migrations
npm run db:seed             # charge les comptes et lots de démonstration
npm run dev                 # API sur :4000 et web sur :3000 (en parallèle, journaux [api] et [web])
```

| Commande             | Effet                                                     |
| -------------------- | --------------------------------------------------------- |
| `npm run dev`        | Lance l'API et le front en parallèle                      |
| `npm run build`      | Construit l'API et le front                               |
| `npm run db:migrate` | Crée ou applique les migrations (développement)           |
| `npm run db:deploy`  | Applique les migrations existantes (CI, recette)          |
| `npm run db:seed`    | Recharge le jeu de démonstration                          |
| `npm run db:reset`   | Vide la base et rejoue migrations et jeu de démonstration |

### E-mails

L'API envoie ses e-mails (mot de passe oublié, décision d'inscription) en SMTP avec [Nodemailer](https://nodemailer.com).

- **Développement** : [Mailpit](https://mailpit.axllent.org) intercepte tout, rien ne part sur Internet. Ouvrez http://localhost:8025 pour lire les messages. En développement hors Docker, ajoutez `SMTP_HOST=127.0.0.1` et `SMTP_PORT=1025` dans **`apps/api/.env`** (l'API lit le `.env` de son propre dossier), puis relancez `npm run dev`.
- **Sans `SMTP_HOST`** : les e-mails s'affichent dans la console de l'API.
- **Production** : renseigner `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` et `MAIL_FROM` avec le SMTP d'un service d'envoi (Brevo, Mailjet…), sans changer le code. Voir `.env.example`.

### Recette en ligne (VPS)

Configuration de production dans [`deploy/`](deploy) : `docker-compose.prod.yml` (Caddy en HTTPS automatique devant le site, API et base non exposées), `Caddyfile`, `.env.example` et `backup.sh` (sauvegarde quotidienne de la base). Procédure complète, DNS, e-mails Brevo et sauvegardes : [`docs/deploiement.md`](docs/deploiement.md).

```bash
cp deploy/.env.example deploy/.env   # DOMAIN, mots de passe, SMTP
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

## Tests et qualité

```bash
npm test               # tests Vitest + Supertest de l'API (base PostgreSQL démarrée et migrée)
npm run lint           # ESLint sur l'API et le front
npm run typecheck      # TypeScript strict
npm run format:check   # Prettier
```

La CI GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) rejoue ces étapes à chaque push et pull request, avec un service PostgreSQL : formatage, lint, types, migrations et jeu de démonstration, tests, build, puis `npm audit --audit-level=high`.

Un job séparé mesure l'**EcoIndex** (GreenIT) des 8 écrans principaux à chaque version et l'affiche dans le résumé de la CI : `node scripts/ecoindex.mjs > docs/qualite/ecoindex.md` en local, site et API démarrés. Dernière mesure : [docs/qualite/ecoindex.md](docs/qualite/ecoindex.md) (moyenne 86/100, note A).

## Comptes de démonstration

Chargés par `npm run db:seed`. Mot de passe commun : **`Panier91!demo`**.

| Profil                 | Identifiant                       | Organisation                                      |
| ---------------------- | --------------------------------- | ------------------------------------------------- |
| Commerce donateur      | `commerce@demo.panier91.test`     | Boulangerie du Marché, Corbeil-Essonnes           |
| Commerce donateur      | `commerce2@demo.panier91.test`    | Supérette Les Halles, Évry-Courcouronnes          |
| Association            | `association@demo.panier91.test`  | Entraide Alimentaire Essonne (véhicule réfrigéré) |
| Association            | `association2@demo.panier91.test` | Les Restos du Cœur de Ris (sans véhicule froid)   |
| Coordination           | `coordination@demo.panier91.test` | Coordination départementale                       |
| Inscription en attente | `en-attente@demo.panier91.test`   | Les Restos du Quartier (association à valider)    |
| Inscription en attente | `primeur@demo.panier91.test`      | Primeur du Marché (commerce à valider)            |

Le jeu contient aussi sept lots couvrant les statuts Disponible, Réservé, Collecté et Attesté, leurs bons de collecte et une attestation de don (ATT-2026-0001).

Pour essayer la confirmation de collecte : connectez-vous avec `commerce2@`, qui voit le code de retrait **482 915** sur « Pâtes et conserves ». Puis, avec `association@`, ouvrez Réservations, choisissez ce bon, cliquez sur « J'ai collecté ce lot » et saisissez ce code.

Pour essayer les inscriptions : sur la page de connexion, « Demander une inscription » (un SIRET ou un RNA valide est exigé, code postal en 91). Puis, avec `coordination@`, ouvrez « Inscriptions » dans le menu latéral : validez ou refusez avec un motif. En développement, l'e-mail envoyé à la structure s'affiche dans les journaux de l'API (`[mail]`).

Pour essayer le suivi des lots : avec `coordination@`, vous arrivez sur « Suivi des lots ». Les lots non réservés dont le créneau finit dans moins de 2 h sont en tête, signalés par ⚠ et un texte. Filtrez par statut, commerce ou période, puis ouvrez un lot pour voir son historique. Un lot disponible dont le créneau est passé apparaît « Expiré » : le statut est recalculé à chaque lecture, sans tâche planifiée.

Pour essayer les attestations : connectez-vous avec `coordination@`, ouvrez « Attestations » dans le menu latéral, choisissez la Boulangerie du Marché sur la dernière semaine : deux lots collectés (9,5 kg, 34,50 €) sont prêts à être attestés. Générez l'attestation, puis retrouvez-la avec `commerce@` dans l'onglet Attestations et téléchargez le PDF.

## Méthode de travail

- **Scrum** avec Jira Software (projet **PS91**) : 7 epics, sprints de 4 jours pendant la phase de réalisation.
- **GitHub Flow** : une branche courte par ticket (`feat/PS91-16-declarer-lot`), fusion dans `main` par pull request, CI verte obligatoire.
- **Conventional Commits** avec la clé Jira en portée, vérifiés par commitlint : `feat(PS91-16): déclarer un lot`.
- **Bogues** documentés dans Jira selon le modèle du ticket PS91-28.
- Détails : [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Sécurité, RGPD et accessibilité

- Aucun secret versionné : seul `.env.example` est suivi par Git.
- En-têtes de sécurité HTTP (Helmet), CORS restreint à l'origine du front, taille des requêtes limitée.
- Mots de passe hachés avec bcrypt (12 tours), validation des entrées avec Zod.
- Inscription : le SIRET (ou le RNA) pré-remplit nom et adresse grâce à l'[API Recherche d'entreprises](https://recherche-entreprises.api.gouv.fr/docs/) de l'État (gratuite, sans clé). L'appel part du serveur, seules des données publiques sur la structure sont échangées ; si l'annuaire ne répond pas, la saisie manuelle prend le relais.
- Mot de passe oublié : jeton aléatoire de 256 bits, seul son hachage SHA-256 est stocké, usage unique, 30 minutes, réponse identique que le compte existe ou non, débit limité.
- Données minimales sur les personnes (nom, prénom, e-mail professionnel), aucune donnée sur les bénéficiaires finaux.
- Polices et ressources auto-hébergées : aucun transfert vers des tiers au chargement des pages.
- Cible **WCAG 2.2 AA / RGAA 4.1.2** : contrastes vérifiés, focus visible, cibles de 48 px, statuts jamais portés par la seule couleur, respect de `prefers-reduced-motion`.
- **Pages légales** : mentions légales (LCEN), politique de confidentialité (RGPD), déclaration d'accessibilité (RGAA, « partiellement conforme ») et engagements RSE, liées en pied de page des écrans publics.

## Avancement

| Sprint                  | Dates                 | Objectif                                                   | Version  |
| ----------------------- | --------------------- | ---------------------------------------------------------- | -------- |
| Sprint 0 · Fondations   | 20-21/12/2026         | Socle technique, base de données, CI, design system        | v0.1.0   |
| Sprint 1 · Commerce     | 22-26/12/2026         | Authentification, déclaration et suivi des lots            | v0.2.0   |
| Sprint 2 · Association  | 27-30/12/2026         | Consultation, réservation, bon d'enlèvement                | v0.3.0   |
| Sprint 3 · Coordination | 31/12/2026-03/01/2027 | Validation des inscriptions, tableau de bord, attestations | v0.4.0   |
| Stabilisation           | 04-09/01/2027         | Audit RGAA, sécurité, correction des bogues, documentation | —        |
| Remise                  | 10/01/2027            | Gel du dépôt, tag `remise`                                 | `remise` |

La version remise au jury correspond au tag **`remise`**.

<p align="center">
  <img src="docs/design/apercu-accueil-sprint0.png" alt="Page d'accueil à la fin du sprint 0 : en-tête vert avec le logo, trois profils et aperçu des statuts" width="700">
</p>

## Usage de l'IA

Un assistant IA (Claude, Anthropic) a été utilisé pour l'outillage du dépôt, la génération du squelette de code et la relecture. Chaque usage est tracé dans Jira (libellé `ia`) et détaillé dans l'annexe « Usage de l'IA » du dossier : outil, objectif, prompts principaux et vérifications faites.
