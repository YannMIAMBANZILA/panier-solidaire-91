# 08 · Design system « La main tendue » (style D, v2)

Retenu par Yann le 17/12/2026 : style D, rayon 24 px. Le 18/12 : logo 5 « poignée de main » retenu comme logo principal.
Fichiers dans ce dossier : `tokens.json`, `design-system.png`, `maquettes/*.png` (25 écrans), `logos/*.svg`, `prototype-cliquable.html` (prototype hors ligne, à ouvrir dans un navigateur).

## Fondations

| Jeton         | Valeur  | Contraste sur blanc | Usage                                      |
| ------------- | ------- | ------------------- | ------------------------------------------ |
| primary       | #0F5F5C | 7,5:1               | Boutons, liens, en-têtes                   |
| primary-hover | #0A4745 | 10,5:1              | Survol, appui                              |
| teal          | #0F7B74 | 5,1:1               | Main gauche du logo, accents               |
| coral         | #D64A2B | 4,3:1               | Aplat seulement (logo, filets, urgence)    |
| coral-text    | #B4370F | 6,0:1               | Texte d'urgence                            |
| yellow        | #E9A23B | —                   | Aplat seulement (logo sur fond vert)       |
| bg            | #F2F7F6 | —                   | Fond d'application                         |
| text          | #14302F | 14,1:1              | Texte courant                              |
| muted         | #4A5E5D | 6,9:1               | Texte secondaire                           |
| border        | #748A89 | 3,7:1               | Bordures de champs (≥ 3:1, critère 1.4.11) |
| focus         | #0B57D0 | 5,9:1               | Anneau de focus clavier 3 px               |
| error         | #B3261E | 6,5:1               | Erreurs de saisie                          |

- **Formes** : rayon 24 px pour les cartes, tuiles et champs. Un élément de 48 px ou moins devient une pilule ou un cercle. Rayons concentriques : rayon intérieur = rayon extérieur − marge (sélecteur de poids : contour en pilule, boutons − / + circulaires).
- **Urgence** : signalée par une icône ⚠ et un texte (« avant 18 h »), sans encoche colorée.
- **Typographie** : titres Nunito ExtraBold 28 et 22 ; texte Atkinson Hyperlegible Next 16/24 ; légende 14/20. Polices auto-hébergées (fontsource), pas d'appel à Google Fonts.
- **Espacements** : 4, 8, 12, 16, 24, 32 px. Cibles tactiles de 48 px minimum.

## Statuts d'un lot

Toujours icône + libellé, jamais la couleur seule (RGAA 3.1).

| Statut     | Texte   | Fond    |
| ---------- | ------- | ------- |
| Disponible | #1D4F91 | #E6EEF9 |
| Réservé    | #8A4B00 | #FDF0DC |
| Collecté   | #1E6B45 | #E3F2E9 |
| Annulé     | #4A5058 | #ECEEF0 |
| Expiré     | #A3241B | #FBE7E5 |
| Attesté    | #5B3A99 | #EFE9FA |

## Composants (shadcn/ui + Tailwind)

Bouton (principal, secondaire, destructif, désactivé, focus visible), champ (aide, erreur avec message texte et icône), filtre (chip), étiquette de conservation (Sec, Frais, Surgelé), bannière hors connexion, carte de lot, stepper de poids, barre d'étapes, navigation basse (mobile) et latérale (coordination). Bouton retour : flèche incurvée dans un cercle de 48 px, nommé « Retour ». Tableaux : coins arrondis en haut et en bas. Barre latérale de coordination : contenu principal arrondi à gauche contre la barre ; au repos, icônes seules (infobulle, pastille sur Inscriptions) ; elle s'élargit au survol en poussant le contenu, qui se rétracte, de la souris et au focus clavier (`:focus-within`). En bas, « Se déconnecter ». Barre de navigation mobile : même style que la sidebar (fond vert, séparée du contenu par un rayon de 28 px comme la sidebar, icône + libellé, élément actif en pilule claire, `aria-current`).

Dans Tailwind : `borderRadius.DEFAULT = '24px'`, couleurs reprises de `tokens.json`. Le fichier `tokens.json` suit le format Tokens Studio et s'importe dans Figma.

## Logos

- **Logo principal (ex-logo 5)** : l'anse du panier est un arceau rond formé de deux bras, vert d'eau et corail, qui se serrent la main au sommet. Mains agrandies (×1,5) le 18/12. Versions couleur, noir, blanc sur vert, icône d'application (`logos/logo5-*.svg`).
- **Logo 4** (mains qui portent le panier) : conservé dans `logos/logo4-*.svg`, non retenu.
- Méthode : génération d'image (Canva IA), vectorisation locale (vtracer), arceau et panier redessinés en SVG, couleurs ramenées aux jetons.

## Écrans (v3, 19/12/2026)

25 écrans : E-AUTH-01 à 03 (connexion, mot de passe oublié, demande d'inscription), E-COM-01 à 08 (dont Mes lots et Profil), E-ASSO-01 à 08 (dont Mes réservations, Profil, détail d'un lot sec, Notifications), E-COORD-01 à 05 (dont 02b menu replié, Partenaires, fiche d'un lot).
Nouveaux composants : interrupteur (role="switch", 52 × 32 px dans une ligne de 48 px), cloche de notifications avec pastille, ligne de liste.
Prototype cliquable : `prototype-cliquable.html`.

19/12 (v4) : pastille « 91 » ronde (petit rond) ; logo recentré sur l'écran de connexion.
