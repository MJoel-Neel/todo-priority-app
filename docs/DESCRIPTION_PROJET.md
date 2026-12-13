# Description du projet

## Contexte et objectif

Todo Priority App est une liste de tâches qui fonctionne entièrement dans le navigateur.
Son objectif : savoir vite quoi faire en premier, sans créer de compte.

## Problème traité

Une liste plate ne dit pas quoi commencer. Les priorités, les échéances et le minuteur aident
à choisir une tâche puis à s'y tenir.

## Public cible

Les personnes qui veulent une liste personnelle en français, simple et privée, sur ordinateur
ou mobile. Elle n'est pas conçue pour le travail en équipe.

## Fonctionnalités principales

Tâches avec priorité, catégorie, échéance, répétition, sous-tâches et minuteur ; historique des
tâches terminées ; recherche, filtres et tri ; export et import ; fonctionnement hors ligne.

## Caractéristiques techniques

- Application React monopage, écrite en TypeScript, compilée par Vite
- Stockage `localStorage` versionné, avec migration depuis la version précédente
- Aucun backend, aucune base de données, aucun service tiers obligatoire
- Installable (PWA)

## Limites connues

- Pas de synchronisation entre appareils (passez par l'export et l'import).
- Pas d'alerte de minuteur lorsque l'application est fermée.
- Effacer les données du navigateur efface les tâches.

## Évolutions possibles

Synchronisation facultative (avec serveur et protection des données), notifications envoyées par
un serveur, traduction, tests de bout en bout dans la CI.
