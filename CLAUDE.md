# CLAUDE.md — RG Judge Academy

PWA d'apprentissage du Code de pointage FIG de GR 2025-2028 (édition « valid from 1st April 2025 », 235 pages, errata 2025-02-06). Interface en français, allemand et anglais (sélecteur FR/DE/EN), termes officiels anglais entre parenthèses.

## Règles non négociables
1. **Exactitude réglementaire avant tout.** Ne jamais inventer une valeur, un symbole, un critère ou une pénalité. Toute valeur vient soit du texte extrait (`content-src/generated/`), soit d'une règle rédigée qui cite ses paragraphes.
2. **Ambiguïté = `reviewNote`**, jamais une interprétation silencieuse. Les points ouverts apparaissent dans la matrice de couverture (`/couverture`).
3. Toujours distinguer `official` / `pedagogical` / `fictional` (`Origin`). Les illustrations SVG générées portent le badge « non officielle ». Les figures officielles sont découpées du PDF de l'utilisatrice, jamais redessinées.
4. Ni le PDF officiel ni son texte ne sont distribués (droits FIG, dépôt public). `content-src/generated/paragraphs.json` (texte intégral) reste local et est ignoré par git ; seul `paragraph-index.json` (id, page, titre, ancre de 28 caractères) est versionné. Le texte est reconstruit sur l'appareil depuis le PDF importé (`src/pdf/codeText.ts`, mis en cache dans IndexedDB). Ne jamais réintroduire de texte officiel long dans le bundle, les règles ou les questions : paraphraser en français et citer le paragraphe.
5. Aucun secret côté client, aucune télémétrie, aucun compte.

## Architecture (couches séparées)
| Couche | Dossier | Rôle |
|---|---|---|
| Données officielles | `scripts/extract/*.py` → `content-src/generated/` | Extraction PyMuPDF : 1 296 paragraphes (`I.A.2.3` = partie.chapitre.numéro, `G` = ensembles), 139 DB avec coordonnées des cases |
| Règles | `content-src/rules.ts` | Règles structurées FR, chacune liée à des `paragraphIds` |
| Pédagogie | `content-src/lessons.ts`, `questions.ts`, `extras.ts`, `db-variants.ts`, `modules.ts` | Leçons, questions, glossaire, scénarios fictifs |
| Build contenu | `scripts/build-content.ts` (`npm run content`) | Contrôle d'intégrité + génération des flashcards → `public/content/bundle.json` |
| Moteur | `src/engine/` | Calculs déterministes en centièmes (jury, temps, écarts, DB, ligne, pertes) |
| Apprentissage | `src/learning/` | FSRS (`ts-fsrs`), générateurs de questions à graine, maîtrise, plan du jour, couverture |
| Stockage | `src/storage/` | IndexedDB (`idb`), export/import JSON |
| PDF | `src/pdf/pdf.ts`, `src/pdf/codeText.ts` | pdf.js (build legacy, chargé à la demande) : rendu des pages, découpe des cases, reconstruction du texte des paragraphes |
| Visuel | `src/visual/` | Squelette 2D paramétrique (angles depuis la verticale) |
| UI | `src/pages/`, `src/ui/` | React 19 + react-router (HashRouter), 5 onglets |
| Traductions | `src/i18n/ui.{de,en}.json`, `content-src/i18n/{de,en}.json` | Interface : `t('texte FR')`, la chaîne FR est la clé. Contenu : clé = sha1(fr) sur 10 caractères, `npm run content` produit `bundle.{de,en}.json`. Toute nouvelle chaîne FR doit être traduite : `npm run i18n:check` |

## Commandes
- `npm run dev`, `npm test`, `npm run build` (contenu + tsc + vite), `npm run build:app` (sans régénérer le contenu), `npm run icons`.
- Extraction : `python3 scripts/extract/paragraphs.py <pdf> out.json` et `python3 scripts/extract/db_tables.py <pdf> out.json 2025-04`.

## Mettre à jour le Code (nouvelle édition ou errata)
1. Relancer les deux extractions sur le nouveau PDF, comparer avec `content-src/generated/` (diff des paragraphes et des 139 DB).
2. Adapter les plages de pages dans `db_tables.py` et la méta dans `build-content.ts`.
3. `npm run content` (régénère `paragraph-index.json` si `paragraphs.json` est présent) : le contrôle d'intégrité échoue si une règle ou une question cite un paragraphe disparu.
4. `RG_PAGES=pages.json npm test` vérifie que les 1 296 ancres sont retrouvées dans le vrai PDF ; `npm test` vérifie aussi valeurs des DB = colonne du tableau = suffixe du code.
5. Publier `public/content/bundle.json` (pas besoin de reconstruire l'app).

## Points ouverts (vérification humaine)
Voir `PROJECT_STATUS.md`. Ne pas les trancher sans validation de Léa ou d'une juge.
