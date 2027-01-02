# Mesure EcoIndex

Mesure du 2 janvier 2027, générée par `scripts/ecoindex.mjs` (méthode [EcoIndex](https://www.ecoindex.fr/comment-ca-marche/), paquet `ecoindex`), écran 1920 × 1080, cache vide, jeu de démonstration.

**Moyenne : 86 / 100, note A** · 1,28 gCO2e et 1,92 cl d'eau par vue en moyenne.

| Écran                       | Adresse                      | Éléments DOM | Requêtes | Poids (Ko) | EcoIndex | Note | gCO2e | Eau (cl) |
| --------------------------- | ---------------------------- | -----------: | -------: | ---------: | -------: | :--: | ----: | -------: |
| Connexion                   | `/connexion`                 |           68 |       25 |        258 |       88 |  A   |  1,23 |     1,85 |
| Demande d'inscription       | `/inscription`               |          127 |       20 |        242 |       87 |  A   |  1,26 |     1,89 |
| Accueil commerce            | `/commerce`                  |           71 |       26 |        253 |       88 |  A   |  1,24 |     1,86 |
| Attestations (commerce)     | `/commerce/attestations`     |           65 |       24 |        247 |       89 |  A   |  1,22 |     1,83 |
| Lots disponibles            | `/association`               |           89 |       31 |        260 |       86 |  A   |  1,27 |     1,91 |
| Réservations                | `/association/reservations`  |           64 |       25 |        249 |       89 |  A   |  1,22 |     1,84 |
| Suivi des lots              | `/coordination/lots`         |          358 |       39 |        278 |       75 |  B   |  1,50 |     2,25 |
| Attestations (coordination) | `/coordination/attestations` |          105 |       26 |        251 |       87 |  A   |  1,27 |     1,90 |

Lecture : un EcoIndex élevé (A, B) signifie une page légère, peu complexe et peu bavarde. Barème : A au-dessus de 80, B au-dessus de 70, C au-dessus de 55, puis D à G.
