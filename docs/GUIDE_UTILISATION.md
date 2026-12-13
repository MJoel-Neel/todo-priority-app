# Guide d'utilisation

## Récupérer et installer

1. Téléchargez l'archive ZIP puis extrayez-la (clic droit → *Extraire tout*, ou `unzip <archive>.zip`).
2. Installez [Node.js](https://nodejs.org) 22.12 ou plus récent.
3. Ouvrez un terminal dans le dossier `todo-priority-app`.
4. Installez les dépendances : `npm ci`
5. Lancez l'application : `npm run dev`
6. Ouvrez http://localhost:5173

Aucune variable d'environnement n'est nécessaire. Pour en définir, copiez `.env.example`
en `.env.local` (voir [CONFIGURATION.md](CONFIGURATION.md)).

## Utiliser l'application

### Ajouter une tâche

Saisissez le texte, réglez au besoin priorité, catégorie, minuteur, échéance et répétition,
puis appuyez sur *Entrée* ou *Ajouter*.

Saisie rapide : `#courses` choisit une catégorie existante, `!urgent`, `!moyenne` ou `!basse`
la priorité. Une catégorie de plusieurs mots s'écrit avec des tirets (`#vie-privée`).

### Terminer, restaurer, supprimer

- Cochez une ou plusieurs tâches puis *Terminer la sélection*. Seules les tâches affichées sont concernées.
- L'onglet *Terminées* permet de les restaurer ou de les supprimer.
- Après une suppression ou une complétion, un bouton *Annuler* reste affiché quelques secondes
  (le décompte s'arrête tant que la souris ou le clavier est sur le message).

### Modifier et détailler

- Crayon : modifier la tâche (*Échap* annule).
- Liste à coches : ajouter des sous-tâches.

### Échéances et répétition

Une tâche récurrente terminée crée l'occurrence suivante. Sans échéance choisie, la date du
jour est utilisée.

### Minuteur

Le minuteur ne démarre que lorsque vous appuyez sur lecture. Il suit l'heure réelle, même si
la page est fermée. À la fin : message à l'écran, son et notification (à activer dans
*Réglages*). **L'application doit rester ouverte pour vous alerter** ; dans un onglet en
arrière-plan ou sur mobile, l'alerte peut arriver avec du retard. Avec plusieurs onglets, un
seul donne l'alerte, pas forcément celui que vous regardez.

### Retrouver et organiser

- Recherche, filtre par catégorie et par priorité, tri par échéance ou par priorité.
- En *Tri manuel*, déplacez une tâche avec sa poignée. Au clavier : *Tab* jusqu'à la poignée,
  *Espace*, flèches, *Espace*.

### Réglages et sauvegarde

- Thème, son, notifications, catégories (supprimer une catégorie déplace ses tâches dans la première
  restante ; l'annulation est proposée tant que les réglages restent ouverts).
- *Exporter mes tâches* produit un fichier JSON. *Importer* ajoute ou remplace vos tâches ;
  à l'ajout, seules les tâches strictement identiques sont ignorées.

Les données sont liées à un navigateur et à une adresse : exportez-les régulièrement, et avant
de changer d'appareil ou d'adresse.

### Installer l'application

Sur la version publiée en HTTPS, utilisez *Installer l'application* (ordinateur) ou
*Ajouter à l'écran d'accueil* (mobile).

## Problèmes fréquents

| Problème | Solution |
| --- | --- |
| `npm ci` échoue | Vérifiez `node -v` (22.12 minimum) |
| Port déjà utilisé | Vite propose le port suivant ; lisez l'adresse affichée dans le terminal |
| Pas de notification | Autorisez-les dans les réglages du navigateur et du système |
| Pas de son | Activez *Signal sonore* et vérifiez le volume ; le son nécessite d'avoir cliqué dans la page |
| Bandeau « données illisibles » | Téléchargez la copie proposée avant de vider les données du navigateur |
| Ancienne version affichée | Cliquez sur *Recharger* dans le message de mise à jour, ou fermez tous les onglets |
| Page blanche après déploiement | Vérifiez `VITE_BASE_PATH` |
