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
4. [Structure du dépôt](#structure-du-dépôt)
5. [Installation](#installation)
6. [Lancement](#lancement)
7. [Tests et qualité](#tests-et-qualité)
8. [Comptes de démonstration](#comptes-de-démonstration)
9. [Méthode de travail](#méthode-de-travail)
10. [Sécurité, RGPD et accessibilité](#sécurité-rgpd-et-accessibilité)
11. [Avancement](#avancement)
12. [Usage de l'IA](#usage-de-lia)

## Fonctionnalités

| Profil            | Ce qu'il peut faire (MVP)                                                                                   | User stories        |
| ----------------- | ----------------------------------------------------------------------------------------------------------- | ------------------- |
| Commerce donateur | Déclarer un lot (catégorie, poids, date limite, créneau), suivre ses lots, recevoir ses attestations de don | US-COM-01 à 03      |
| Association       | Consulter les lots disponibles, réserver un lot, obtenir un bon d'enlèvement, confirmer la collecte         | US-ASSO-01 à 03     |
| Coordination      | Valider les inscriptions, suivre les flux du département, superviser les lots                               | US-COORD-01, 02, 04 |
| Tous              | Se connecter, se déconnecter, réinitialiser son mot de passe, demander une inscription                      | US-AUTH-01 à 03     |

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

```
Navigateur (PWA)                    API REST /api/v1                  Données
┌────────────────────┐   HTTPS    ┌──────────────────────┐  Prisma  ┌──────────────┐
│ Next.js 16 (React) │ ─────────► │ Node 22 + Express 5  │ ───────► │ PostgreSQL 17│
│ Tailwind 4, shadcn │   JSON     │ Zod, Helmet, CORS    │          └──────────────┘
└────────────────────┘            └──────────────────────┘
          └──────────────── Docker Compose (dev), hébergeur cloud français (recette) ─┘
```

| Couche     | Choix                                                  | Pourquoi                                                             |
| ---------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| Front      | Next.js 16 (App Router), React 19, TypeScript          | PWA installable, rendu serveur, un seul langage sur tout le projet   |
| Interface  | Tailwind CSS 4, composants au format shadcn/ui, Lucide | Composants accessibles que l'on possède, thème piloté par les jetons |
| API        | Node.js 22, Express 5, Zod                             | API REST simple, validation stricte des entrées                      |
| Données    | PostgreSQL 17, Prisma 7                                | Relationnel adapté au cycle de vie d'un lot, migrations versionnées  |
| Tests      | Vitest, Supertest                                      | Tests unitaires et d'intégration de l'API                            |
| Qualité    | ESLint, Prettier, Husky, lint-staged, commitlint       | Style homogène, commits conventionnels vérifiés                      |
| CI         | GitHub Actions                                         | Lint, types, migrations, tests, build et audit à chaque push         |
| Conteneurs | Docker, Docker Compose                                 | Environnement identique en local, en CI et en recette                |

## Structure du dépôt

```
.
├── apps/
│   ├── api/                 API Express + Prisma
│   │   ├── prisma/          schéma, migrations, jeu de démonstration
│   │   ├── src/             app.ts, server.ts, routes/, lib/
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

Puis, une seule fois, le jeu de démonstration :

```bash
docker compose exec api npx prisma db seed
```

### En développement (rechargement à chaud)

```bash
docker compose up -d db     # PostgreSQL seul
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

## Tests et qualité

```bash
npm test               # tests Vitest + Supertest de l'API (base PostgreSQL démarrée et migrée)
npm run lint           # ESLint sur l'API et le front
npm run typecheck      # TypeScript strict
npm run format:check   # Prettier
```

La CI GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) rejoue ces étapes à chaque push et pull request, avec un service PostgreSQL : formatage, lint, types, migrations et jeu de démonstration, tests, build, puis `npm audit --audit-level=high`.

## Comptes de démonstration

Chargés par `npm run db:seed`. Mot de passe commun : **`Panier91!demo`**.

| Profil                 | Identifiant                       | Organisation                                      |
| ---------------------- | --------------------------------- | ------------------------------------------------- |
| Commerce donateur      | `commerce@demo.panier91.test`     | Boulangerie du Marché, Corbeil-Essonnes           |
| Commerce donateur      | `commerce2@demo.panier91.test`    | Supérette Les Halles, Évry-Courcouronnes          |
| Association            | `association@demo.panier91.test`  | Entraide Alimentaire Essonne (véhicule réfrigéré) |
| Association            | `association2@demo.panier91.test` | Les Restos du Cœur de Ris (sans véhicule froid)   |
| Coordination           | `coordination@demo.panier91.test` | Coordination départementale                       |
| Inscription en attente | `en-attente@demo.panier91.test`   | Compte à valider par la coordination              |

Le jeu contient aussi cinq lots couvrant les statuts Disponible, Réservé et Attesté, deux bons de collecte et une attestation de don.

Pour essayer la confirmation de collecte : connectez-vous avec `commerce2@`, qui voit le code de retrait **482 915** sur « Pâtes et conserves ». Puis, avec `association@`, ouvrez Réservations, choisissez ce bon, cliquez sur « J'ai collecté ce lot » et saisissez ce code.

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
- Données minimales sur les personnes (nom, prénom, e-mail professionnel), aucune donnée sur les bénéficiaires finaux.
- Polices et ressources auto-hébergées : aucun transfert vers des tiers au chargement des pages.
- Cible **WCAG 2.2 AA / RGAA 4.1.2** : contrastes vérifiés, focus visible, cibles de 48 px, statuts jamais portés par la seule couleur, respect de `prefers-reduced-motion`.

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
