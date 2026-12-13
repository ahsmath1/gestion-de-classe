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

## V7.5 — Évaluations, imports et analyse

- Le module est organisé autour d'évaluations génériques, de catégories, de coefficients et d'une configuration annuelle propre à chaque classe.
- C1 à C5 sont initialisés de façon idempotente pour chaque classe visitée, avec un barème fixe de 20. Les évaluations personnalisées acceptent un barème libre et sont normalisées sur 20.
- Saisie collective et hors ligne, notes décimales, statuts d'absence/dispense indépendants, contrôles de barème, sauvegarde immédiate et calculs sans transformer les cellules vides en zéro.
- Modes coefficient ou pondération; en mode pondération, l'application signale une configuration non définitive si chaque semestre n'atteint pas 100 %. Le calcul annuel peut porter sur les semestres ou sur les évaluations retenues.
- Import Excel `.xlsx` (première feuille) et CSV, correspondance de colonnes configurable, correspondance par identifiant ou nom/prénom non ambigu, aperçu, validation des lignes, confirmation des remplacements et action d'annulation du dernier import.
- Liaison en lecture seule à la note courante du module Activités; aucune note source n'est recopiée.
- Modification et archivage sans effacer les notes, résultats individuels dans la fiche élève, statistiques de réussite, alertes et graphique d'évolution.
- Modèles CSV/Excel, exports CSV/Excel, impression et partage PDF natif. Le nouveau module applique RTL et une traduction arabe des principaux contrôles et libellés.
- IndexedDB passe à la version 11. Les magasins d'évaluations, résultats et historique d'import sont compris dans les sauvegardes, fusions et archives annuelles. Le nouveau cache hors ligne précache également le moteur de calcul.

### Vérifications

Les tests exécutés couvrent la syntaxe ES modules, le démarrage, les rapports PDF, la validation/normalisation des notes, les moyennes provisoires, les pondérations et la structure ZIP du classeur généré. Les essais de navigation et de saisie dans un navigateur et sur un véritable iPhone PWA restent nécessaires avant le déploiement de production.


## V7.5.1 — Intégration des résultats et de l’assiduité

- Le bloc « Évaluations prises en compte » affiche désormais, pour chaque élève actif de la classe, les absences et les retards séparément en S1, en S2 et sur l’année scolaire.
- Les périodes suivent le découpage des statistiques de l’application : S1 du 1er septembre au 31 janvier ; S2 du 1er février au 30 juin. Les événements hors de ces bornes ne sont pas comptabilisés dans le récapitulatif de l’année active.
- Le rapport individuel général intègre le relevé des évaluations : intitulés, périodes, dates, résultats normalisés sur 20, inclusion dans la moyenne, moyennes semestrielles et moyenne annuelle selon le réglage de la classe.
- Le même rapport présente les absences et les retards par semestre et en total annuel.
- Les absences et retards sont uniquement des indicateurs d’assiduité : ils ne modifient jamais les notes, les coefficients ou les moyennes.
- Le cache du service worker est renouvelé afin que les appareils installés récupèrent les modules modifiés. Les données IndexedDB et les magasins existants ne sont pas modifiés par cette évolution.

### Vérifications V7.5.1

Les tests automatisés vérifient la syntaxe des 23 modules, le chargement des méthodes historiques et de l’action collective, les fonctions PDF, le moteur de calcul des évaluations, ainsi que la ventilation de l’assiduité et son absence d’effet sur les notes. Les tests de navigation complète, d’impression réelle et de partage sur iPhone restent à effectuer sur les appareils cibles.


## V7.5.2 — Tableau commun des notes et de l’assiduité

- Le tableau principal des résultats affiche désormais, sur une seule ligne par élève, les notes de toutes les évaluations actives, les moyennes semestrielles et annuelle, ainsi que les absences et retards.
- Ordre des colonnes : évaluations du S1, moyenne S1, absences S1, retards S1 ; évaluations du S2, moyenne S2, absences S2, retards S2 ; moyenne annuelle, total annuel des absences, total annuel des retards.
- Les évaluations restent visibles même lorsqu’elles sont exclues du calcul de la moyenne ; leur case « Inclure » continue uniquement de contrôler le calcul.
- Le tableau d’assiduité séparé a été supprimé afin d’éviter la duplication : les indicateurs sont désormais côte à côte avec les résultats.
- Les absences et retards n’entraînent aucune déduction de points et ne modifient aucune moyenne.
- Le tableau commun est également utilisé pour l’export CSV/Excel et l’impression/PDF des résultats.
- Aucun changement de schéma IndexedDB ni des données enregistrées.


## V7.5.3 — Affichage personnalisable des colonnes

Le tableau des résultats propose « Afficher / masquer les colonnes ». Chaque colonne d’évaluation, moyenne semestrielle, indicateur d’absence ou de retard et total annuel peut être affiché ou masqué individuellement. Les actions « Tout afficher » et « Tout masquer » sont disponibles. Les préférences sont mémorisées par classe et année scolaire dans IndexedDB (store settings) et sont incluses dans les sauvegardes existantes. Masquer une colonne ne supprime aucune donnée et ne modifie aucun calcul. Les exports et impressions reprennent la vue actuellement affichée.


## V7.5.4 — Gestion des colonnes
Le tableau des résultats affiche désormais un bouton visible « Gérer les colonnes » au-dessus du tableau. Le bouton ouvre/ferme le panneau de cases à cocher, avec « Tout afficher » et « Tout masquer ». Les choix restent enregistrés par classe et année scolaire ; masquer une colonne ne supprime aucune donnée et ne modifie aucun calcul.
