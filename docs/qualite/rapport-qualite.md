# Rapport qualité : performance, tests, sécurité — 01/01/2027

Ticket : PS91-27. Mesures faites en local sur le build de production (`next build && next start`) et l'API avec les données du seed.

## 1. Performance (Lighthouse 13.9, profil mobile, réseau et CPU bridés par simulation)

| Écran                                       | Performance | Accessibilité        | Bonnes pratiques | SEO | LCP   | TBT    | CLS   |
| ------------------------------------------- | ----------- | -------------------- | ---------------- | --- | ----- | ------ | ----- |
| E-COM-01 Accueil commerce (`/commerce`)     | 99          | 100                  | 100              | 100 | 0,6 s | 150 ms | 0,012 |
| E-ASSO-01 Lots disponibles (`/association`) | 100         | 98 → 100 avec PR #13 | 100              | 100 | 0,7 s | 70 ms  | 0,023 |
| E-AUTH-01 Connexion (`/connexion`)          | 99          | 96 → 100 avec PR #13 | 100              | 100 | 1,1 s | 130 ms | 0,001 |

Objectif ≥ 90 atteint. Les points d'accessibilité manquants (titres, contraste de la pastille 91) sont corrigés dans la PR de l'audit RGAA (PS91-44, PS91-45). Rapports HTML complets joints au dossier.

Leviers en place : pages rendues côté serveur (peu de JavaScript client), polices auto-hébergées en `woff2` (aucun appel externe), logo SVG, aucune bibliothèque de composants lourde.

### Écoconception (EcoIndex)

Mesure automatisée dans la CI à chaque version (`scripts/ecoindex.mjs`, méthode EcoIndex de GreenIT) : **moyenne 86/100, note A** sur 8 écrans, de 74 (B) pour le suivi des lots de la coordination, le plus chargé en DOM, à 89 (A). Environ 1,3 gCO2e et 1,9 cl d'eau par vue. Détail : [ecoindex.md](ecoindex.md).

## 2. Tests et couverture (Vitest 5 + Supertest, couverture V8)

- **219 tests**, 12 fichiers, contre une base PostgreSQL réelle (migrations + seed), y compris un test de concurrence sur la réservation.
- Seuil de la CI : 70 % (lignes, instructions, fonctions), 60 % (branches) ; la CI échoue en dessous (`npm run test:coverage -w apps/api`).

```
Statements   : 97.08% ( 566/583 )
Branches     : 85.18% ( 276/324 )
Functions    : 100% ( 127/127 )
Lines        : 98.87% ( 527/533 )
```

| Service visé par le ticket                                           | Lignes | Branches  |
| -------------------------------------------------------------------- | ------ | --------- |
| Réservation et collecte (`routes/association.ts`)                    | 98,9 % | 86,6 %    |
| Attestations (`services/certificate-*.ts`, `lib/certificate-pdf.ts`) | 100 %  | 70 à 86 % |

Non couverts volontairement : le code généré par Prisma et `server.ts` (démarrage du serveur).

## 3. Sécurité (OWASP Top 10 2021)

| Risque               | Mesure en place                                                                                                                                                                                                  | Vérification                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A01 Contrôle d'accès | Rôle vérifié sur chaque route (`requireRole`), propriété des ressources contrôlée (un commerce ne voit que ses lots, une association que ses réservations), code de retrait visible du seul commerce             | Test de matrice d'autorisation : chaque route × chaque rôle (`authorization.test.ts`) |
| A02 Cryptographie    | Mots de passe bcrypt (coût 12), JWT HS256 signé avec un secret ≥ 32 caractères, refus de démarrer en production avec le secret de démo                                                                           | `env.ts` (Zod), tests d'authentification                                              |
| A03 Injection        | Prisma (requêtes paramétrées), toutes les entrées validées par un schéma Zod (corps, paramètres, requêtes)                                                                                                       | Tests 400 VALIDATION_ERROR sur chaque formulaire et filtre                            |
| A04 Conception       | Réservation atomique (un seul gagnant sur un lot), lots expirés recalculés à la lecture                                                                                                                          | Test de concurrence                                                                   |
| A05 Configuration    | Helmet sur l'API ; côté site : CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS ; en-tête `X-Powered-By` retiré ; CORS limité à l'origine du site                          | `curl -I` sur le site et l'API                                                        |
| A06 Composants       | `npm audit` : 0 vulnérabilité (dépendances de production et de développement) ; la CI bloque à partir du niveau « high »                                                                                         | CI GitHub Actions                                                                     |
| A07 Authentification | Cookie de session `httpOnly`, `SameSite=Lax`, `Secure` en production, durée 8 h ; limitation des essais (5 connexions par minute et par IP) ; temps de réponse constant si le compte n'existe pas (hash factice) | Tests de connexion et de limitation                                                   |
| Secrets              | Aucun secret dans le dépôt : seuls les `.env.example` sont versionnés                                                                                                                                            | `git ls-files`                                                                        |

Limite connue : la CSP autorise `'unsafe-inline'` pour les scripts, nécessaire aux scripts d'hydratation de Next.js sans nonce. Piste d'amélioration : CSP à nonce générée dans `proxy.ts`.
