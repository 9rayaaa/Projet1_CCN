# SecureDocs — Présentation Slidev

Présentation de soutenance du Projet 1 (Sécurité des applications, ENSET Mohammedia), en français, construite avec Slidev. Style blanc/bleu, police Geist embarquée, format 16:9, 15 diapositives avec notes de présentation.

## Lancer

```bash
npm install
npm run dev
```

Ouvrir l'URL affichée (par défaut `http://localhost:3030`). `F` pour le plein écran, flèches pour naviguer.

## Exporter en PDF

```bash
npm run export
```

Le PDF est écrit dans `exports/SecureDocs-Presentation.pdf`. Nécessite Chromium pour Playwright (`npx playwright-chromium install chromium`) ou la variable `CHROMIUM_PATH`.

## Contenu

- `slides.md` : diapositives, textes et notes.
- `style.css` : palette, typographie et mises en page.
- `layouts/default.vue` : cadre commun, pied de page et pagination.
- `public/evidence/` : captures d'écran d'audit (captures 1 à 8).
- `public/logos/` : logo ENSET Mohammedia.
- `public/fonts/` : police Geist locale (SIL Open Font License 1.1).
