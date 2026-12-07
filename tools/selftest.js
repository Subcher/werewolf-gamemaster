// Auto-test du moteur de partie : `npm test`. Charge app.js avec un faux DOM, joue deux parties scriptées
// et recharge l'app en cours de route pour vérifier la reprise depuis le localStorage.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// Faux DOM : tout accès renvoie un objet inerte, les rendus deviennent des no-op.
const fake = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'value' ? 'All' : fake),
    apply: () => fake,
    set: () => true
});
let clock = 0; // horloge factice : chaque action a lieu 1 s plus tard (anti double-tap)
const store = {};
const localStorage = {getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }};
const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function boot() { // nouvelle instance de l'app = rechargement de la page
    const ctx = vm.createContext({
        Date: {now: () => (clock += 1000)}, localStorage,
        document: fake, window: {}, requestAnimationFrame: () => {}, setTimeout: () => {},
        confirm: () => true, URL: fake, Blob: fake, console
    });
    return vm.runInContext(src + '\n;({players, ROLES, onMain, onPlayerTap, distributeRoles, undo, get game(){return game}})', ctx);
}
let app = boot();

function setup(seats) {
    app.players.length = 0;
    app.ROLES.forEach(r => { r.count = 0; });
    seats.forEach(([name, role]) => {
        app.players.push({id: name, name});
        app.ROLES.find(r => r.id === role).count++;
    });
    app.distributeRoles();
    seats.forEach(([name, role]) => { app.players.find(p => p.id === name).role = role; }); // tirage déterministe
}
const P = id => app.players.find(p => p.id === id);
const step = () => app.game.step;
function play(title, ...picks) {
    assert.strictEqual(step().title, title, `attendu « ${title} », obtenu « ${step().title} »`);
    picks.forEach(id => app.onPlayerTap(id));
    app.onMain();
}
function next(title) { // Suivant sur une étape d'info ou un résultat
    if (title) assert.strictEqual(step().title, title);
    app.onMain();
}

// ----- Partie 1 : couple, Salvateur, Détective, Enfant Sauvage, Sorcière, Chasseur, Maire -----
setup([['A', 'Cupidon'], ['B', 'Loup-Garou'], ['C', 'Chasseur'], ['D', 'Sorcière'],
    ['E', 'Salvateur'], ['F', 'Loup-Garou'], ['G', 'Enfant Sauvage'], ['H', 'Détective']]);
next("Le village s'endort");
play('Cupidon', 'C', 'D');
assert.strictEqual(P('C').lover, 'D');
play('Enfant Sauvage', 'H');
play('Salvateur', 'D');
play('Détective', 'B', 'G');
assert.ok(app.game.result.includes('👍'), 'Enfant Sauvage vu comme Loup');
app = boot();
assert.ok(step().title === 'Détective' && app.game.result.includes('👍'), 'rechargement : résultat du Détective toujours affiché');
next();
play('Loups-Garous', 'D');
play('Sorcière'); // ne rien faire
next('Le village se réveille');
assert.ok(!P('D').dead, 'D protégée par le Salvateur');
play('Élection du Maire', 'C');
play('Vote du village', 'H');
assert.ok(P('H').dead && P('G').transformed, "l'Enfant devient Loup quand son modèle meurt");
next();
next("Le village s'endort");
assert.strictEqual(step().title, 'Salvateur');
app.onPlayerTap('D');
assert.strictEqual(app.game.sel.length, 0, 'pas deux nuits de suite la même personne');
play('Salvateur', 'E');
assert.ok(step().who.includes('G'), "l'Enfant transformé se réveille avec les Loups"); // Détective mort : étape sautée
app.onPlayerTap('C');
app = boot();
assert.ok(step().title === 'Loups-Garous' && app.game.sel[0] === 'C', 'rechargement : sélection en cours conservée');
app.onMain();
play('Sorcière', 'B');
assert.strictEqual(step().title, 'Le village se réveille');
assert.ok(P('C').dead && P('D').dead && P('B').dead, 'C tué, D morte de chagrin, B empoisonné');
app = boot();
assert.ok(step().title === 'Le village se réveille' && P('D').dead && P('C').lover === 'D', "rechargement à l'aube : morts et couple conservés");
next();
play('Nouveau Maire', 'A');
play('Chasseur', 'F');
next();
assert.ok(P('F').dead && P('A').mayor);
play('Vote du village', 'G');
next();
assert.ok(app.game.over && step().title.includes('Village'), 'victoire du Village');
app = boot();
assert.ok(app.game.over && step().title.includes('Village'), 'rechargement : écran de victoire');

// ----- Partie 2 : Renard, Grimeur, Montreur d'Ours, Voleur -----
setup([['M', "Montreur d'Ours"], ['X', 'Loup-Garou Grimeur'], ['Y', 'Villageois'],
    ['Z', 'Enfant Sauvage'], ['W', 'Renard'], ['V', 'Voleur']]);
next("Le village s'endort");
play('Enfant Sauvage', 'Y');
play('Renard', 'X', 'Y', 'Z');
assert.ok(app.game.result.includes('<div class="big">1</div>'), 'Grimeur vu Village, Enfant vu Loup');
next();
play('Loups-Garous', 'Y');
assert.strictEqual(step().title, 'Le village se réveille');
assert.ok(P('Y').dead && P('Z').transformed);
assert.ok(step().text.includes('Pas de grognement'), 'voisins de M : V et X (Grimeur) → pas de grognement');
next();
play('Élection du Maire');
play('Vote du village');
next("Le village s'endort");
play('Voleur', 'M');
assert.strictEqual(P('V').role, "Montreur d'Ours");
assert.strictEqual(P('M').role, 'Villageois');
next();
play('Renard', 'M', 'X', 'Z');
next();
play('Loups-Garous', 'W');
assert.strictEqual(step().title, 'Le village se réveille');
assert.ok(step().text.includes('GROGNEMENT'), 'V (nouveau Montreur) voisin de Z (Enfant transformé)');
assert.ok(!app.game.over);
app = boot();
assert.ok(step().text.includes('GROGNEMENT') && P('V').role === "Montreur d'Ours", "rechargement : annonce de l'aube et vol conservés");
next();
assert.strictEqual(step().title, 'Vote du village');

// ----- Partie 3 : Loup-Garou Amnésique, Vilain Petit Loup, Annuler -----
setup([['L', 'Loup-Garou'], ['K', 'Vilain Petit Loup'], ['Q', 'Loup-Garou Amnésique'], ['S', 'Sorcière'],
    ['V', 'Villageois'], ['U', 'Villageois'], ['O', 'Voyante']]);
next("Le village s'endort");
play('Voyante', 'Q');
next();
assert.ok(!step().who.includes('Q'), "l'Amnésique ne se réveille pas avec les Loups");
play('Loups-Garous', 'Q');
play('Sorcière');
assert.ok(!P('Q').dead && P('Q').remembered && step().text.includes('MJ seulement'), "l'Amnésique attaqué survit et retrouve la mémoire");
next('Le village se réveille');
play('Élection du Maire');
play('Vote du village', 'K');
assert.ok(P('K').dead);
app.undo();
assert.ok(!P('K').dead && step().title === 'Vote du village' && app.game.sel[0] === 'K', 'Annuler : retour avant le vote, sélection gardée');
app.onMain();
next();
next("Le village s'endort");
play('Voyante', 'L');
next();
assert.ok(step().who.includes('Q') && step().pick === 2, 'Amnésique réveillé, Loups enragés : 2 victimes');
play('Loups-Garous', 'V', 'U');
app = boot();
assert.ok(step().title === 'Sorcière' && step().mark.length === 2, 'rechargement : la Sorcière voit les 2 victimes');
play('Sorcière');
assert.ok(P('V').dead && P('U').dead && !app.game.over);

console.log('selftest OK');
