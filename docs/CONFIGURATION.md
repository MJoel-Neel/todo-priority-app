# Configuration

## Prérequis

Node.js 22.12 ou plus récent, npm. Aucun service externe n'est requis.

## Variables d'environnement

Toutes facultatives, lues à la compilation. En local : `.env.local`.

| Variable | Effet | Exemple |
| --- | --- | --- |
| `VITE_SITE_URL` | Lien canonique, image de partage, `sitemap.xml` | `https://exemple.fr/` |
| `VITE_BASE_PATH` | Sous-dossier d'hébergement | `/todo-priority-app/` |
| `VITE_ERROR_REPORT_URL` | Reçoit les erreurs en POST ; son origine est ajoutée à la CSP | `https://logs.exemple.fr/collecte` |

Ces valeurs sont visibles dans le code publié : **aucun secret**. Sans
`VITE_ERROR_REPORT_URL`, les erreurs restent dans le navigateur. Les rapports contiennent le
message, la pile d'appels, la version et l'heure, pas le contenu des tâches.

## Local

`npm run dev`. La politique de sécurité (CSP) et le service worker ne sont actifs que dans la
version compilée : testez-les avec `npm run build && npm run preview`.

## Production

- Servez `dist/` en HTTPS (requis pour le mode hors ligne et les notifications).
- **GitHub Pages** : le flux `deploy.yml` renseigne l'URL et le sous-dossier. La variable
  `VITE_ERROR_REPORT_URL` se règle dans *Settings → Secrets and variables → Actions → Variables*.
- **Netlify / Cloudflare Pages** : commande `npm run build`, dossier `dist`. Le fichier
  `_headers` y ajoute les en-têtes de sécurité.
- Autre serveur : reprenez les en-têtes de `public/_headers` et servez `404.html` pour les
  adresses inconnues.

## Référencement

`robots.txt` n'est lu qu'à la racine d'un domaine : sur un site GitHub Pages en sous-dossier,
il est ignoré. Déclarez alors `sitemap.xml` dans la Search Console.

## Icônes à remplacer

Fichiers **provisoires** de `public/` :

| Fichier | Taille |
| --- | --- |
| `favicon.svg` | vectoriel |
| `favicon.ico` | 16, 32 et 48 px |
| `favicon-16x16.png`, `favicon-32x32.png` | 16, 32 px |
| `apple-touch-icon.png` | 180 px |
| `icon-192.png`, `icon-512.png` | 192, 512 px |
| `icon-maskable-512.png` | 512 px, motif dans les 80 % centraux |
| `og-image.png` | 1200 × 630 px |

Couleurs et nom de l'application : `public/site.webmanifest` et `index.html`.

## Migrations

La conversion des données de la version 1 est automatique (voir [ARCHITECTURE.md](ARCHITECTURE.md)).

## Précautions de sécurité

- Les tâches ne sont pas chiffrées : n'y notez pas de mots de passe, surtout sur un poste partagé.
- Sur un même domaine, les autres sites peuvent lire `localStorage` (cas des sites GitHub Pages
  d'un même compte). Préférez un domaine dédié pour des données sensibles.
- `package.json` force `glob` 15 pour `workbox-build` (outil de compilation) afin d'écarter des
  alertes de sécurité. Retirez cette ligne `overrides` quand `workbox-build` sera à jour.

## Branche `develop`

Elle n'est pas mise à jour par cette livraison. Pour la réaligner après intégration dans `main` :

```bash
git checkout develop
git merge --ff-only main
git push origin develop
```
