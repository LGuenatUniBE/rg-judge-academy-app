# RG Judge Academy

Application d'étude (PWA) pour apprendre le **Code de pointage FIG de gymnastique rythmique 2025-2028**, version valable dès le 1er avril 2025. Elle fonctionne hors ligne sur iPhone, sans compte ni abonnement. La progression reste sur l'appareil.

> Outil personnel non officiel. Seul le texte officiel de la FIG fait foi. Ni le PDF officiel ni son texte ne sont inclus : chaque utilisatrice importe sa propre copie dans l'app (Paramètres), qui en lit alors le texte et les figures, hors ligne.

## Lancer en local

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # tests automatiques (moteur, contenu, sauvegarde, SRS)
npm run build        # régénère le contenu, vérifie les types, construit dist/
npm run preview      # sert dist/ comme en production
```

## Déployer gratuitement

Le dossier `dist/` est un site statique (chemins relatifs, routage par `#`). N'importe quel hébergeur statique gratuit convient.

**GitHub Pages (recommandé)** : pousser le dépôt sur GitHub, puis dans *Settings → Pages → Source* choisir **GitHub Actions**. Le workflow `.github/workflows/deploy.yml` lance les tests, construit et publie à chaque push sur `main`. L'adresse sera `https://<compte>.github.io/<dépôt>/`.

**Netlify / Cloudflare Pages** : commande de build `npm run build:app`, dossier publié `dist`.

L'app doit être servie en **HTTPS** (c'est le cas de ces trois hébergeurs) pour que le mode hors ligne fonctionne.

## Installer sur iPhone

1. Ouvrir l'adresse de l'app dans **Safari** (pas Chrome : sur iOS seul Safari installe les PWA de façon fiable).
2. Toucher le bouton **Partager** (carré avec une flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Lancer l'app depuis son icône : elle s'ouvre en plein écran.
4. Une première fois, aller dans **Paramètres → Importer le PDF** et choisir le fichier du Code (depuis Fichiers / iCloud Drive). Le texte officiel et les figures s'affichent ensuite hors ligne (la première lecture du texte prend quelques secondes).
5. Après un premier lancement en ligne, tout fonctionne en mode avion.

## Sauvegarde et changement de téléphone

La progression est enregistrée automatiquement dans le stockage local (IndexedDB) de l'app. iOS peut effacer les données d'un site inutilisé pendant plusieurs semaines : utiliser **Paramètres → Exporter ma progression** régulièrement (le fichier va dans Fichiers ou iCloud Drive). Sur un nouvel appareil : installer l'app, puis **Importer une sauvegarde**.

## Mettre à jour

- **L'app** : redéployer `dist/`. Le service worker télécharge la nouvelle version en arrière-plan ; elle s'applique au lancement suivant. La progression n'est pas touchée.
- **Le contenu du Code** (règles, questions, corrections) : modifier `content-src/`, lancer `npm run content`, puis remplacer seulement `public/content/bundle.json` sur l'hébergeur. Pas besoin de reconstruire l'app : le contenu est chargé à l'exécution (réseau d'abord, cache hors ligne ensuite).
- **Une nouvelle édition du Code** : voir `CLAUDE.md`, section « Mettre à jour le Code ».
