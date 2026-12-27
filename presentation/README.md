# SecureDocs — Présentation Slidev

Présentation de soutenance du Projet 1 (Sécurité des applications, ENSET Mohammedia), en français, construite avec Slidev. Style blanc/bleu, police Geist embarquée, format 16:9, 7 diapositives avec notes de présentation : couverture, IDOR/BOLA, escalade de privilèges, mass assignment, injection SQL, XSS stockée et clôture.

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

- `slides.md` : diapositives, textes et notes. Chaque vulnérabilité présente trois parties : description, exploitation et mitigation.
- `style.css` : palette, typographie et mises en page.
- `layouts/default.vue` : cadre commun, pied de page et pagination.
- `public/evidence/` : captures d'écran d'audit (captures 3 à 8 utilisées dans les diapositives).
- `public/logos/` : logo ENSET Mohammedia.
- `public/fonts/` : police Geist locale (SIL Open Font License 1.1).
