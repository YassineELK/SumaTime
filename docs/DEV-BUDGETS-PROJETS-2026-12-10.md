# Budgets, projets et contribution du prestataire — développement 0.5.0-dev.1

Implémentation du cahier des charges v0.2 validé le 10 décembre 2026. Branche `codex/budgets-projects`, projet central CT-ANT. La production reste indépendante.

## Utilisation

Administrateur : ouvrir **Budgets et projets**, puis **Nouveau contrat**. Renseigner le client, le nom, les dates exactes et le plafond. Le repère de gestion reste distinct du plafond contractuel : pour ARRG, les montants annoncés (25 000 €/an et environ 143 000 € de plafond) ne sont pas préremplis ni validés comme chiffres réels. Les périodes et leurs repères se configurent librement, avec préparation de périodes annuelles à relire avant enregistrement.

Définir une date de reprise et le solde de consommation à sa veille. Saisir explicitement 0 si aucune consommation antérieure n'existe ; une valeur vide produit un avertissement et une prévision incomplète. Les prestations à compter de la date de reprise alimentent le consommé ; les anciennes déjà couvertes par le solde peuvent être classées sans l'augmenter de nouveau.

Le contrat affiche consommé, restant aujourd'hui, prévision et marge après support/projets futurs. Une vigilance distincte apparaît lorsque le repère de gestion est dépassé sans dépasser le plafond. Les projets prévus comptent avant leur première prestation. Cliquer sur un projet ouvre son tableau de bord.

Créer un projet avec son objectif financier, son état, ses dates facultatives et son reste à faire. Choisir soit une estimation financière directe, soit la valorisation des heures restantes des intervenants au tarif prévisionnel du contrat. Les deux méthodes ne sont jamais additionnées. Affecter les prestataires et leur communiquer un objectif d'heures explicite.

Prestataire : **Mes projets** n'affiche que les projets auxquels il est affecté. Il consulte son objectif, son réalisé, son reste à faire et sa prévision, en heures. Il peut réviser son propre reste à faire et signaler un risque ; son objectif reste réservé à l'administrateur. Une synthèse anonyme de l'équipe s'autorise par affectation. Retirer l'affectation révoque l'accès au projet sans supprimer les prestations historiques.

Le choix de projet est disponible dans la saisie rapide, le chrono, la modification d'une prestation et le calendrier. Depuis un projet, **Ajouter une prestation** préremplit client et projet. Les heures manuelles restent à la minute ; les règles existantes d'arrondi et de chrono ne changent pas.

Dans **Prestations**, les filtres Projet et Rattachement permettent de retrouver les lignes sans contrat ou à classer. **Rattacher au contrat / projet** reprend toutes les pages du relevé filtré, avec sélection explicite, aperçu et confirmation. Limite de 1 000 lignes par opération, atomicité et contrôle des versions. Les lignes facturées nécessitent une autorisation explicite de reclassement administratif ; ni horaires, ni tarifs, ni tickets, ni état de facturation ne changent.

## Calculs et fiabilité

- Consommé du contrat = solde de reprise + valorisation des prestations éligibles depuis la reprise.
- Restant aujourd'hui = plafond - consommé.
- Prévision = consommé + support futur + restes à faire des projets inclus.
- Marge future = plafond - prévision. L'écart au repère de gestion est affiché séparément.
- Projet/contribution = réalisé + reste à faire. Une révision conserve le réalisé de référence ; les variations ultérieures du réalisé ajustent le reste à faire sans double comptage. Le projet reste à confirmer/revoir lorsque l'estimation est épuisée ; aucune clôture automatique.
- Un reclassement après une estimation produit un signal invitant à vérifier le reste à faire. Les révisions individuelles postérieures à la révision du projet sont également signalées au responsable.
- Support : estimation mensuelle explicite, ou moyenne de trois mois calendaires complets de support classé et valorisé quand l'historique le permet. Projection au prorata des jours, sur un mois moyen de 365,2425 / 12 jours. Aucun historique insuffisant n'est assimilé à zéro.
- Les valeurs manquantes (tarif historique, reprise, reste à faire, tarif futur) restent inconnues et sont signalées. Les révisions de plus de 30 jours sont à vérifier. Les dates projet manquantes rendent le calendrier indicatif ; le montant futur reste inclus.

Le réalisé utilise les tarifs client historisés sur les prestations, sur la base de temps choisie au contrat (réel ou facturable). Le tarif prévisionnel est une hypothèse explicite pour les heures futures ; le coût personnel du prestataire n'est pas utilisé comme tarif client. Les forfaits de déplacement du prestataire ne sont pas ajoutés à l'enveloppe client. Un éventuel suivi d'autres frais client reste à définir séparément.

La base de temps est verrouillée lorsqu'un projet existe, pour ne pas mélanger les références de ses estimations. Les contrats d'un même client ne se chevauchent pas. Les bornes de contrat gouvernent l'imputation ; les dates projet sont un calendrier prévisionnel. Un projet ne change pas de client/contrat après création. Les périodes de suivi ne constituent pas des plafonds annuels.

Les totaux sont recalculés après enregistrement et révisés automatiquement à la reprise de focus et toutes les 30 secondes lorsque l'écran de suivi est visible. Un échec est affiché comme données non actualisées. Les prestations projet sont consultables dans la vue projet (les 500 dernières, dans le périmètre autorisé) ; les calculs portent sur toutes les prestations, sans cette limite d'affichage. Le relevé accepte des périodes jusqu'à dix ans, en conservant la limite de 5 000 lignes et les contrôles d'export existants.

## Données, droits et migration

Migration additive `0012_budgets_projects.sql`, exécutée transactionnellement par l'initialisation SQLite. Nouvelles tables de contrats, périodes, projets, affectations et événements ; colonnes de rattachement sur les prestations et le chrono. Les prestations préexistantes restent **À classer**. Les nouvelles prestations sont proposées en Support ; le client/date détermine le contrat unique. Un changement de client/date retire un rattachement incompatible.

Aucun contrat, projet ou montant réel n'est créé automatiquement à l'installation. La configuration initiale appartient au propriétaire. Aucun accès à la production n'est nécessaire pour préparer ou tester cette version.

L'API prestataire utilise une projection explicite de champs autorisés ; aucun budget, tarif commercial, montant, marge ou historique financier n'est envoyé. Les options de projets ne contiennent que les identifiants, libellés, client et dates nécessaires. Les historiques sont réservés aux administrateurs et présentent avant/après, date et auteur. Les écritures vérifient origine, session, droits, versions et compatibilité sous transaction. Les accès au projet sont vérifiés aussi pour les prestations et les options, après révocation.

## Vérification

- 162 tests unitaires et DOM validés : calculs, reprises, données inconnues, périodes, droits, rollback, révocation, vigilance repère/plafond, modification du reste à faire et fenêtres React.
- Recette HTTP budgets : 46 assertions sur base temporaire, y compris absence de données commerciales côté prestataire, idempotence, CSRF, conflits et sélection en lot.
- Régressions HTTP : API principale 201 assertions, parcours prestataire 255, facturation en lot 25, exports 19. Bases, sessions et GLPI simulés isolés.
- Contrôles TypeScript, ESLint ciblé, compilation Next et diff Git.
- Recette visuelle sur données fictives : vue contrat et révision financière projet sur PC ; vue prestataire et révision du reste à faire sur téléphone (390 × 844) ; formulaire prérempli depuis le projet. Un défaut de signalement du repère de gestion a été détecté puis corrigé et couvert par tests.

La mise à disposition en prévisualisation nécessite une sauvegarde de sa base avant migration et une comparaison de toutes les colonnes/tables historiques après migration. La production nécessitera une validation et une procédure de sauvegarde/déploiement distinctes.

## Prévisualisation mise à disposition le 10 décembre 2026

URL : http://192.168.10.131:5174. Version `0.5.0-dev.1`, code final `d64fa620d98e77f5dcd98cd8be811dffd15eab6c`, build `DKzooMIlz6omXBAJMJo33`. Le premier lot de migration était basé sur `5dbb41015948b3c7b342633689a45af35e49b677`, build `nWLtEjWl_fN7MTMwDpT_y`.

Sauvegarde privée avant migration : `/var/backups/sumatime-preview/budgets-20261210T145556Z` (base SQLite, environnement et manifestes de vérification). Les 21 tables historiques ont été comparées sur toutes leurs colonnes d'origine après la migration additive : aucune valeur historique modifiée. Les 2 membres, 2 clients et 8 prestations de développement sont conservés ; aucun contrat ni projet réel ou de démonstration n'a été ajouté à cette base. Intégrité SQLite et clés étrangères conformes ; ressources publiques et refus API non authentifié vérifiés après redémarrage.

Le service continue d'utiliser son fichier d'environnement et sa base privés existants. Ancienne version conservée : `/opt/sumatime-preview/releases/v0.4.7-dev.1-export-e8bfc484`. Aucune copie de base de production, aucun changement de compte, de session existante ou de configuration GLPI/Entra dans l'environnement utilisateur.

Les recettes Entra simulées sont également validées : 369 vérifications API, 23 en mode affectation sans création automatique, 311 de provisionnement/contrôle de session, et deux séries de 15 pour les changements de mode d'accès. Aucun appel de recette vers Microsoft réel.

### Dernière vérification d’interface

Le build final ajoute un retour de succès après rattachement en lot et distingue une sélection filtrée vide d’un relevé vierge. Les huit tests DOM concernés ont été repassés, ainsi que compilation, TypeScript et lint ciblé. Recette réelle du lot précédent : filtre projet, aperçu de deux prestations et confirmation de reclassement en Support ; numéros/horaires conservés et nouvelle prévision cohérente, vigilance de repère visible et historique avant/après lisible.

Sauvegarde avant installation du lot final : `/var/backups/sumatime-preview/budgets-ledger-20261210T150322Z`. Les 26 tables de la prévisualisation, colonnes et valeurs comprises, sont identiques avant/après ce dernier changement d’interface. Les huit ressources publiques référencées sont servies, le service est actif, et l’intégrité SQLite est conforme. Le code est publié sur `origin/codex/budgets-projects` ; aucun déploiement en production ni mise à jour de la base de production.
