# Site Vacances Pétanque Loisirs

- `public/` : le site (pages, images, styles, données des séjours dans `public/data/`)
- `public/admin/` : l'espace admin (www.vacancespetanqueloisirs.com/admin)
- `src/index.js` : petit programme Cloudflare (connexion admin + redirection vers www)
- `wrangler.jsonc` : configuration Cloudflare

Les séjours et tarifs se modifient depuis l'espace admin. Chaque enregistrement met le site à jour automatiquement en une à deux minutes.
