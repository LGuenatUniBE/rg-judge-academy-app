# PROJECT_STATUS — RG Judge Academy

Mis à jour : 26 novembre 2026. Source de vérité : *FIG RG Code of Points 2025-2028, valid from 1st April 2025* (235 pages, errata 2025-02-06).

## Où en est le projet

| Phase | Statut |
|---|---|
| 1. Analyse du PDF, comparaison avec l'ancienne édition, extraction | ✓ terminé |
| 2. Architecture, stockage, moteur de calcul, SRS | ✓ terminé |
| 3. Interface complète (5 onglets + simulateur, bibliothèque, paramètres, couverture) | ✓ terminé |
| 4. Contenu Fondamentaux + Sauts | ✓ première version (à relire) |
| 5. Contenu Équilibres, Rotations, engins, R, DA, Artistique, Exécution, Juniors, Ensembles | ○ à faire : texte officiel déjà consultable dans la bibliothèque |
| 6. Tests automatiques + contrôle iPhone | ✓ 26 tests, parcours Playwright iPhone 13 (clair, sombre, hors ligne, import PDF, export) |
| 7. Déploiement | ○ en attente d'un dépôt GitHub |

## Contenu disponible
- 1 296 paragraphes officiels indexés (tout le Code, individuel et ensembles). Leur texte n'est pas publié : il est lu dans le PDF importé (100 % des paragraphes retrouvés au test), puis consultable et recherchable hors ligne.
- 139 DB (sauts, équilibres, rotations) avec valeur, ligne et coordonnées de la case : la figure officielle s'affiche depuis le PDF importé.
- 65 règles structurées en français, 11 leçons, 38 questions rédigées + 7 générateurs de questions (valeurs DB, figures, écarts de forme, jury, temps, note finale, comparaison), 230 flashcards, 25 termes de lexique, 4 scénarios de simulation.
- Couverture réelle (calculée par l'app, page `/couverture`) : Généralités individuelles et Sauts bien couverts ; Équilibres, Rotations, R, DA, Artistique, Exécution, Juniors et toute la partie Ensembles ne sont encore qu'au statut « Extraite ».

## Différences avec l'ancienne édition (vérifiées)
Les 139 codes de DB, valeurs et pages de tableaux sont identiques. Changements : nouveau paragraphe R individuel #4.4.4 (les anciens 4.4.4.x deviennent 4.4.5.x), rotation au sol « seated or kneeling », retrait de « for DA » pour le boomerang, R en ensemble #5.4.2.2 (critères selon le type d'engin), renvoi de légende #2.6.2 corrigé. Pages : +1 (p. 4-52), +2 (p. 53-86), +1 (p. 88-234).

## Points à faire vérifier par une personne (non tranchés)
1. **Moyenne à 3 juges** : le Code ne précise pas l'arrondi (règle F-JURY-07).
2. **Exercice trop court avec fraction de seconde** (ex. 1'14"50) : non illustré par le Code ; le moteur compte en secondes entières et signale le cas (F-TIME-03).
3. **« Maximum 8 » DB** : aucune pénalité explicite associée (D-SCORE-01).
4. **Perte d'engin sans déplacement = 0.50** : lu dans la colonne « 0.50 ou plus » du tableau E.
5. **Descriptions françaises des cases de sauts** en confiance moyenne ou faible : 1.1301, 1.1302, 1.1805, 1.2104, 1.2105, 1.2605, 1.3003, 1.3102, 1.3103, 1.3105, 1.3505, 1.3506.
6. **Scénarios fictifs** : les codes d'équilibres et de rotations utilisés supposent que la case de plus faible valeur correspond à la forme de base.

## Prochaines étapes
1. Héberger (GitHub Pages, workflow prêt) et installer sur iPhone.
2. Relecture des points ci-dessus par Léa ou une juge, puis passage au statut « Vérifiée ».
3. Phase 5 : équilibres et rotations (même méthode que les sauts), puis engins, R, DA, Artistique, Exécution, Ensembles.
4. Préparer l'anglais et l'allemand (les textes UI sont en français dans les composants ; prévoir l'extraction vers des fichiers de traduction).

## Réorganisation pour entraîneuses (2026-11-27)
Sections : Fondamentaux (3 modules), DB (généralités, sauts, équilibres, rotations, R), DA (bases + un module par engin, corde juniors), Artistique, Exécution. Ensembles et annexe juniors retirés de « Apprendre » (les exigences juniors sont dans Fondamentaux).
Nouveaux points à vérifier (reviewNote) :
- Catégories nationales P1 à P6 : absentes du Code FIG, en attente du règlement national.
- Exécution : 4 cases de la colonne « Large 0.50 or more » sans montant écrit (appui des mains, enroulement du ruban avec interruption, nœud moyen ou gros, trajectoire avec 5 pas ou plus, perte sans déplacement) lues comme 0.50.
- Tableaux de DA : bases et valeurs transcrites (68 bases) ; les critères possibles par base (v / N/A) restent consultables uniquement sur la figure officielle.
