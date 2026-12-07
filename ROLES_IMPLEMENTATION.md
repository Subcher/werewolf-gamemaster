# État d'implémentation des rôles

Ce fichier recense tous les rôles présents dans le projet et indique leur état d'implémentation actuel (pré-rempli d'après les logs et nos échanges). Tu peux cocher/décocher les cases pour mettre à jour le statut.

Légende :
- [x] : Implémenté
- [ ] : Non implémenté

> Remarque : les commentaires indiquent les problèmes connus ou les actions à faire.

## Rôles

- [ ] Ancien — ✅ (Non testé récemment)
- [ ] Ange — ❌
- [ ] Assassin — ❌
- [ ] Avocat — ❌
- [x] Chasseur — ✅
- [ ] Chien-Loup — ❌
- [ ] Citoyen — ❌
- [x] Cupidon — ✅
- [x] Détective — ✅
- [x] Enfant Sauvage — ✅
- [ ] Idiot Du Village — ❌
- [ ] Infect Père Des Loups — ❌
- [ ] Loup-Garou Amnésique — ❌
- [x] Loup-Garou Blanc — ✅
- [ ] Loup-Garou Déloyal — ❌
- [ ] Loup-Garou Grimeur — ❌
- [x] Loup-Garou ✅
- [ ] Loup-Garou Hurleur — ❌
- [x] Montreur d'Ours — ✅
- [x] Petite Fille — ✅
- [ ] Pyromane — ❌
- [x] Renard — ✅
- [ ] Rival — ❌
- [ ] Salvateur — ✅
- [ ] Servant Dévoué — ❌
- [x] Soeur — ✅
- [x] Sorcière — ✅
- [ ] Vilain Petit Loup — ❌
- [ ] Villageois — ❌
- [ ] Voleur — ❌
- [x] Voyante — ✅


## Notes & prochaines étapes suggérées

- Corriger la gestion des sélections partagées entre rôles : centraliser l'état des sélections par tour et réinitialiser après chaque action (surtout entre Détective et Voyante, et Salvateur). Voir `app.js` pour les traces de logs.
- Pour le `Renard` : reprendre l'implémentation inspirée du `Detective` mais permettant 3 sélections, ajouter une mise en forme visuelle (halo blanc) quand une carte est sélectionnée pour le debug.
- Implémenter ou désactiver clairement les rôles non utilisés pour simplifier le flux (ex : masquer Renard si désactivé).
- Ajouter une colonne "Nombre de cibles requises" (0/1/2/3) dans la configuration des rôles (tu en avais parlé) pour valider les sélections automatiquement.

Si tu veux, je peux :
- Mettre à jour automatiquement les cases à cocher selon l'état réel du code (nécessite un parsing plus fin), ou
- Générer une version imprimable plus jolie, ou
- Ouvrir une PR ou créer des issues détaillant chaque bug à corriger.


---
*Fichier généré automatiquement par l'assistant — modifie les statuts directement dans ce fichier.*
