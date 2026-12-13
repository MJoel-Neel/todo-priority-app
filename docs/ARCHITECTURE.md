# Architecture

## Dossiers

```
src/
  domain/      règles métier pures (aucune dépendance à React ou au navigateur)
  storage/     lecture, validation, migration, écriture, export et import
  hooks/       liaison entre React et le reste (actions, minuteur, préférences, messages)
  components/  interface
  lib/         API du navigateur : son, notifications, téléchargement, journal d'erreurs
  App.tsx      assemblage de l'écran
  main.tsx     démarrage et service worker
config/        extension Vite : CSP, balises d'URL, 404, robots.txt, sitemap
public/        icônes, manifeste, en-têtes, script de thème
tests/         tests unitaires et d'intégration
.github/       intégration continue et déploiement
```

## Échanges de données

Il n'y a ni frontend/backend ni base de données. Le flux est :

```
geste → composant → useTodoActions → store.update(action pure) → localStorage
                                              ↓
                    useAppData (useSyncExternalStore) → nouvel affichage
```

`store.update` relit toujours la dernière version enregistrée avant d'appliquer l'action. Un
onglet ne peut donc pas écraser le travail d'un autre, et l'événement `storage` rafraîchit les
autres onglets. `localStorage` n'offre pas de transaction : deux écritures strictement
simultanées restent théoriquement possibles.

Si une écriture échoue (stockage plein), les actions sont gardées en attente puis rejouées sur
la dernière version enregistrée. Elles sont perdues si la page est fermée avant.

## Données

Clé `todo-priority-app:data` :

```json
{ "version": 2, "categories": ["Travail"], "todos": [ { "id": 1, "text": "…" } ] }
```

Champs d'une tâche : `id`, `text`, `priority`, `category`, `createdAt`, `completedAt`,
`dueDate` (AAAA-MM-JJ), `recurrence`, `monthDay`, `nextId`, `timer` (`duration`, `remaining`,
`endsAt`), `subtasks`. Définitions : `src/domain/types.ts`.

Autres clés : `…:theme`, `…:sound`, `…:errors` (20 erreurs au plus) et `…:backup:<date>`
(copies de données illisibles).

## Migration depuis la version 1

Au premier lancement, si la clé `todo-priority-app:data` n'existe pas, l'ancienne clé `todos`
est lue, convertie et **laissée intacte**. Le temps restant d'un minuteur est conservé, en pause. La durée d'origine n'étant pas enregistrée
par l'ancienne version, la remise à zéro revient à ce temps restant.

## Minuteur

Un minuteur en marche enregistre son heure de fin (`endsAt`). Le temps restant est calculé à
partir de l'horloge : rien n'est écrit chaque seconde, et seuls les minuteurs actifs sont
réaffichés.

## Ajouter un champ

1. `domain/types.ts`
2. `storage/validate.ts` (valeur par défaut pour les données existantes)
3. `domain/actions.ts`, puis l'interface et les tests

Si le format devient incompatible, augmentez `SCHEMA_VERSION` et écrivez la conversion dans
`storage/store.ts`.
