# Gestion de classe — V7 modulaire

Cette archive contient uniquement l'application V7 organisée en modules ES JavaScript. Aucun dossier ni fichier source V6 n'est inclus.

## Architecture

- `js/core/AbsenceApp.js` : classe de session et état de l'application.
- `js/core/database.js` : accès IndexedDB.
- `js/modules/lifecycle-profile.js` : démarrage, année scolaire et profil.
- `js/modules/ui-navigation.js` : navigation, interface, modales et utilitaires visuels.
- `js/modules/dashboard-search.js` : tableau de bord et recherche globale (favoris supprimés).
- `js/modules/attendance-schedule.js` : emploi du temps, cours et appels.
- `js/modules/students-classes.js` : classes, élèves, fiches et données de suivi.
- `js/modules/pedagogical-followup.js` : pratiques, comportements et rapports.
- `js/modules/calendar-journal.js` : calendrier, événements et journal de classe.
- `js/modules/activities.js` : catégories, actions, notes et pénalités d'activités.
- `js/modules/statistics-history.js` : statistiques et historique.
- `js/modules/data-backup.js` : sauvegardes, restauration, fusion et export/import.
- `js/extensions/` : extensions ordonnées (appel, initialisation, réglages d'activités et action collective).
- `tests/` : vérifications de syntaxe et de présence des méthodes.

Les 157 méthodes de la classe d'origine sont réparties entre les modules métier. L'ordre des extensions est conservé pour respecter les surcharges qui dépendent les unes des autres.

## Lancer sous Windows

1. Décompresser le ZIP dans un nouveau dossier.
2. Lancer `start.bat`.
3. L'application s'ouvre sur `http://127.0.0.1:8000/`.
4. Pour fermer le serveur, revenir à la fenêtre noire et appuyer sur `Ctrl+C`.

Le lancement via serveur local est nécessaire pour les modules ES et le service worker. Éviter d'ouvrir `index.html` directement en `file://`.

## Déploiement GitHub Pages

Publier le contenu de ce dossier à la racine du chemin public prévu pour la V7, sans renommer les sous-dossiers. Vérifier l'URL publique, la portée du service worker et le mode hors ligne avant de remplacer le site actuellement utilisé.

## Données et compatibilité

- La base reste `AbsenceAppDB`, version IndexedDB 9, avec les mêmes magasins de données. Aucun changement de schéma n'est requis pour ce découpage modulaire.
- Les données IndexedDB restent propres à chaque navigateur/appareil. Cette version ne synchronise pas automatiquement le PC et l'iPhone.
- Avant le premier lancement, exporter une sauvegarde JSON depuis l'application actuelle et en conserver une copie indépendante.
- Ne pas tester une restauration ou un effacement sur les seules données réelles.

## Vérifications et limites

Les tests fournis vérifient la syntaxe ES modules, le chargement de l'entrée V7 et la présence des méthodes métier et de l'action collective. Ils ne remplacent pas les essais fonctionnels complets dans un navigateur, sur Windows et Safari/iPhone. Les règles métier sont migrées dans les modules en conservant leur implémentation existante afin de réduire le risque d'une réécriture simultanée du comportement et de l'architecture. Les vulnérabilités XSS, la suppression/archivage des classes et les scénarios de sauvegarde doivent faire l'objet d'une validation de sécurité séparée avant usage avec les données réelles.


### Modification de cette édition
- Le bloc « Favoris » des classes a été supprimé du tableau de bord.
- Les étoiles et commandes de favoris ont été retirées de la recherche globale.
- Les méthodes, l’état et le chargement des favoris ont été supprimés ; la recherche et la navigation par classe restent disponibles.


### Correctif V7.0.1 — retour visuel des activités
- Après l'enregistrement d'une pénalité ou d'une récompense, un message confirme l'élève, l'action, les points appliqués et la note recalculée.
- Le bouton concerné est temporairement surligné en vert ; pendant l'enregistrement, il reçoit un indicateur visuel.
- Les doubles clics sur la même action sont ignorés pendant son enregistrement. Les limites atteintes et les erreurs produisent également un message visible.
- Le cache du service worker a été versionné pour faciliter la mise à jour des fichiers sur le site.
- Vérifications exécutées : syntaxe des modules, test de démarrage/présence des méthodes et intégrité ZIP. Les essais complets dans un navigateur réel restent à effectuer.


## V7.1 — Progression pédagogique

- Ajout d'une rubrique « Progression pédagogique » accessible depuis l'accueil et « Mes cours du jour ».
- Programmations 2AC et 3AC 2026/2027 intégrées à partir des deux PDF fournis, organisées par période, leçon et tâche/activité.
- Le professeur choisit manuellement la tâche et son statut : À faire, En cours, Terminée ou À reprendre.
- Le bilan de maîtrise des élèves est facultatif et distinct de l'état de réalisation de la tâche.
- Chaque validation crée une nouvelle entrée d'historique ; une reprise ne supprime pas les séances précédentes.
- Les données sont conservées dans IndexedDB, dans le magasin `settings`, et suivent le mécanisme de sauvegarde JSON existant.
- Le statut « Terminée » et la tâche 1 de 2AC/Période 1 sont préselectionnés comme exemple d'interface, mais rien n'est enregistré tant que le professeur ne clique pas sur « Enregistrer cette séance ».

### Limites de validation

Les contrôles automatisés vérifient la syntaxe des modules et la présence des méthodes. Ils ne remplacent pas un test navigateur complet sur PC et Safari/iPhone, ni une validation manuelle de chaque ligne extraite des PDF. Avant de remplacer la version en service, tester la navigation, l'enregistrement, la sauvegarde/restauration et le mode hors ligne sur une copie des données.


## V7.1.1 — Ajustement mobile
Ajout de règles CSS pour limiter les débordements horizontaux sur les écrans étroits, notamment iPhone et interface arabe RTL. Les tests sur appareil réel restent nécessaires.


## V7.2 — Contrôle rapide

- Accès depuis la page d'appel et « Mes cours du jour ».
- Tirage aléatoire par classe, priorisant les élèves non encore contrôlés dans le cycle.
- Critères indépendants : travail à domicile, cahier, livret et ardoise.
- Résultats : conforme, non conforme ou non contrôlé.
- Ajout manuel d'élèves ciblés sans modifier la rotation aléatoire.
- Historique par classe et dans la fiche individuelle.
- Données stockées dans IndexedDB `settings` sous une clé propre à l'année scolaire ; elles sont incluses dans les exports/restaurations JSON et les archives annuelles.
- Aucun changement du schéma IndexedDB. Lorsqu’un critère est marqué « Non conforme », une pénalité de −0,5 point est automatiquement créée dans le système habituel des activités. « Conforme » et « Non contrôlé » ne déclenchent rien.
- Les pénalités automatiques sont visibles dans la note de comportement et l’historique habituel, avec la date du contrôle et le critère concerné. Chaque constat est protégé contre une double application pour un même contrôle.
- La catégorie « Contrôle rapide automatique » et ses quatre actions sont créées automatiquement si nécessaire.

Limite : la fusion de sauvegardes JSON conserve les paramètres déjà présents sur l'appareil cible ; elle ne fusionne pas automatiquement les historiques Contrôle rapide de deux appareils.


## V7.3.1 — Rapports détaillés des absences et retards

- Ajout dans « Statistiques & Bilans » de deux formats : rapport individuel et rapport collectif.
- Un élève est inclus si son nombre d'absences est strictement supérieur à 3 OU si son nombre de retards est strictement supérieur à 3 ; les deux seuils sont calculés séparément.
- Chaque rapport présente le nombre d'absences et de retards ainsi que la liste détaillée des dates, du type d'incident et de l'horaire du cours.
- Les horaires sont récupérés prioritairement dans les séances enregistrées, puis dans l'emploi du temps si l'horaire historique n'est pas disponible.
- Le rapport s'ouvre dans une page imprimable ; le navigateur permet de l'enregistrer en PDF.
- Aucun historique de présence n'est modifié.

Limite : si une ancienne séance n'a pas d'horaire enregistré et que son créneau a été supprimé de l'emploi du temps, le rapport indique « Horaire non disponible ».


## V7.3.1 — Partage PDF dans la PWA iOS

- Génération locale des rapports collectifs et individuels d’absences/retards au format PDF (sans CDN ni connexion Internet).
- Boutons distincts « Partager le PDF » et « Télécharger / Enregistrer le PDF ».
- Partage natif via `navigator.canShare({ files })` puis `navigator.share({ files, title, text })`, déclenché uniquement par le clic de l’utilisateur.
- En cas d’indisponibilité, d’échec ou d’annulation, le PDF reste disponible dans la boîte de dialogue pour être enregistré.
- Aucun changement aux données, filtres, seuils ou critères de sélection des rapports.
- Le partage natif doit être validé sur un iPhone réel, depuis la PWA installée.


## V7.3.2 — Prise en charge des noms arabes dans les PDF

- Les rapports contenant des caractères arabes sont rendus avec Canvas dans le navigateur, qui assure la composition des lettres arabes et l'ordre bidirectionnel (RTL).
- Les pages rendues sont intégrées au PDF sous forme d'images haute résolution (2×), ce qui évite le remplacement des glyphes arabes par des points d'interrogation.
- Les rapports sans caractères arabes conservent le générateur PDF texte existant.
- Aucun changement n'est apporté aux données des élèves, au contenu des rapports ou à leur logique de génération.
- Le rendu arabe nécessite un navigateur disposant de Canvas et d'une police système arabe, comme Safari sur iPhone.
- Les pages PDF contenant de l'arabe sont des images : le texte arabe n'est pas sélectionnable ni indexable dans ces pages.


## V7.3.3 — Correction de la mise en page des PDF arabes

- Correction du repère vertical du rendu Canvas : tous les éléments sont désormais dessinés dans le même système de coordonnées, de haut en bas.
- Le titre, les informations générales, les noms des élèves et les tableaux suivent à nouveau l'ordre du document HTML.
- Les tableaux ne sont plus dessinés en haut de page indépendamment des paragraphes ; les chevauchements observés sont corrigés.
- Conservation de la composition arabe/RTL et du PDF image pour les rapports contenant de l'arabe.
- Aucun changement aux données, aux critères des rapports, à leur contenu ou au partage natif iOS.

## V7.4 — Évaluations et moyennes

- Ajout d'une rubrique Évaluations construite comme un registre générique d'évaluations : intitulé, catégorie, classe, année scolaire, semestre, période, barème, coefficient et notes par élève.
- Initialisation idempotente des cinq contrôles périodiques par classe; barème fixe à 20 pour ces contrôles.
- Saisie collective sauvegardée dans IndexedDB, notes décimales avec virgule ou point, navigation clavier, statuts distincts pour absences et dispense, notes vides exclues des calculs.
- Notes hors barème refusées; résultats normalisés sur 20 à la volée. Moyennes semestrielles pondérées par coefficient et choix de calcul annuel par semestres ou par évaluations.
- Import CSV avec aperçu sans écriture préalable, correspondance par identifiant stable ou couple nom/prénom non ambigu, gestion des notes déjà présentes et sauvegarde de sécurité avant remplacement.
- Modèle CSV de classe, export CSV des résultats, impression via le flux d'impression existant.
- Nouveaux magasins IndexedDB dédiés aux évaluations et résultats; intégration aux sauvegardes JSON, restaurations, archives annuelles et fusions.
- La mise à niveau IndexedDB crée les magasins sans toucher aux magasins existants. Le cache hors ligne est renouvelé.

Limites de cette édition : import Excel .xlsx non livré (CSV UTF-8 disponible); pas de liaison directe aux notes du module Activités; pas encore de formulaire pour modifier/archiver une évaluation existante, de graphique/statistiques détaillées, de pondérations en pourcentage configurables séparément, ni de traduction arabe complète de la nouvelle rubrique. L'impression peut être enregistrée en PDF par le navigateur; génération PDF dédiée avec partage natif iOS non ajoutée pour les évaluations. La validation fonctionnelle complète dans navigateur et sur iPhone reste à faire.

Vérifications automatisées : syntaxe des 22 fichiers ES modules, smoke test du démarrage et test PDF existant exécutés avec succès.
