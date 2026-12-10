# Activités des entreprises prestataires — 0.6.0

Fonctionnalité validée en développement, livrée dans la version 0.6.0. Les itérations et leurs vérifications restent détaillées dans le changelog.

## Utilisation

1. Dans **Équipe → Entreprises prestataires**, ajouter le nom de l’entreprise. Aucun compte de connexion n’est créé.
2. Régler si nécessaire son tarif avec Sumatoni et son forfait de déplacement. Les conventions tarifaires client restent réservées aux administrateurs.
3. Dans le calendrier, sélectionner l’entreprise puis un créneau, ou utiliser **Prestation**. La saisie rapide permet aussi de sélectionner le prestataire.
4. Renseigner l’effectif, le client, le ticket ou « À compléter », les horaires, le mode de prestation et le projet éventuel.
5. Vérifier la durée du créneau et le total à facturer avant d’enregistrer.

Un administrateur peut également saisir pour un intervenant individuel. Celui-ci retrouve ensuite la prestation dans ses propres vues. Un prestataire ne peut pas saisir au nom d’un autre.

## Calculs validés

- 09:00–12:00, trois personnes : créneau de 3 h, consommation de 9 h.
- 09:00–09:17, trois personnes : 51 minutes réelles cumulées et 90 minutes facturables. Chaque personne représente 30 minutes après arrondi au quart supérieur.
- Les budgets, consommés, projections, synthèses et rémunérations utilisent les heures cumulées. Le tarif historique de la prestation est conservé lors d’un changement d’effectif.
- Le déplacement reste unique par entreprise, client et jour ; il n’est pas multiplié par l’effectif.
- Les relevés client, prestataire et détaillés ajoutent une colonne **Personnes**. Les heures restent décimales avec virgule. Le relevé client conserve les horaires réels du créneau et exclut les identités des prestataires, descriptions internes et montants commerciaux.

## Calendrier et corrections

Les prestations de personnes différentes et les activités d’une entreprise peuvent se chevaucher. Un même intervenant individuel ne peut pas avoir deux prestations simultanées. Aucun effectif global disponible n’est géré pour une entreprise.

Le déplacement ou l’étirement d’une activité conserve son effectif. La modification d’une prestation permet de corriger cet effectif ; elle conserve son prestataire d’origine. Les prestations facturées doivent être rouvertes avant correction. Archiver une entreprise conserve son historique et empêche les nouvelles saisies à son nom.

Le chronomètre reste individuel. Pour une équipe, utiliser la saisie manuelle avec les horaires effectifs de l’activité.

## Données et protections

Les migrations 0016 et 0017 sont additives. Les membres existants deviennent individuels, les prestations existantes ont un effectif de 1. Le créateur d’une nouvelle saisie est conservé séparément ; il reste inconnu pour les anciennes prestations.

Les entreprises sont des identités de prestation, sans compte local, LDAP ou Microsoft. Les contrôles applicatifs et les contraintes SQLite empêchent l’attribution d’un compte ou du rôle administrateur à une entreprise. Le jeton GLPI de la personne qui effectue la saisie est utilisé pour vérifier un ticket.

Avant installation : sauvegarder la base, contrôler la migration sur copie, comparer tous les champs d’origine et vérifier l’intégrité SQLite. Le retour au binaire précédent reste possible avec le schéma additif ; ne pas restaurer une ancienne base par-dessus des saisies nouvelles.

## Vérifications de cette itération

- 203 tests unitaires et de composants : calculs, droits, modification, conservation de l’effectif et activités simultanées.
- Recette HTTP sur bases temporaires : entreprises, comptes, budgets, facturation en lot, confidentialité tarifaire, exports, Microsoft/Graph et GLPI simulés.
- Compilation et TypeScript valides ; contrôle ESLint des fichiers applicatifs modifiés sans erreur. Le lint global signale encore une erreur préexistante `react-hooks/set-state-in-effect` dans `components/client-color.tsx`, hors de cette évolution.
- Migration sur copie DEV : comparaison de tous les champs d’origine dans les 26 tables, effectif initial de 1 et intégrité SQLite vérifiés.
- Contrôle visuel sur PC et téléphone de la saisie, du créneau de 3 heures avec 3 personnes, et d’une activité concurrente de 15 minutes avec 2 personnes. Les jeux de recette restent isolés de la base DEV utilisée par le propriétaire.
