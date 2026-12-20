# Conventions de travail

## Tickets et branches

- Chaque développement part d'un ticket Jira du projet **PS91** (tableau Scrum, sprints de 4 jours en phase 1).
- Branche courte depuis `main` (GitHub Flow), nommée `type/PS91-xx-sujet-court` :
  `feat/PS91-16-declarer-lot`, `fix/PS91-40-poids-negatif`, `docs/PS91-30-readme`.
- Fusion dans `main` par pull request, CI verte obligatoire.

## Messages de commit

[Conventional Commits](https://www.conventionalcommits.org/fr/), portée = clé du ticket, vérifiés par commitlint (hook Husky `commit-msg`) :

```
feat(PS91-16): déclarer un lot avec poids et créneau de collecte
fix(PS91-41): refuser une date limite déjà passée
test(PS91-18): couvrir la réservation concurrente d'un lot
```

Types : `feat`, `fix`, `test`, `docs`, `refactor`, `perf`, `style`, `chore`, `ci`, `build`.

## Avant chaque commit

Le hook `pre-commit` formate les fichiers modifiés (Prettier via lint-staged). En local :

```bash
npm run lint && npm run typecheck && npm test
```

## Bogues

Chaque bogue est un ticket Jira de type Bug suivant le modèle de PS91-28 (contexte, étapes, attendu, obtenu, cause, correctif, test de non-régression). Le commit de correction cite la clé : `fix(PS91-xx): ...`.

## Usage de l'IA

Les tickets où un assistant IA a servi portent le libellé `ia` ; l'outil, l'usage et les prompts principaux sont consignés pour l'annexe du dossier.
