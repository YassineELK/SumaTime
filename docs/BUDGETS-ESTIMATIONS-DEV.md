# Budgets et projets — estimations et historique

Version 0.5.0-dev.4, à valider dans l’environnement de développement avant toute promotion en production.

## Saisie et tarifs

L’administrateur choisit un objectif de projet en euros ou en heures, puis précise séparément le travail restant. Celui-ci peut être son estimation en euros, son estimation en heures, ou la somme des estimations des prestataires affectés. Ces méthodes sont exclusives. Passer des euros aux heures préremplit l’équivalent au tarif sélectionné ; les heures sont stockées à la minute. Toute conversion affichée est indicative, arrondie à la minute.

Le tarif du travail futur provient de la fiche client : à distance ou sur site, explicitement choisi pour le projet. Un tarif sur site vide reprend le tarif standard, selon la règle déjà utilisée par SumaTime. Le contrat ne demande plus de saisir un second tarif. Modifier un tarif client agit sur les futures valorisations en heures, jamais sur les tarifs enregistrés avec les prestations passées. Une estimation saisie en euros reste un montant, indépendamment du tarif futur.

Le support mensuel se définit également en euros ou en heures. Une estimation de zéro signifie explicitement aucun travail futur. Une valeur manquante reste inconnue ; en mode euros uniquement, l’historique de trois mois complets peut servir de référence quand les conditions de fiabilité sont réunies.

## Consommé et reprise

Un nouveau projet dont le début envisagé est strictement postérieur à la date de reprise du contrat démarre avec une reprise de zéro, calculée depuis ses prestations. Le formulaire ne demande pas de montant historique ; le serveur applique également cette règle. Revenir à une date antérieure ou égale à la reprise rend les options historiques disponibles avant création.

Cette initialisation ne s’applique jamais à une modification de projet existant. Déplacer son début envisagé ne remet à zéro ni son montant de reprise, ni une reprise inconnue, ni ses prestations. Les heures réalisées depuis son démarrage alimentent le consommé même si le projet est postérieur à la reprise du contrat.

Les prestations enregistrées avant le début envisagé restent comptabilisées. Un avertissement et un repère sur leur date permettent de les identifier. L’administrateur voit les écarts de son projet ; le prestataire est averti uniquement pour ses propres prestations. Une prestation future n’est pas assimilée à du temps déjà réalisé.

Le consommé du contrat reste le solde de reprise plus les prestations depuis la date de reprise. La ventilation des anciens travaux dans les projets ne modifie pas une deuxième fois ce solde.

Pour le projet, deux politiques sont possibles :

- Calculer l’historique depuis les prestations rattachées, avec leurs tarifs historiques.
- Saisir un montant total de reprise qui couvre aussi les prestations historiques rattachées. Ce total n’est jamais additionné à leur valorisation. Un total inférieur aux prestations connues déclenche une vérification.

Le tableau de bord distingue avant et depuis la reprise, heures et montants, budget disponible et travail restant estimé. Le montant de reprise manuel n’invente pas d’heures historiques : seules les heures réellement enregistrées sont affichées. Les prestations non encore rattachées à un projet ne peuvent pas alimenter son consommé.

Une prestation future n’alimente pas le réalisé avant sa date. Un tarif historique absent rend le consommé partiel et le signale. Les anciennes reprises non nulles ou inconnues sont préservées comme reprises manuelles lors de la migration ; les reprises égales à zéro passent au calcul par prestations. Les valeurs d’origine sont conservées.

Le travail restant est une estimation à la date de révision. Les prestations suivantes ajustent cette estimation. Un rattachement de prestations antérieures à la reprise n’épuise pas l’estimation financière ou horaire manuelle du travail futur. Le reclassement reste tracé et invite à vérifier l’estimation. Les contributions individuelles gardent leurs références de révision en heures.

## Projection

Prévision complète = consommé du contrat + support futur + travail restant des projets. Les projets prévus comptent avant leur première prestation ; leurs dates répartissent leur travail futur dans le graphique.

Si un élément manque, la projection connue reste visible et tracée. Les éléments manquants sont nommés. Le budget restant affiché est alors le budget restant **avant les éléments non estimés**, et non une disponibilité garantie. Pour une projection complète, les libellés distinguent le budget consommé prévu et le budget restant prévu à l’échéance. Une donnée inconnue n’est jamais présentée comme zéro ou comme une prévision complète.

Le repère de gestion global est retiré des paramètres, du graphique et des alertes. Les alertes de dépassement se basent sur le plafond du contrat et les budgets de projet. Les anciennes valeurs du repère restent conservées en base pour préserver l’historique ; elles ne sont plus utilisées. Les plafonds et périodes saisis par le responsable sont conservés. Une correction de montant métier requiert sa confirmation ; la mise à jour ne remplace aucun montant réel par un exemple.

## Prestataire et confidentialité

Le responsable peut saisir un quota individuel en heures ou le faire convertir depuis un budget au tarif client sélectionné, à la minute inférieure. Seul le quota en heures est conservé dans l’affectation communiquée au prestataire. Aucun montant ni tarif commercial ne lui est envoyé.

La vue individuelle présente objectif, heures réalisées, quota disponible, travail restant et prévision. Un dépassement de quota reste visible avec un solde négatif lisible. L’API du détail des prestations utilise aussi une liste explicite de champs autorisés ; les tarifs et montants sont réservés aux administrateurs. Les accès restent liés à l’affectation active et l’éventuelle synthèse d’équipe reste anonyme.

## Recette reproductible

Les tests utilisent des bases en mémoire ou temporaires, et le mock GLPI existant. Aucun test ne nécessite de modification de la production.

- `node --import=tsx --test tests/*.test.mjs`
- `node tests/run-budgets.mjs`
- `node tests/run-api.mjs`
- `node tests/run-export-reconciliation.mjs`
- `node tests/run-bulk-billing.mjs`
- `node tests/run-provider.mjs`
- TypeScript, lint ciblé, compilation et `git diff --check`.

Vérifier la conservation de tous les champs existants sur une copie de la base avant migration, puis l’intégrité et les clés étrangères. Recette visuelle : contrat et reprise projet avec données copiées, conversion euros/heures, consultation des prestations, vue prestataire à 390 × 844 et recalcul immédiat après une prestation fictive enregistrée dans la copie isolée.
