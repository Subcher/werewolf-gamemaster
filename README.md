# Maître du Jeu — Loup-Garou

Application web pour animer une partie de Loups-Garous. Elle a été pensée pour le téléphone du Maître du Jeu (MJ).

L'application distribue les rôles, appelle chaque rôle dans le bon ordre la nuit et applique les effets : morts, protections, potions, couple, infection… Elle gère aussi le jour (Maire, vote) et annonce la victoire. Le MJ n'a plus qu'à raconter.

## Fonctionnalités

- **Joueurs** : ajout, suppression, ordre autour de la table (glisser ⇅). Cet ordre sert au Montreur d'Ours.
- **Rôles** : 31 rôles répartis entre Village, Loups-Garous et Solitaires. Un compteur vérifie que le nombre de rôles correspond au nombre de joueurs.
- **Partie** :
  - les joueurs sont disposés en cercle et on choisit une cible en touchant un joueur ;
  - le grand bouton en bas valide l'étape ;
  - **↶ Annuler** revient sur la dernière action (en cas d'erreur de doigt) ;
  - toucher un joueur hors sélection ouvre sa fiche : rôle, amoureux, état, et boutons Tuer / Ressusciter si le MJ doit corriger ;
  - l'ambiance change entre la nuit et le jour ;
  - un journal de la partie garde tout l'historique.
- **Sauvegarde automatique** dans le navigateur (localStorage). Si on recharge la page ou ferme l'onglet, la partie reprend à la même étape.
- **Réglages** : Villageois-Villageois ou Simple Villageois, Voyante bavarde, import / export JSON des joueurs et des rôles.

## Lancer l'application

Prérequis : [Node.js](https://nodejs.org/).

```bash
npm install
npm start
```

Le terminal affiche les adresses :

```
Sur ce PC     : http://localhost:3000
Sur le réseau : http://192.168.1.10:3000
```

Pour jouer sur téléphone, connecte-le au **même Wi-Fi** que le PC et ouvre l'adresse « Sur le réseau ».

Si la page ne charge pas sur le téléphone, c'est souvent le pare-feu Windows (surtout si le réseau est en « Public »). Deux solutions :
- clique sur « Autoriser » quand Windows le demande pour Node.js ;
- ou ouvre le port dans un PowerShell administrateur :

```powershell
New-NetFirewallRule -DisplayName "Loup-Garou 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Any
```

Pour utiliser un autre port : `PORT=8080 npm start` (bash) ou `$env:PORT=8080; npm start` (PowerShell).

> La sauvegarde est propre à chaque appareil et navigateur : la partie enregistrée sur le téléphone n'est pas celle du PC.

## Déroulement d'une partie

1. **Joueurs** : ajoute les prénoms dans l'ordre autour de la table.
2. **Rôles** : choisis autant de rôles qu'il y a de joueurs.
3. **Partie** : « Distribuer les rôles » les tire au hasard. Montre ensuite sa carte à chaque joueur.
4. Suis les étapes. Les joueurs qui se réveillent sont entourés en jaune, la cible du moment (victime des loups, par exemple) en rouge.

Ordre des réveils :
- **Nuit 1 uniquement** : Villageois-Villageois, Cupidon, Rival, Enfant Sauvage, Chien-Loup.
- **Nuit 2 uniquement** : Voleur.
- **Chaque nuit** : Sœurs, Salvateur, Détective, Voyante, Renard, Loups-Garous, Infect Père des Loups, Sorcière, Loup-Garou Blanc (une nuit sur deux), Assassin, Servant Dévoué, Pyromane, Loup-Garou Hurleur, Loup-Garou Déloyal.
- **À l'aube** : annonce des morts et grognement du Montreur d'Ours.
- **Le jour** : Chasseur ou succession du Maire si besoin, élection du Maire, puis vote (avec Avocat, Citoyen, Idiot du Village, Ange).

## Rôles

| Camp | Rôles |
|---|---|
| Village | Villageois, Cupidon, Rival, Enfant Sauvage, Sœurs, Salvateur, Détective, Voyante, Renard, Petite Fille, Sorcière, Servant Dévoué, Montreur d'Ours, Voleur, Ancien, Avocat, Citoyen, Chasseur, Idiot du Village |
| Loups-Garous | Loup-Garou, Infect Père des Loups, Loup-Garou Blanc, Loup-Garou Hurleur, Loup-Garou Déloyal, Loup-Garou Grimeur, Chien-Loup, Loup-Garou Amnésique, Vilain Petit Loup |
| Solitaires | Ange, Assassin, Pyromane |

La règle de chaque rôle est rappelée dans la page **Rôles** et sur la fiche du joueur.

Deux rôles n'ont pas de règle officielle. L'application leur donne ces règles maison :
- **Loup-Garou Amnésique** : il se croit Villageois et ne se réveille pas avec les Loups, mais il est vu comme Loup et gagne avec eux. Il retrouve la mémoire, et se réveille ensuite avec les Loups, dans deux cas : les Loups l'attaquent (il survit), ou il est le dernier Loup en vie.
- **Vilain Petit Loup** : un louveteau qui se réveille avec les Loups. S'il meurt, les Loups sont enragés et dévorent 2 victimes la nuit suivante.

## Développement

- HTML, CSS et JavaScript sans framework : `index.html`, `styles.css`, `app.js` (moteur de partie et rendu), `nav.js` (onglets).
- `index.js` : petit serveur Express qui sert les fichiers statiques.
- `npm test` lance `tools/selftest.js`. Ce script joue plusieurs parties scriptées avec un faux DOM et recharge l'application en cours de route pour vérifier la sauvegarde.

## Crédits

- Illustrations des rôles : **Electrotinette** — <https://electrotinette.artstation.com/>. Les images restent la propriété de l'artiste.
- Glisser-déposer : [SortableJS](https://github.com/SortableJS/Sortable).
- Inspiré du jeu *Les Loups-Garous de Thiercelieux* (Philippe des Pallières et Hervé Marly).
