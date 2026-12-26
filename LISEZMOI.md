# Taj'in Darna : le site

- **Voir le site** : `node outils/serveur.mjs` dans ce dossier, puis http://localhost:4177
- **Changer un texte** : `outils/textes.mjs` (français, anglais, espagnol)
- **Changer un plat ou un prix** : `outils/carte.mjs`
- **Refaire les pages après un changement** : `node outils/construire.mjs`
- Ne pas modifier les fichiers `index.html` à la main : ils sont refabriqués.

Les pages sont marquées `noindex` (version d'essai).
Version d'essai en ligne : `SITE=https://adresse/ node outils/construire.mjs`
Version définitive, visible par Google : `SITE=https://www.tajin-darna.com/ PUBLIC=1 node outils/construire.mjs` (ajoute aussi `sitemap.xml`).
Les fichiers 3D (Blender) et les photos d'origine sont dans `sources/`, gardé hors du dépôt.

Chaque envoi sur `main` publie le site (`.github/workflows/pages.yml`).

## La maquette de la place
Bâtiments, rues et chemins : `assets/place.json`, fabriqué par `sources/plan/plan.py` à partir d'OpenStreetMap (licence ODbL, la mention « © OpenStreetMap » doit rester visible). Les étals et la foule sont évoqués, pas relevés.
