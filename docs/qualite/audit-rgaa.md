# Audit d'accessibilité RGAA 4.1.2 (simplifié) — 01/01/2027

Ticket : PS91-26. Référentiel : RGAA 4.1.2 (en vigueur ; le RGAA 5 aligné sur WCAG 2.2 est annoncé pour 2027). Cible du design system : WCAG 2.2 AA.

## Périmètre et méthode

- **18 écrans** : connexion, inscription, confidentialité ; commerce (accueil, mes lots, nouveau lot, attestations, profil) ; association (lots disponibles, fiche lot, réservations, bon de collecte, collecte, profil) ; coordination (suivi des lots, fiche lot, inscriptions, attestations).
- **Automatique** : axe-core 4.14 (règles wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice), piloté par Playwright, en mobile 390 px (commerce, association, pages publiques) et en poste 1366 px (coordination). États d'erreur testés : inscription vide, connexion refusée, assistant de déclaration sans catégorie.
- **Manuel outillé** : parcours au clavier (40 tabulations par écran, contour de focus mesuré), redistribution à 320 px (équivalent zoom 400 %), espacement du texte (WCAG 1.4.12 : interligne 1,5, lettres 0,12 em, mots 0,16 em), langue et titre de chaque page.
- **Limite** : pas de test avec un lecteur d'écran réel (NVDA, TalkBack) à cette date ; les noms accessibles sont vérifiés par axe. À faire avant la soutenance.

## Grille

| Thème RGAA               | Critère       | Vérification                                                                                 | Résultat initial                                                   | Après correction                                                       |
| ------------------------ | ------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| 1. Images                | 1.1, 1.2      | Logos décoratifs en `alt=""`, icônes lucide en `aria-hidden`                                 | Conforme                                                           | Conforme                                                               |
| 3. Couleurs              | 3.1           | Statut jamais porté par la seule couleur (badge = icône + texte)                             | Conforme                                                           | Conforme                                                               |
| 3. Couleurs              | 3.2           | Contraste texte ≥ 4,5:1                                                                      | **Non conforme** : pastille « 91 » 4,3:1 (PS91-45)                 | Conforme (6,0:1)                                                       |
| 3. Couleurs              | 3.3           | Contraste composants ≥ 3:1 (bordures de champ, focus #0B57D0)                                | Conforme                                                           | Conforme                                                               |
| 6. Liens                 | 6.1           | Intitulé explicite (« Voir le bon de collecte : Boulangerie… », texte masqué complémentaire) | Conforme                                                           | Conforme                                                               |
| 8. Éléments obligatoires | 8.3, 8.5, 8.6 | `lang="fr"`, titre de page unique « Écran · Le Panier Solidaire 91 »                         | Conforme                                                           | Conforme                                                               |
| 9. Structuration         | 9.1           | Hiérarchie de titres sans saut                                                               | **Non conforme** : h3 sous h1 dans 2 listes (PS91-45)              | Conforme (h2 masqués)                                                  |
| 9. Structuration         | 9.2           | Repères `main`, `nav` nommés (« Filtrer par catégorie », navigation mobile)                  | Conforme                                                           | Conforme                                                               |
| 10. Présentation         | 10.4, 10.11   | Redistribution à 320 px sans défilement horizontal de page                                   | **Non conforme** : 3 écrans coordination (+29 à +496 px) (PS91-44) | Conforme (0 px sur 14 écrans ; seuls les tableaux de données défilent) |
| 10. Présentation         | 10.7          | Focus visible (contour 3 px)                                                                 | **Non conforme** : champs date des filtres coordination (PS91-44)  | Conforme                                                               |
| 10. Présentation         | 10.12         | Espacement du texte modifiable sans perte                                                    | Conforme                                                           | Conforme                                                               |
| 10. Présentation         | —             | `prefers-reduced-motion` respecté (menu coordination, transitions)                           | Conforme                                                           | Conforme                                                               |
| 11. Formulaires          | 11.1, 11.2    | Chaque champ a un `label` visible associé                                                    | Conforme                                                           | Conforme                                                               |
| 11. Formulaires          | 11.10         | Erreurs : `aria-invalid`, `aria-describedby`, icône + texte, annonce `role="alert"`          | Conforme                                                           | Conforme                                                               |
| 11. Formulaires          | 11.13         | `autocomplete` sur les données personnelles (inscription, connexion)                         | Conforme                                                           | Conforme                                                               |
| 12. Navigation           | 12.7          | Lien d'évitement vers le contenu                                                             | **Non conforme** : absent (PS91-45)                                | Conforme (1er élément au clavier)                                      |
| 12. Navigation           | 12.8          | Ordre de tabulation cohérent (pas de `tabindex` positif)                                     | Conforme                                                           | Conforme                                                               |
| 13. Consultation         | 13.1          | Pas de limite de temps (session de 8 h, code de retrait sans délai)                          | Conforme                                                           | Conforme                                                               |
| WCAG 2.2                 | 2.5.8         | Cibles ≥ 24 px (le design system impose 48 px)                                               | Conforme                                                           | Conforme                                                               |

## Synthèse (pour la partie 6.3 du dossier)

20 critères contrôlés sur 18 écrans. 6 non-conformités relevées : 5 par l'audit outillé et 1 par le test manuel au clavier de Yann. Toutes sont corrigées et tracées dans trois fiches Bogue (PS91-44, PS91-45, PS91-46). Résultat final : 0 défaut axe-core sur les 18 écrans, aucun défilement horizontal de page à 320 px, focus visible partout au clavier, lien d'évitement présent. Reste à faire : un passage avec NVDA (poste) et TalkBack (mobile) sur le parcours principal de chaque profil.

Les scripts d'audit (Playwright + axe-core) ont été lancés en local sur le build de production (`next build && next start`) avec les données du seed.

## Ajustement issu du test utilisateur (01/01/2027)

Pendant le test au clavier, Yann a relevé deux retours possibles dans l'assistant « Nouveau lot » : la flèche en haut, qui quittait l'assistant, et un bouton « Précédent » en bas, qui revenait d'une étape. Cela posait deux problèmes. Un utilisateur qui pense « revenir un peu en arrière » avec la flèche perdait toute sa saisie. Et « Précédent », placé après tous les champs, demandait de nombreuses tabulations. Décision : un seul retour. La flèche revient à l'étape précédente en gardant la saisie, et ne ramène à l'accueil qu'à l'étape 1. Son nom accessible l'annonce : « Revenir à l'étape 1 », ou « Quitter et revenir à l'accueil ». Le bouton « Précédent » est supprimé.

## Documents téléchargeables (RGAA 13.3), 02/01/2027

Le reçu fiscal PDF est désormais **balisé** (pdfkit, `tagged: true`, PDF 1.7) : arbre de structure (`H1`, `H2`, `P`, `Table` avec `TH` et `TD`), langue `fr-FR`, titre du document affiché, logo en `Figure` avec texte alternatif, filets du tableau marqués comme artefacts. Vérifié avec `pdfinfo` (Tagged: yes) et par lecture de l'arbre de structure ; le test d'API contrôle la présence de `/StructTreeRoot`, `/Lang` et `/MarkInfo`. Limite : les polices standard PDF ne sont pas embarquées, le document n'est donc pas certifiable PDF/UA.
