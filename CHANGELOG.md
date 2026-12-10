# Versions de Sumatoni Time

## 0.6.0 — Entreprises prestataires

- Version de livraison validée : saisie administrateur pour un intervenant ou une entreprise, effectif par activité et activités simultanées pour les entreprises.
- Heures cumulées dans les budgets, montants et exports ; arrondi par personne avant multiplication. Forfait de déplacement unique par entreprise, client et jour.
- Fiche entreprise et création adaptées aux différentes tailles d’écran, avec titres, actions et réglages tarifaires alignés.
- Migrations additives ; comptes, prestations, tarifs historiques et configuration de production conservés. Aucune reprise des données DEV ou des jeux de recette.

## 0.6.0-dev.2 — Affichage des entreprises — Développement uniquement

- Formulaire entreprise avec espacements et disposition propres, indépendants des formulaires de comptes utilisateurs.
- En-tête du répertoire, fiches, boutons et réglages tarifaires alignés sur PC, tablette et téléphone ; noms longs renvoyés à la ligne.
- Le bouton de modification ramène le focus dans le champ du nom. Aucune modification du schéma ni des règles de calcul.

## 0.6.0-dev.1 — Activités en entreprise — Développement uniquement

- Saisie administrateur au nom d’un intervenant ou d’une entreprise prestataire, sans compte de connexion pour les entreprises.
- Effectif par activité : un créneau de 3 heures avec 3 personnes représente 9 heures. L’arrondi au quart supérieur est appliqué par personne, puis multiplié par l’effectif dans les budgets, montants et exports.
- Activités simultanées autorisées pour une entreprise ou des intervenants différents ; les chevauchements restent interdits pour une même personne. Aucun contrôle de capacité globale des entreprises.
- Calendrier, modification et relevés indiquent l’effectif ; les horaires restent ceux du créneau. Le forfait de déplacement reste unique par entreprise, client et jour.
- L’identité du prestataire est conservée lors d’une modification ; le créateur de la saisie est enregistré séparément. Prestations facturées et droits existants restent protégés.
- Migrations additives : les prestations existantes gardent un effectif de 1 et les comptes existants restent individuels. Aucune mise en production.

## 0.5.0 — 10 décembre 2026

- Version de livraison regroupant les itérations budgets et projets validées : estimations en heures ou euros, tarifs clients existants, consommé historique et prévision incluant le travail restant.
- Vue prestataire en heures, protection des montants commerciaux, reprise simplifiée des nouveaux projets et signalement des prestations avant le début prévu.
- Plafond contractuel comme seuil de dépassement, libellés de prévision clarifiés, noms CSV par client, décimales adaptées au tableur et répartition sur site/à distance.
- Migration additive ; les prestations, comptes, tarifs historiques et accès existants sont conservés. Les jeux de recette ne font pas partie du paquet applicatif.

## 0.5.0-dev.4 — 10 décembre 2026

- Création simplifiée d’un projet démarrant après la reprise du contrat : historique initial à zéro, sans champ de reprise à saisir. Le serveur applique la même règle.
- Conservation des reprises existantes, y compris inconnues, lors des changements de dates d’un projet.
- Signalement des prestations antérieures au début envisagé, sans les retirer des consommés ni des prévisions. Le prestataire ne voit que ses propres écarts de dates.
- Aucune migration ni modification automatique des prestations ou des reprises existantes. Développement uniquement.

## 0.5.0-dev.3 — 10 décembre 2026

- Retrait du repère de gestion global des paramètres, du graphique et des alertes. Le plafond contractuel et les budgets de projet restent les seuils de dépassement.
- Libellés explicites : budget consommé prévu et budget restant prévu à l’échéance. Une projection partielle reste identifiée comme telle.
- Conservation des anciennes valeurs en base, sans utilisation dans les alertes ni modification des prestations ou des calculs de prévision. Développement uniquement.

## 0.5.0-dev.2 — 10 décembre 2026

- Objectifs et travail restant saisis en heures ou en euros ; conversions au tarif à distance/sur site de la fiche client. Les tarifs historiques des prestations sont conservés.
- Historique projet calculé depuis les prestations, ou reprise manuelle explicite, sans double comptage au contrat et sans épuiser une estimation future lors d’un reclassement historique.
- Budget disponible, consommé, travail restant et prévision clairement séparés ; détail des prestations valorisées réservé aux administrateurs.
- Projection partielle tracée lorsque certaines hypothèses manquent, avec liste des éléments à compléter.
- Support mensuel estimable en heures ou en euros ; quotas individuels saisis en heures ou convertis depuis un budget, visibles uniquement en heures côté prestataire.
- Migrations additives et conservation des données existantes. Version de développement uniquement.

## 0.5.0-dev.1 — 10 décembre 2026

- Contrats clients et périodes configurables, solde de reprise, repère de gestion distinct du plafond et prévision incluant support/projets planifiés.
- Tableaux de bord projet, objectifs individuels en heures, révisions du prestataire et synthèse d'équipe optionnelle ; conventions client protégées côté serveur.
- Rattachement automatique client/date, projet dans les formulaires et chronos, rattachement a posteriori/en lot et filtres de classement.
- Migration additive et historique avant/après. Aucune configuration de budget réel ni mise en production automatique.


## 0.4.7-dev.1 — 6 novembre 2026 — Développement uniquement

- Noms CSV incluant le client et la période ; le navigateur respecte le nom généré par le serveur.
- Durées du relevé client en heures décimales avec virgule, adaptées à un tableur en français ; séparateur `;` et anonymisation conservés.
- Répartition discrète des heures facturables sur site/à distance dans Prestations, avec modes inconnus isolés.
- Aucun changement des prestations, prix, statuts de facturation ou règles d'arrondi. Aucune mise en production.


## 0.4.6 — 6 novembre 2026

- Promotion de la préversion validée : facturation en lot avec confirmation et transaction atomique, relevé pleine largeur et modification en fenêtre superposée.
- Export client en heures décimales et retrait des mentions géographiques de l'interface.
- Aucun changement de schéma ni de données lors de l'installation ; configuration et accès existants conservés.


## 0.4.6-dev.2 — 6 novembre 2026 — Développement uniquement

- Prestations : relevé sur toute la largeur, sans formulaire permanent ; modification dans une fenêtre superposée avec conservation des filtres.
- Administrateurs : sélection par ligne, page ou ensemble filtré ; confirmation du marquage facturé en lot, versions vérifiées et transaction atomique.
- Sélections et limites explicites, actions bloquées pour les filtres non appliqués ; commandes absentes pour les prestataires.
- Dernière mention géographique en majuscules retirée de la barre latérale. Ajustements d'export décimal de la préversion précédente conservés.


## 0.4.6-dev.1 — Prochaine version, développement uniquement

- Retrait des mentions géographiques de fuseau dans les formulaires, le calendrier et le guide utilisateur.
- Export client : durée facturable en heures décimales avec point (`1.5` pour 1 h 30), après arrondi au quart d'heure par prestation. Colonne « Durée facturable (heures) ».
- Aucun changement des horaires enregistrés, du calcul des durées ni du fuseau technique interne. Aucune mise en production.


## 0.4.5 — 21 octobre 2026

- Promotion de la version de développement validée : titres GLPI conservés, visibles et recherchables dans les prestations.
- Relevé client anonyme enrichi du numéro, du titre et de la durée facturable.
- Récupération explicite et sécurisée des titres historiques. Migration additive 0012 ; données et configuration existantes conservées.


## 0.4.5-dev.1 — 21 octobre 2026 — Développement uniquement

- Titres GLPI vérifiés conservés avec les prestations et chronos ; corrections possibles hors ligne sans perdre le titre.
- Prestations : numéro et intitulé visibles, recherche par titre.
- Export client anonyme : ajout du numéro, de l'intitulé et de la durée facturable ; prix et identité du prestataire exclus.
- Historique : action explicite pour compléter les titres manquants avec les accès GLPI personnels, sans modifier les heures ni écraser les titres/conflits.
- Migration additive 0012, tests de droits, de conservation des données et de disponibilité hors ligne. Aucune mise en production.


## 0.4.4 — Confidentialité et tarif propre du prestataire

- Correction de la divulgation des prix clients dans les prestations JSON et exports détaillés/synthétiques du prestataire ; filtrage serveur et affichage protégé.
- Mon compte : tarif horaire avec Sumatoni, date d'application et historique, indépendant des tarifs de vente. Équipe : consultation/correction par l'administrateur.
- Relevé prestataire : rémunération et total avec déplacements ; alertes explicites si un tarif ou forfait manque. Aucun montant client utilisé par défaut.
- Migration additive 0011 et audit/version des changements ; les données existantes et les tarifs clients restent conservés.


## v0.4.3 — gestion des rôles, 7 octobre 2026

- Le rôle s’affiche désormais « Prestataire » dans l’équipe, le profil, le calendrier, les filtres et les exports. La valeur technique historique reste compatible avec les comptes et données existants.

- Équipe : attribution et retrait explicites du rôle administrateur, avec confirmation des droits et reconnexion du membre.
- Contrôle serveur réservé aux administrateurs actifs, protection du rôle de l’acteur et du dernier administrateur local de secours, refus des changements devenus obsolètes.
- Historique des changements de rôle et révocation transactionnelle des sessions locales, LDAP et Microsoft ; données, comptes et identité Microsoft conservés.
- Les nouveaux comptes Microsoft restent prestataires par défaut. Le rôle choisi dans SumaTime est conservé lors des reconnexions Microsoft.
- Déployée après autorisation, sauvegardes avant/après et comparaison des données : deux membres, deux clients et 15 prestations conservés, aucun rôle existant modifié. HTTPS et démarrage OIDC vérifiés.

## v0.4.2 — 7 octobre 2026

- Contrôle des attributions individuelles Entra via Graph, y compris Accès par défaut, sans rôle personnalisé à créer. Permission Application.Read.All en lecture avec consentement administrateur.
- Création de partenaires après vérification explicite de l’attribution ; droits et historiques existants conservés. Lecture fraîche à chaque connexion, contrôle des sessions avec cache de 60 secondes.
- Retrait d’attribution : sessions Microsoft révoquées, prestations conservées. Panne Graph : refus temporaire 503, formulaires conservés et accès local disponible.
- Graph limité à HTTPS, pagination complète, réponses bornées et secrets uniquement en mémoire. Mode manuel inchangé par défaut ; création automatique désactivée.
- Déployée en production après autorisation : contrôle Graph et création automatique activés, compte existant et 15 prestations conservés. Sauvegardes avant/après, HTTPS et parcours OIDC vérifiés ; connexion interactive Kiosk à valider.

## v0.4.1 — proposition refusée, non déployée : création automatique des partenaires Entra, 7 octobre 2026

- Compte partenaire créé à la première connexion avec le rôle applicatif signé `SumaTime.Partner`, lorsque le provisionnement est activé. Les attributions Microsoft « Accès par défaut » ne donnent pas cette autorisation.
- Identités et rôles existants conservés ; jamais de fusion par email ni de promotion automatique. Comptes sans mailbox acceptés via leur UPN.
- Création transactionnelle sans doublons et conservation des révocations locales, même après un changement de contact.
- Migration additive et guide de configuration des rôles dans Microsoft.

## v0.4.0 — 7 octobre 2026

- Promotion de la connexion Entra facultative sur l’adresse HTTPS de production, avec accès local et données existantes conservés.
- Activation Microsoft après configuration du tenant, du secret serveur et du rattachement explicite du pilote. La validation réelle Microsoft reste une étape distincte du déploiement.
- Journaux Nginx SumaTime sans paramètres de requête pour ne pas enregistrer les codes OIDC. Saisie du secret client dans un terminal SSH avec entrée masquée et sauvegarde privée des réglages.

## v0.4.0-dev.1 — développement, 7 octobre 2026

- Connexion Microsoft 365 Sumatoni par Entra ID, facultative et désactivée par défaut. Flux serveur OIDC avec PKCE et validation des jetons signés.
- Rattachement explicite aux membres existants, nouveaux partenaires Microsoft sans mot de passe SumaTime, retrait d’identité et révocation des sessions Microsoft. Historique, rôles et accès locaux/LDAP conservés.
- Bouton Microsoft, choix d’un autre compte, messages de refus et compte Microsoft sans formulaire de mot de passe local.
- Durée de session Microsoft limitée ; compte local de secours disponible si Microsoft est absent. Guide de configuration et simulateur signé pour la recette.
- CT-ANT / prévisualisation uniquement. Configuration Microsoft et recette réelle à suivre ; aucune mise en production.

## v0.3.0 — 5 octobre 2026

- Calendrier : déplacement, redimensionnement, annulation avec contrôle de version et suppression confirmée. Les prestations facturées restent protégées.
- Horaires manuels à la minute ; gestes de quinze minutes préservant les minutes initiales.
- Chrono : début au quart inférieur, fin au quart supérieur ; 09:07–10:22 devient 09:00–10:30.
- Création GLPI avec droits personnels, sélection de l’entité du client et identité persistante pour récupérer un résultat sans création en double.
- Sélection d’un ticket GLPI vérifié ou « À compléter » ; références historiques conservées lors de la migration.
- Déploiement standalone Ubuntu, sauvegardes avant/après et conservation des données de production. Recette : 70 tests, 199 assertions API, 212 prestataire, 101 R2 et 26 Round14 ; compilation et TypeScript réussis.

## v0.2.1 — 17 septembre 2026

- Déploiement Ubuntu : service systemd non privilégié, reverse proxy Nginx HTTPS et sauvegarde quotidienne vérifiée.
- Mise à jour ciblée de `baseline-browser-mapping` vers 2.11.24 (correction GHSA-w5vr-8v7q-w6rv).
- Procédure Linux, restauration et suivi du certificat autosigné dans `INSTALLATION-LINUX.md`.

## v0.2.0 — 17 septembre 2026

Une journée de travail centrée sur le prestataire :

- Accueil personnel **Ma journée**, temps réels et facturables, semaine en un regard et accès aux interventions du jour.
- Reprise des tickets récents, saisie rapide, raccourci N et brouillon conservé par compte sur l’appareil.
- Chronomètre conservé sur le serveur, un par personne, avec arrêt puis vérification des horaires et description avant enregistrement.
- Enregistrement atomique au passage de minuit, contrôle des chevauchements, protection contre les doublons et application des règles de déplacement existantes.
- Connexion GLPI personnelle : recherche, filtres, pagination, ouverture du ticket, préparation d’une prestation ou d’un chrono. Association explicite des entités GLPI aux clients.
- Jetons GLPI chiffrés, sessions temporaires fermées, délais limités et sauvegarde de la clé de chiffrement.
- Parcours adaptés au téléphone, confirmations intégrées et correction des fonds colorés du calendrier pour éviter les repères visibles derrière les prestations.

La configuration de l’instance GLPI réelle reste à renseigner. Le connecteur a été vérifié contre une API simulée et ne transmet aucun temps dans GLPI. Voir `docs/GLPI.md`, `docs/EVOLUTION-V0.2.0.md` et `RECETTE.md`.

## v0.1.0 — 17 septembre 2026

Version de référence autonome pour Windows Server, enregistrée à la demande de l’utilisateur.

- Comptes locaux, rôles administrateur/partenaire et connecteur Active Directory / LDAP configurable.
- Calendrier de saisie au quart d’heure, horaires précis au clavier et affichage adapté aux prestations courtes.
- Clients, tickets, horaires, prestations sur site ou à distance et verrouillage après facturation.
- Arrondi supérieur au quart d’heure, tarifs horaires par client et forfait de déplacement par jour/client/prestataire.
- Exports internes, relevé client sans partenaire et relevé partenaire avec totaux pour le rapprochement de facture.
- Identité visuelle du site public Sumatoni : Poppins, logos et palette hébergés localement.
- Couleur personnalisable par client, partagée dans le calendrier de l’équipe.
- Base SQLite, sauvegardes, migrations et documentation d’installation Windows.

Validation : compilation et TypeScript réussis, 184 assertions API sur base isolée, recette navigateur sur ordinateur et téléphone. Détails dans `RECETTE.md`.

L’installation sur le Windows Server cible et la connexion à l’annuaire AD réel restent à valider sur cette infrastructure. L’ancien site cloud n’est pas synchronisé avec cette version locale.

Le dépôt et le paquet de sources excluent la base utilisateur, les sauvegardes et `.env.local`. Sauvegarder ces éléments séparément et les restaurer selon `INSTALLATION-WINDOWS.md`.
