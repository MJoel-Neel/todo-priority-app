# Todo Priority App

Liste de tâches personnelle en français : priorités, catégories, échéances et minuteur.
Sans compte ni serveur : les données restent dans votre navigateur.

![Aperçu de l'application](docs/images/apercu.png)

## Fonctionnalités

- Ajout, modification, suppression avec annulation
- Priorités (Urgente, Moyenne, Basse) et catégories personnalisables
- Saisie rapide : `Lait #courses !urgent`
- Échéances, retards et tâches récurrentes (jour, semaine, mois)
- Sous-tâches
- Minuteur avec démarrage, pause, remise à zéro, signal sonore et notification
- Tâches terminées conservées et restaurables
- Recherche, filtres, tri et réorganisation à la souris, au doigt ou au clavier
- Export et import JSON
- Thème sombre, clair ou système
- Application installable, utilisable hors ligne

## Technologies

React 19, TypeScript, Vite 7, Tailwind CSS 4, DaisyUI 5, dnd-kit, lucide-react,
vite-plugin-pwa, Vitest et Testing Library.

## Prérequis

- Node.js 22.12 ou plus récent (version conseillée dans `.nvmrc`)
- npm
- Navigateur récent

## Installation et lancement

```bash
npm ci
npm run dev        # http://localhost:5173
```

## Configuration

Aucune n'est nécessaire en local. Les variables facultatives sont décrites dans
[`.env.example`](.env.example) et [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Vérification des types et compilation dans `dist/` |
| `npm run preview` | Sert la version compilée (http://localhost:4173) |
| `npm test` | Tests automatisés |
| `npm run lint` | Analyse statique |
| `npm run check` | Lint, tests et compilation |

## Déploiement

Publiez le contenu de `dist/` sur un hébergement statique en HTTPS.

Pour GitHub Pages, le flux `.github/workflows/deploy.yml` est prêt : activez
*Settings → Pages → Source : GitHub Actions*, puis poussez sur `main`.

## Icônes provisoires

Les favicons et icônes de `public/` sont **temporaires**. Remplacez-les par votre identité
visuelle en gardant les mêmes noms et tailles (voir [docs/CONFIGURATION.md](docs/CONFIGURATION.md)).

## Documentation

- [Guide d'utilisation](docs/GUIDE_UTILISATION.md)
- [Description du projet](docs/DESCRIPTION_PROJET.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Configuration](docs/CONFIGURATION.md)

## Licence

MIT, voir [LICENSE](LICENSE).
