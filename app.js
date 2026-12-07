// Maître du Jeu — Loup-Garou : joueurs, rôles et déroulement de la partie (pensé pour mobile).
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- Rôles ----------
const R = (id, camp, desc, extra = {}) => ({id, camp, desc, max: 1, unit: 1, count: 0, ...extra, img: `images/${extra.img || id}.webp`});
const ROLES = [
    R('Villageois', 'Village', "Nuit 1 : selon le MJ, Villageois-Villageois (peut révéler son rôle dès le début) ou Simple Villageois (ne fait que voter).", {max: 2}),
    R('Cupidon', 'Village', "Nuit 1 : forme le couple et gagne avec eux ; si le couple meurt, gagne avec le village. Avec le Rival, il se met lui-même en couple."),
    R('Rival', 'Village', "Le MJ lui désigne Cupidon. Gagne avec le village ; si Cupidon meurt du vote, il devient l'autre amoureux.", {requires: 'Cupidon'}),
    R('Enfant Sauvage', 'Village', "Nuit 1 : choisit un modèle ; si le modèle meurt, il devient Loup-Garou. Vu comme Loup par les rôles à information."),
    R('Soeur', 'Village', "Chaque nuit : les Sœurs se réveillent et peuvent communiquer (selon le MJ).", {unit: 2, max: 2}),
    R('Salvateur', 'Village', "Chaque nuit : une personne ne peut pas mourir. Pas deux fois d'affilée la même, peut se choisir."),
    R('Détective', 'Village', "Chaque nuit : compare le camp de 2 joueurs (👍 même camp, 👎 sinon)."),
    R('Voyante', 'Village', "Chaque nuit : voit la carte d'un joueur."),
    R('Renard', 'Village', "Chaque nuit : flaire 3 personnes, le MJ donne le nombre de loups."),
    R('Petite Fille', 'Village', "Pendant le tour des Loups uniquement, peut discrètement ouvrir les yeux."),
    R('Sorcière', 'Village', "Chaque nuit : voit la victime des loups ; potion de vie, potion de mort, ou rien."),
    R('Servant Dévoué', 'Village', "Le MJ lui désigne la victime de l'Assassin : il peut mourir à sa place.", {requires: 'Assassin'}),
    R("Montreur d'Ours", 'Village', "À l'aube : grognement si un Loup est à sa gauche ou à sa droite (sans compter les morts).", {img: 'Montreur dOurs'}),
    R('Voleur', 'Village', "Nuit 2 : échange sa carte avec un joueur, qui devient Simple Villageois."),
    R('Ancien', 'Village', "S'il est tué par les Loups, il ne meurt pas et révèle son rôle à l'aube."),
    R('Avocat', 'Village', "Si seulement 2 personnes sont votées, il choisit qui meurt et se révèle."),
    R('Citoyen', 'Village', "Peut annuler un vote, et se révèle au village."),
    R('Chasseur', 'Village', "À sa mort, il peut tuer n'importe qui."),
    R('Idiot Du Village', 'Village', "S'il est voté, il révèle son rôle et ne meurt pas."),
    R('Loup-Garou', 'Loup', "Chaque nuit : les loups désignent une victime.", {max: 3}),
    R('Infect Père des Loups', 'Loup', "Une fois par partie : infecte la victime des loups, qui devient Loup-Garou."),
    R('Loup-Garou Blanc', 'Loup', "Vote avec les loups ; une nuit sur deux, peut tuer seul. Doit gagner seul."),
    R('Loup-Garou Hurleur', 'Loup', "Une fois par partie : hurle, le Montreur d'Ours grogne automatiquement.", {requires: "Montreur d'Ours"}),
    R('Loup-Garou Déloyal', 'Loup', "Chaque nuit : bâillonne une personne pour la journée (une seule fois par personne)."),
    R('Loup-Garou Grimeur', 'Loup', "Loup-Garou vu comme Village par les rôles à information."),
    R('Chien-Loup', 'Loup', "Nuit 1 : choisit Chien (Village) ou Loup. Vu à l'inverse par les rôles à information."),
    R('Loup-Garou Amnésique', 'Loup', "Se croit Villageois et ne se réveille pas avec les Loups. Retrouve la mémoire (et les rejoint) si les Loups l'attaquent — il survit — ou s'il est le dernier Loup en vie. Vu comme Loup."),
    R('Vilain Petit Loup', 'Loup', "Se réveille avec les Loups-Garous. S'il meurt, les Loups sont enragés : ils dévorent 2 victimes la nuit suivante."),
    R('Ange', 'Solitaire', "Gagne s'il meurt au vote du jour 1, sinon devient Simple Villageois."),
    R('Assassin', 'Solitaire', "Chaque nuit : désigne une personne à tuer. Doit gagner seul."),
    R('Pyromane', 'Solitaire', "Chaque nuit : huile 2 personnes, ou craque son allumette (une fois) pour tuer tous les huilés. Doit gagner seul.")
];
const roleDef = id => ROLES.find(r => r.id === id);
const totalRoles = () => ROLES.reduce((s, r) => s + r.count, 0);

// ---------- État ----------
const players = []; // {id, name, role, dead, lover, mayor, ...}
const options = {villageType: 'simple', voyanteBavarde: false};
let game = null;    // null = pas de partie en cours
let lockUntil = 0;  // anti double-tap sur le bouton principal

const byId = id => players.find(p => p.id === id);
const alive = () => players.filter(p => !p.dead);
const aliveRole = id => players.find(p => !p.dead && p.role === id);
const N = p => `<b>${esc(p.name)}</b>`;
const names = list => list.map(N).join(', ');
const plain = list => list.map(p => p.name).join(', ');
const ids = list => list.map(p => p.id);
const CHAGRIN = "chagrin d'amour";
const AMN = 'Loup-Garou Amnésique';

// Équipe qui se réveille avec les loups
function isWolf(p) {
    if (p.role === 'Chien-Loup') return p.chien === 'loup';
    if (p.role === AMN) return !!p.remembered;
    return roleDef(p.role).camp === 'Loup' || !!p.infected || (p.role === 'Enfant Sauvage' && !!p.transformed);
}

// Camp vu par les rôles à information (Détective, Renard, Montreur d'Ours)
function seenCamp(p) {
    if (p.role === 'Enfant Sauvage') return 'Loup';
    if (p.role === 'Chien-Loup') return p.chien === 'loup' ? 'Village' : 'Loup';
    if (p.role === 'Loup-Garou Grimeur') return 'Village';
    if (p.infected) return 'Loup';
    return roleDef(p.role).camp;
}

function when() {
    if (!game || game.night === 0) return 'Début';
    return game.phase === 'night' ? `Nuit ${game.night}` : `Jour ${game.day}`;
}

function log(msg) {
    game.log.unshift([when(), msg]);
}

// ---------- Morts ----------
// Étape prioritaire liée à un joueur (pas de vérification de victoire avant). `key` sert à la sauvegarde.
const urgentStep = (name, id) => Object.assign(() => STEPS[name](byId(id)), {urgent: true, key: [name, id]});

function kill(p, cause, dead) {
    if (!p || p.dead) return;
    p.dead = true;
    p.cause = cause;
    dead.push(p);
    log(`💀 ${p.name} (${p.role}) meurt — ${cause}`);
    for (const e of players) {
        if (e.role === 'Enfant Sauvage' && !e.dead && !e.transformed && e.modelId === p.id) {
            e.transformed = true;
            log(`🐺 ${e.name} (Enfant Sauvage) devient Loup-Garou : son modèle est mort`);
        }
    }
    if (p.role === 'Cupidon' && cause === 'vote' && p.lover) {
        const rival = aliveRole('Rival'), partner = byId(p.lover);
        if (rival && !partner.dead) {
            partner.lover = rival.id;
            rival.lover = partner.id;
            p.lover = null;
            log(`❤ ${rival.name} (Rival) devient l'amoureux de ${partner.name}`);
        }
    }
    if (p.lover) kill(byId(p.lover), CHAGRIN, dead);
    if (p.role === 'Vilain Petit Loup') game.rage = true;
    if (p.role === 'Chasseur') game.queue.unshift(urgentStep('stChasseur', p.id));
    if (p.mayor) {
        p.mayor = false;
        game.queue.unshift(urgentStep('stSuccessor', p.id));
    }
}

const deathsText = dead => dead.map(p => `💀 ${N(p)} — ${esc(p.role)}${p.cause === CHAGRIN ? ` (${CHAGRIN})` : ''}`).join('<br>');

// ---------- Étapes ----------
// Une étape : {title, text, who, mark, pick, min, can(p), ok(sel), buttons:[{label, run}], none, okLabel}
// ok/run peuvent renvoyer un texte de résultat à montrer au MJ avant de passer à la suite.

function stSleep() {
    return {
        title: "Le village s'endort",
        text: game.night ? `Fin du jour ${game.day}.` : 'Rôles distribués. Appuyez sur Suivant pour commencer la Nuit 1.',
        ok: startNight
    };
}

function startNight() {
    Object.assign(game, {
        phase: 'night', night: game.night + 1, protectedId: null, victimId: null, victim2Id: null, infectNow: false, savedId: null,
        rageNow: !!game.rage, rage: false, deathTarget: null, lgbTarget: null, assassinTarget: null, matchNow: false, howlNow: false, gagId: null
    });
    log("🌙 Le village s'endort");
    const am = aliveRole(AMN);
    if (am && !am.remembered && !alive().some(isWolf)) {
        am.remembered = true;
        log(`🧠 ${am.name} (Loup-Garou Amnésique) est le dernier Loup : il retrouve la mémoire`);
    }
    game.queue.push(
        ...(game.night === 1 ? [stVillageois, stCupidon, stRival, stEnfant, stChien] : []),
        ...(game.night === 2 ? [stVoleur] : []),
        stSoeurs, stSalvateur, stDetective, stVoyante, stRenard, stLoups, stInfect, stSorciere,
        stLoupBlanc, stAssassin, stServant, stPyromane, stHurleur, stDeloyal, stDawn
    );
}

function stVillageois() {
    const v = alive().filter(p => p.role === 'Villageois');
    if (!v.length || options.villageType !== 'vv') return null;
    return {title: 'Villageois-Villageois', who: ids(v), text: `${names(v)} peut révéler son rôle au village dès le début de la partie.`};
}

function link(a, b) {
    a.lover = b.id;
    b.lover = a.id;
    log(`❤ Couple : ${a.name} et ${b.name}`);
}

function stCupidon() {
    const c = aliveRole('Cupidon');
    if (!c) return null;
    if (aliveRole('Rival')) {
        return {
            title: 'Cupidon', who: [c.id], text: `${N(c)} choisit la personne avec qui il/elle se met en couple.`, pick: 1,
            can: p => p.id !== c.id || 'Cupidon est déjà dans le couple.',
            ok: ([x]) => link(c, x)
        };
    }
    return {title: 'Cupidon', who: [c.id], text: `${N(c)} désigne les 2 amoureux.`, pick: 2, ok: ([a, b]) => link(a, b)};
}

function stRival() {
    const r = aliveRole('Rival'), c = players.find(p => p.role === 'Cupidon');
    if (!r || !c) return null;
    return {title: 'Rival', who: [r.id], text: `Le MJ désigne Cupidon au Rival (${N(r)}) : c'est ${N(c)}.`};
}

function stEnfant() {
    const e = aliveRole('Enfant Sauvage');
    if (!e) return null;
    return {
        title: 'Enfant Sauvage', who: [e.id], text: `${N(e)} choisit son modèle.`, pick: 1,
        can: p => p.id !== e.id || "L'Enfant Sauvage ne peut pas se choisir.",
        ok: ([x]) => {
            e.modelId = x.id;
            log(`Enfant Sauvage : ${e.name} choisit ${x.name} comme modèle`);
        }
    };
}

function stChien() {
    const c = aliveRole('Chien-Loup');
    if (!c) return null;
    const choose = side => () => {
        c.chien = side;
        log(`Chien-Loup : ${c.name} choisit ${side === 'loup' ? 'Loup-Garou' : 'Chien (Village)'}`);
    };
    return {
        title: 'Chien-Loup', who: [c.id], text: `${N(c)} choisit son camp.`,
        buttons: [{label: '🐕 Chien (Village)', run: choose('village')}, {label: '🐺 Loup-Garou', run: choose('loup')}]
    };
}

function stVoleur() {
    const v = aliveRole('Voleur');
    if (!v) return null;
    return {
        title: 'Voleur', who: [v.id], text: `${N(v)} peut échanger sa carte avec un joueur (qui devient Simple Villageois).`,
        pick: 1, min: 0, none: 'Ne rien voler', okLabel: 'Voler',
        can: p => p.id !== v.id || 'Le Voleur ne peut pas se choisir.',
        ok: ([x]) => {
            if (!x) return log('Voleur : ne vole personne');
            const stolen = x.role;
            for (const k of ['modelId', 'transformed', 'chien', 'remembered', 'told']) {
                if (k in x) {
                    v[k] = x[k];
                    delete x[k];
                }
            }
            v.role = stolen;
            x.role = 'Villageois';
            log(`Voleur : ${v.name} vole la carte de ${x.name} et devient ${stolen} ; ${x.name} devient Simple Villageois`);
            return `${N(v)} devient <b>${esc(stolen)}</b>.<br>${N(x)} devient Simple Villageois.`;
        }
    };
}

function stSoeurs() {
    const s = alive().filter(p => p.role === 'Soeur');
    if (!s.length) return null;
    return {title: 'Sœurs', who: ids(s), text: `Les Sœurs (${names(s)}) se réveillent et peuvent communiquer (selon le MJ).`};
}

function stSalvateur() {
    const s = aliveRole('Salvateur');
    if (!s) return null;
    const last = byId(game.lastProtected);
    return {
        title: 'Salvateur', who: [s.id], pick: 1,
        text: `${N(s)} choisit une personne qui ne peut pas mourir cette nuit (peut se choisir).` + (last ? `<br>Interdit : ${N(last)} (protégé(e) la nuit dernière).` : ''),
        can: p => p.id !== game.lastProtected || 'Pas deux nuits de suite la même personne.',
        ok: ([x]) => {
            game.protectedId = game.lastProtected = x.id;
            log(`🛡 Le Salvateur protège ${x.name}`);
        }
    };
}

function stDetective() {
    const d = aliveRole('Détective');
    if (!d) return null;
    return {
        title: 'Détective', who: [d.id], text: `${N(d)} compare le camp de 2 joueurs.`, pick: 2,
        can: p => p.id !== d.id || 'Le Détective ne peut pas se choisir.',
        ok: ([a, b]) => {
            const same = seenCamp(a) === seenCamp(b);
            log(`Détective : ${a.name} / ${b.name} → ${same ? 'même camp' : 'camps différents'}`);
            return `<div class="big">${same ? '👍' : '👎'}</div>${same ? 'Même camp' : 'Camps différents'}<br><small>${N(a)} : ${seenCamp(a)} · ${N(b)} : ${seenCamp(b)}</small>`;
        }
    };
}

function stVoyante() {
    const v = aliveRole('Voyante');
    if (!v) return null;
    return {
        title: 'Voyante', who: [v.id], text: `${N(v)} choisit une carte à voir.`, pick: 1,
        can: p => p.id !== v.id || 'La Voyante ne peut pas se choisir.',
        ok: ([x]) => {
            log(`Voyante : voit la carte de ${x.name} (${x.role})`);
            return `<img class="reveal" src="${esc(roleDef(x.role).img)}" alt=""><br>${N(x)} est <b>${esc(x.role)}</b>` +
                (options.voyanteBavarde ? '<br>📢 Voyante bavarde : à annoncer au village.' : '');
        }
    };
}

function stRenard() {
    const r = aliveRole('Renard');
    if (!r) return null;
    return {
        title: 'Renard', who: [r.id], text: `${N(r)} flaire 3 personnes.`, pick: 3,
        can: p => p.id !== r.id || 'Le Renard ne peut pas se choisir.',
        ok: sel => {
            const n = sel.filter(p => seenCamp(p) === 'Loup').length;
            log(`Renard : ${plain(sel)} → ${n} loup(s)`);
            return `<div class="big">${n}</div>loup${n > 1 ? 's' : ''} parmi ${names(sel)}`;
        }
    };
}

function stLoups() {
    const w = alive().filter(isWolf);
    if (!w.length) return null;
    const pf = aliveRole('Petite Fille'), n = game.rageNow ? 2 : 1, woke = w.filter(p => p.role === AMN && !p.told);
    return {
        title: 'Loups-Garous', who: ids(w), pick: n, min: 0, none: "Pas d'attaque", okLabel: 'Attaquer',
        text: `Les Loups-Garous (${names(w)}) désignent ${n > 1 ? '<b>2 victimes</b> (le Vilain Petit Loup est mort : ils sont enragés)' : 'une victime'}.` +
            (woke.length ? `<br>🧠 ${names(woke)} (Amnésique) a retrouvé la mémoire : le MJ le réveille avec les Loups.` : '') +
            (pf ? `<br>👧 Petite Fille (${N(pf)}) : peut discrètement ouvrir les yeux.` : ''),
        ok: sel => {
            woke.forEach(p => { p.told = true; });
            [game.victimId, game.victim2Id] = [sel[0] ? sel[0].id : null, sel[1] ? sel[1].id : null];
            log(sel.length ? `🐺 Les Loups attaquent ${plain(sel)}` : "🐺 Les Loups n'attaquent personne");
        }
    };
}

function stInfect() {
    const ip = aliveRole('Infect Père des Loups'), v = byId(game.victimId);
    if (!ip || !v || game.infectUsed) return null;
    return {
        title: 'Infect Père des Loups', who: [ip.id], mark: [v.id],
        text: `Infecter ${N(v)} ? (une fois par partie — si oui, le MJ tape la tête de ${N(v)})`,
        buttons: [
            {
                label: '🦠 Infecter', run: () => {
                    game.infectUsed = game.infectNow = true;
                    log(`🦠 ${v.name} est infecté(e) : il/elle devient Loup-Garou`);
                }
            },
            {label: 'Non', run: () => {}}
        ]
    };
}

function stSorciere() {
    const s = aliveRole('Sorcière');
    if (!s || (game.lifeUsed && game.deathUsed)) return null;
    const vs = [game.infectNow ? null : game.victimId, game.victim2Id].map(byId).filter(Boolean);
    const st = {
        title: 'Sorcière', who: [s.id], mark: ids(vs), buttons: [],
        text: (vs.length ? `Victime${vs.length > 1 ? 's' : ''} des loups : ${names(vs)}.` : 'Aucune victime des loups cette nuit.') +
            `<br>Vie : ${game.lifeUsed ? 'utilisée' : 'disponible'} · Mort : ${game.deathUsed ? 'utilisée' : 'disponible'}`
    };
    if (!game.lifeUsed) {
        vs.forEach(v => st.buttons.push({
            label: `🧪 Sauver ${v.name}`, run: () => {
                game.lifeUsed = true;
                game.savedId = v.id;
                log(`🧪 La Sorcière sauve ${v.name}`);
            }
        }));
    }
    if (game.deathUsed) {
        st.buttons.push({label: 'Ne rien faire', run: () => {}});
        return st;
    }
    return Object.assign(st, {
        pick: 1, min: 0, none: 'Ne rien faire', okLabel: 'Empoisonner',
        text: st.text + '<br>Touchez un joueur pour la potion de mort.',
        ok: ([x]) => {
            if (!x) return;
            game.deathUsed = true;
            game.deathTarget = x.id;
            log(`☠ La Sorcière empoisonne ${x.name}`);
        }
    });
}

function stLoupBlanc() {
    const l = aliveRole('Loup-Garou Blanc');
    if (!l || game.night % 2) return null;
    return {
        title: 'Loup-Garou Blanc', who: [l.id], text: `${N(l)} peut tuer seul une personne cette nuit.`,
        pick: 1, min: 0, none: 'Personne', okLabel: 'Tuer',
        can: p => p.id !== l.id || 'Il ne peut pas se choisir.',
        ok: ([x]) => {
            if (!x) return;
            game.lgbTarget = x.id;
            log(`🐺 Le Loup-Garou Blanc attaque ${x.name}`);
        }
    };
}

function stAssassin() {
    const a = aliveRole('Assassin');
    if (!a) return null;
    return {
        title: 'Assassin', who: [a.id], text: `${N(a)} désigne une personne à tuer.`,
        pick: 1, min: 0, none: 'Personne', okLabel: 'Tuer',
        can: p => p.id !== a.id || "L'Assassin ne peut pas se choisir.",
        ok: ([x]) => {
            if (!x) return;
            game.assassinTarget = x.id;
            log(`🗡 L'Assassin vise ${x.name}`);
        }
    };
}

function stServant() {
    const sv = aliveRole('Servant Dévoué'), t = byId(game.assassinTarget);
    if (!sv || !t || t.id === sv.id) return null;
    return {
        title: 'Servant Dévoué', who: [sv.id], mark: [t.id],
        text: `Victime de l'Assassin : ${N(t)}. ${N(sv)} peut décider de mourir à sa place.`,
        buttons: [
            {
                label: 'Mourir à sa place', run: () => {
                    game.assassinTarget = sv.id;
                    log(`${sv.name} (Servant Dévoué) meurt à la place de ${t.name}`);
                }
            },
            {label: 'Non', run: () => {}}
        ]
    };
}

function stPyromane() {
    const py = aliveRole('Pyromane');
    if (!py) return null;
    const oiled = alive().filter(p => p.oiled);
    const st = {
        title: 'Pyromane', who: [py.id], pick: 2, min: 0, none: "N'huiler personne", okLabel: 'Huiler',
        text: `${N(py)} huile jusqu'à 2 personnes (le MJ leur tape la tête).` + (oiled.length ? `<br>Déjà huilé(e)s : ${names(oiled)}` : ''),
        can: p => p.id === py.id ? 'Le Pyromane ne peut pas se huiler.' : (!p.oiled || 'Déjà huilé(e).'),
        ok: sel => {
            sel.forEach(p => { p.oiled = true; });
            if (sel.length) log(`🛢 Le Pyromane huile ${plain(sel)}`);
        }
    };
    if (oiled.length && !game.matchUsed) {
        st.buttons = [{
            label: '🔥 Allumette : tuer les huilés', run: () => {
                game.matchUsed = game.matchNow = true;
                log('🔥 Le Pyromane craque son allumette');
            }
        }];
    }
    return st;
}

function stHurleur() {
    const h = aliveRole('Loup-Garou Hurleur');
    if (!h || game.howlUsed || !aliveRole("Montreur d'Ours")) return null;
    return {
        title: 'Loup-Garou Hurleur', who: [h.id], text: `${N(h)} peut hurler (une fois par partie) : le Montreur d'Ours grognera.`,
        buttons: [
            {
                label: '🐺 Hurler', run: () => {
                    game.howlUsed = game.howlNow = true;
                    log('🐺 Le Loup-Garou Hurleur hurle');
                }
            },
            {label: 'Non', run: () => {}}
        ]
    };
}

function stDeloyal() {
    const d = aliveRole('Loup-Garou Déloyal');
    if (!d || !alive().some(p => p.id !== d.id && !p.gagged)) return null;
    return {
        title: 'Loup-Garou Déloyal', who: [d.id], pick: 1, okLabel: 'Bâillonner',
        text: `${N(d)} bâillonne une personne pour la journée (obligatoire, une seule fois par personne).`,
        can: p => p.id === d.id ? 'Il ne peut pas se choisir.' : (!p.gagged || 'Déjà bâillonné(e) une fois.'),
        ok: ([x]) => {
            x.gagged = true;
            game.gagId = x.id;
            log(`🤐 ${x.name} est bâillonné(e)`);
        }
    };
}

// Voisins vivants immédiats (ordre de la liste = ordre autour de la table)
function neighbours(m) {
    const ring = alive(), i = ring.indexOf(m), n = ring.length;
    return n < 2 ? [] : [ring[(i - 1 + n) % n], ring[(i + 1) % n]];
}

function stDawn() {
    game.phase = 'day';
    game.day++;
    const dead = [], notes = [];
    const safe = p => p.id === game.protectedId;
    for (const id of [game.victimId, game.victim2Id]) {
        const v = byId(id);
        if (!v || v.dead) continue;
        if (v.role === AMN && !v.remembered) {
            v.remembered = true;
            notes.push(`🤫 MJ seulement : ${N(v)} (Loup-Garou Amnésique) survit et retrouve la mémoire ; il se réveillera avec les Loups.`);
            log(`🧠 ${v.name} (Loup-Garou Amnésique) est attaqué(e) par les Loups : il retrouve la mémoire`);
        } else if (game.infectNow && id === game.victimId) v.infected = true;
        else if (id !== game.savedId && !safe(v)) {
            if (v.role === 'Ancien' && !v.ancienUsed) {
                v.ancienUsed = v.revealed = true;
                notes.push(`👴 ${N(v)} est l'Ancien : attaqué(e) par les Loups, il/elle survit et révèle son rôle.`);
                log(`👴 ${v.name} (Ancien) survit à l'attaque des Loups`);
            } else kill(v, 'Loups-Garous', dead);
        }
    }
    for (const [id, cause] of [[game.deathTarget, 'potion de la Sorcière'], [game.lgbTarget, 'Loup-Garou Blanc'], [game.assassinTarget, 'Assassin']]) {
        const p = byId(id);
        if (p && !safe(p)) kill(p, cause, dead);
    }
    if (game.matchNow) {
        alive().filter(p => p.oiled && !safe(p)).forEach(p => kill(p, 'Pyromane', dead));
        players.forEach(p => { p.oiled = false; });
    }
    if (!dead.length) log("Personne n'est mort cette nuit");
    const m = aliveRole("Montreur d'Ours");
    if (m) {
        const grunt = game.howlNow || neighbours(m).some(p => seenCamp(p) === 'Loup');
        notes.push(grunt ? "🐻 Le Montreur d'Ours : <b>GROGNEMENT</b>" : '🐻 Pas de grognement.');
        log(grunt ? '🐻 Grognement' : '🐻 Pas de grognement');
    }
    const gag = byId(game.gagId);
    if (gag && !gag.dead) notes.push(`🤐 ${N(gag)} est bâillonné(e) : il/elle ne peut pas parler aujourd'hui.`);
    game.dawnText = (dead.length ? deathsText(dead) : "Personne n'est mort cette nuit.") + (notes.length ? '<br><br>' + notes.join('<br>') : '');
    game.queue.unshift(stMorning); // annonce avant le tir du Chasseur / la succession du Maire
    game.queue.push(stMaire, stVote, stSleep);
    return null;
}

// Les étapes affichées ne modifient pas l'état : on peut les reconstruire après un rechargement.
function stMorning() {
    return {title: 'Le village se réveille', text: game.dawnText};
}
stMorning.urgent = true;

function stChasseur(h) {
    if (!alive().length) return null;
    return {
        title: 'Chasseur', who: [h.id], text: `${N(h)} (Chasseur) est mort(e) : il/elle peut tuer n'importe qui.`,
        pick: 1, min: 0, none: 'Ne tirer sur personne', okLabel: 'Tirer',
        ok: ([x]) => {
            if (!x) return log(`Le Chasseur ${h.name} ne tire sur personne`);
            const dead = [];
            kill(x, `abattu(e) par le Chasseur ${h.name}`, dead);
            return deathsText(dead);
        }
    };
}

function stSuccessor(m) {
    if (!alive().length) return null;
    return {
        title: 'Nouveau Maire', who: [m.id], text: `${N(m)} était Maire : il/elle désigne son successeur.`, pick: 1,
        ok: ([x]) => {
            x.mayor = true;
            log(`★ ${x.name} devient Maire`);
        }
    };
}

function stMaire() {
    if (game.mayorAsked || alive().some(p => p.mayor)) return null;
    return {
        title: 'Élection du Maire', text: "Le village élit son Maire (il tranche en cas d'égalité des votes).",
        pick: 1, min: 0, none: 'Pas de Maire', okLabel: 'Élire',
        ok: ([x]) => {
            game.mayorAsked = true;
            if (!x) return;
            x.mayor = true;
            log(`★ ${x.name} est élu(e) Maire`);
        }
    };
}

function stVote() {
    const mayor = alive().find(p => p.mayor), av = aliveRole('Avocat'), cit = aliveRole('Citoyen'), gag = byId(game.gagId);
    const tips = [];
    if (gag && !gag.dead) tips.push(`🤐 ${N(gag)} est bâillonné(e).`);
    if (mayor) tips.push(`★ Égalité : le Maire ${N(mayor)} tranche.`);
    if (av) tips.push(`⚖ Avocat ${N(av)} : si seulement 2 personnes sont votées, il peut choisir qui meurt (et se révèle).`);
    const st = {
        title: 'Vote du village', text: 'Touchez le joueur éliminé.' + (tips.length ? '<br>' + tips.join('<br>') : ''),
        pick: 1, min: 0, none: 'Personne n\'est éliminé', okLabel: 'Éliminer', ok: ([x]) => vote(x)
    };
    if (cit && !cit.citoyenUsed) {
        st.buttons = [{
            label: `🏛 ${cit.name} (Citoyen) annule le vote`, run: () => {
                cit.citoyenUsed = cit.revealed = true;
                log(`🏛 ${cit.name} se révèle Citoyen et annule le vote`);
                endVote();
                return `${N(cit)} se révèle Citoyen et annule le vote.`;
            }
        }];
    }
    return st;
}

function vote(x) {
    let res;
    if (!x) log("Vote : personne n'est éliminé");
    else if (x.role === 'Idiot Du Village' && !x.idiotUsed) {
        x.idiotUsed = x.revealed = true;
        log(`🃏 ${x.name} (Idiot du Village) est voté(e) mais ne meurt pas`);
        res = `${N(x)} est l'Idiot du Village : il/elle se révèle et ne meurt pas.`;
    } else {
        if (x.role === 'Ange' && game.day === 1) game.angeWin = x.id;
        const dead = [];
        kill(x, 'vote', dead);
        res = deathsText(dead);
    }
    endVote();
    return res;
}

function endVote() {
    if (game.day !== 1) return;
    alive().filter(p => p.role === 'Ange').forEach(p => {
        p.role = 'Villageois';
        log(`${p.name} (Ange) devient Simple Villageois`);
    });
}

// ---------- Victoire ----------
function winner() {
    if (game.angeWin) return ["Victoire de l'Ange", `${byId(game.angeWin).name} est mort(e) au premier vote et gagne !`];
    const A = alive();
    if (!A.length) return ['Personne ne gagne', 'Tous les joueurs sont morts.'];
    const lovers = A.filter(p => p.lover);
    if (lovers.length === 2 && A.every(p => p.lover || p.role === 'Cupidon')) {
        return ['Victoire du Couple', `${plain(lovers)} gagnent${A.length > 2 ? ' avec Cupidon' : ''} !`];
    }
    if (A.length === 1 && ['Assassin', 'Pyromane', 'Loup-Garou Blanc'].includes(A[0].role)) {
        return [`Victoire : ${A[0].role}`, `${A[0].name} gagne seul(e) !`];
    }
    const wolves = A.filter(p => isWolf(p) || p.role === AMN); // l'Amnésique reste dans le camp des Loups
    if (!wolves.length && !A.some(p => p.role === 'Assassin' || p.role === 'Pyromane')) {
        return ['Victoire du Village', 'Tous les Loups-Garous sont morts !'];
    }
    if (wolves.length === A.length && !A.some(p => p.role === 'Loup-Garou Blanc')) {
        return ['Victoire des Loups-Garous', 'Les Loups-Garous ont dévoré le village !'];
    }
    return null;
}

function checkVictory() {
    const w = winner();
    if (!w) return false;
    game.over = true;
    game.queue = [];
    log(`🏆 ${w[0]}`);
    game.step = victoryStep(w);
    return true;
}

function victoryStep(w) {
    return {
        title: '🏆 ' + w[0],
        text: esc(w[1]) + '<br><br>' + players.map(p => `${p.dead ? '💀' : '✅'} ${N(p)} — ${esc(p.role)}`).join('<br>'),
        buttons: [{label: 'Nouvelle partie', run: newGame}]
    };
}

// ---------- Moteur ----------
function advance() {
    game.sel = [];
    game.result = null;
    game.step = null;
    game.cur = null;
    game.logMark = game.log.length;
    lockUntil = Date.now() + 300;
    while (game.queue.length) {
        if (!game.queue[0].urgent && checkVictory()) break;
        const build = game.queue.shift(), st = build();
        if (st) {
            game.step = st;
            game.cur = build;
            break;
        }
    }
    renderAll();
}

// ---------- Sauvegarde (localStorage) ----------
const STORE = 'loup-garou-mj';
const STEPS = {
    stSleep, stVillageois, stCupidon, stRival, stEnfant, stChien, stVoleur, stSoeurs, stSalvateur, stDetective, stVoyante,
    stRenard, stLoups, stInfect, stSorciere, stLoupBlanc, stAssassin, stServant, stPyromane, stHurleur, stDeloyal,
    stDawn, stMorning, stChasseur, stSuccessor, stMaire, stVote
};
const keyOf = f => f.key || f.name;
const fromKey = k => (Array.isArray(k) ? urgentStep(k[0], k[1]) : STEPS[k]);

function snapshot() {
    let g = null;
    if (game) {
        // Étape pas encore validée : on la reconstruira. Déjà validée : on garde juste son résultat à l'écran.
        const pending = game.cur && game.result == null ? [game.cur] : [];
        g = {...game, step: undefined, cur: undefined, queue: [...pending, ...game.queue].map(keyOf),
            view: game.result != null && game.step ? {title: game.step.title, html: game.result} : null};
    }
    return JSON.stringify({players, roles: ROLES.map(r => [r.id, r.count]), options, game: g});
}

function save() {
    try {
        localStorage.setItem(STORE, snapshot());
    } catch (e) {
        // stockage indisponible (navigation privée, quota) : l'app continue sans sauvegarde
    }
}

function load() {
    try {
        restore(JSON.parse(localStorage.getItem(STORE)));
    } catch (e) {
        // sauvegarde absente ou illisible : on démarre à vide
    }
}

// shortcut: l'historique d'annulation vit en mémoire seulement, il est perdu au rechargement de la page.
let undoStack = [];
const remember = () => undoStack.push(snapshot()) > 100 && undoStack.shift();

function undo() {
    if (!undoStack.length || Date.now() < lockUntil) return;
    players.length = 0;
    game = null;
    restore(JSON.parse(undoStack.pop()));
    toast('Dernière action annulée', 'info');
    renderAll();
}

function restore(data) {
    if (!data || !Array.isArray(data.players)) return;
    data.players.forEach(p => {
        if (p && p.id && p.name && (!p.role || roleDef(p.role))) players.push(p);
    });
    (data.roles || []).forEach(([id, c]) => {
        const r = roleDef(id);
        if (r && Number.isInteger(c)) r.count = Math.min(Math.max(c, 0), r.max);
    });
    const o = data.options || {};
    if (o.villageType === 'simple' || o.villageType === 'vv') options.villageType = o.villageType;
    options.voyanteBavarde = o.voyanteBavarde === true;
    const g = data.game;
    if (!g || !Array.isArray(g.queue) || !players.every(p => p.role)) return;
    try {
        game = {...g, queue: g.queue.map(fromKey), step: null, cur: null, result: null, view: undefined};
        if (game.queue.some(f => !f)) throw new Error('étape inconnue');
        if (g.over) game.step = victoryStep(winner() || ['Fin de partie', '']);
        else if (g.view) {
            game.step = {title: g.view.title};
            game.result = g.view.html;
        } else {
            advance();
            game.sel = (g.sel || []).filter(id => byId(id));
        }
    } catch (e) {
        console.warn('Partie sauvegardée illisible, ignorée', e);
        game = null;
        clearPlayers();
    }
}

function finish(res) {
    if (!game) return renderAll(); // « Nouvelle partie » depuis l'écran de victoire
    if (res) {
        game.result = res;
        lockUntil = Date.now() + 300;
        return renderGame();
    }
    if (game.log.length > game.logMark) toast(game.log[0][1], 'success');
    advance();
}

function onMain() {
    if (Date.now() < lockUntil) return;
    if (!game) return distributeRoles();
    const st = game.step;
    if (!st || game.result != null || !st.ok) {
        remember();
        return advance();
    }
    if (game.sel.length < (st.min ?? st.pick ?? 0)) return toast(`Sélectionnez ${st.min ?? st.pick} joueur(s).`, 'warn');
    remember();
    finish(st.ok(game.sel.map(byId)));
}

function onPlayerTap(id) {
    const p = byId(id);
    if (!p || !game) return;
    const st = game.step;
    if (!st || !st.pick || game.result != null || game.over) return openSheet(p);
    const i = game.sel.indexOf(id);
    if (i >= 0) game.sel.splice(i, 1);
    else {
        if (p.dead) return toast(`${p.name} est mort(e).`, 'warn');
        const why = st.can ? st.can(p) : true;
        if (why !== true) return toast(why, 'warn');
        if (game.sel.length >= st.pick) {
            if (st.pick > 1) return toast(`Maximum ${st.pick} joueurs.`, 'warn');
            game.sel = [];
        }
        game.sel.push(id);
    }
    renderGame();
}

function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function distributeRoles() {
    const pool = ROLES.flatMap(r => Array(r.count).fill(r.id));
    if (players.length < 2) return toast('Ajoutez au moins 2 joueurs.', 'error');
    if (pool.length !== players.length) return toast(`Rôles choisis (${pool.length}) ≠ joueurs (${players.length}). Ajustez dans « Rôles ».`, 'error');
    const missing = ROLES.find(r => r.count && r.requires && !roleDef(r.requires).count);
    if (missing) return toast(`${missing.id} nécessite ${missing.requires}.`, 'error');
    clearPlayers();
    shuffle(pool);
    players.forEach((p, i) => { p.role = pool[i]; });
    game = {phase: 'day', night: 0, day: 0, queue: [stSleep], sel: [], log: [], step: null, result: null};
    undoStack = [];
    log(`Rôles : ${players.map(p => `${p.name} = ${p.role}`).join(', ')}`);
    advance();
}

function clearPlayers() {
    players.forEach(p => {
        for (const k of Object.keys(p)) if (k !== 'id' && k !== 'name') delete p[k];
    });
}

function newGame() {
    game = null;
    undoStack = [];
    clearPlayers();
    renderAll();
}

// ---------- Rendu ----------
function badges(p) {
    if (!game) return '';
    return [p.dead && '💀', p.mayor && '★', p.lover && '❤', p.revealed && '👁',
        game.phase === 'night' && p.id === game.protectedId && '🛡', p.oiled && '🛢',
        p.id === game.gagId && '🤐', p.infected && '🦠', p.transformed && '🐺'].filter(Boolean).join('');
}

function renderCircle() {
    const ul = $('playerCircle');
    if (!ul) return;
    const n = players.length, st = game && game.step, sel = game ? game.sel : [];
    ul.style.setProperty('--n', Math.max(n, 6));
    ul.innerHTML = players.map((p, i) => {
        const a = (i / n) * 2 * Math.PI - Math.PI / 2;
        const cls = ['seat', p.dead && 'dead', sel.includes(p.id) && 'selected', st && st.who && st.who.includes(p.id) && 'actor',
            st && st.mark && st.mark.includes(p.id) && 'marked'].filter(Boolean).join(' ');
        const face = p.role ? `<img src="${esc(roleDef(p.role).img)}" alt="">` : `<span class="initial">${esc(p.name.charAt(0).toUpperCase())}</span>`;
        return `<li class="${cls}" data-id="${p.id}" style="left:${(50 + 40 * Math.cos(a)).toFixed(2)}%;top:${(50 + 40 * Math.sin(a)).toFixed(2)}%">` +
            `<button type="button" aria-label="${esc(p.name)}${p.role ? ', ' + esc(p.role) : ''}${p.dead ? ', mort' : ''}">${face}` +
            `<span class="badges">${badges(p)}</span><span class="name">${esc(p.name)}</span></button></li>`;
    }).join('');
    $('calendarLine').textContent = !game ? '' : (game.night ? (game.phase === 'night' ? '🌙 ' : '☀️ ') : '') + when();
}

function renderGame() {
    save(); // chaque changement d'état passe par un rendu
    document.body.dataset.phase = game && game.night ? game.phase : 'setup';
    renderCircle();
    $('undoBtn').hidden = !game || !undoStack.length;
    const main = $('nextActionBtn'), btns = $('stepButtons');
    if (!main) return;
    btns.innerHTML = '';
    main.disabled = false;
    if (!game) {
        const n = players.length, t = totalRoles(), ready = n >= 2 && t === n;
        $('stepTitle').textContent = 'Préparer la partie';
        $('currentAction').innerHTML = '<ul class="checklist">' +
            `<li class="${n >= 2 ? 'ok' : ''}">${n} joueur${n > 1 ? 's' : ''}${n < 2 ? ' (2 minimum)' : ''} <a href="#" data-page="playersPage">Modifier</a></li>` +
            `<li class="${t === n && n ? 'ok' : ''}">${t} rôle${t > 1 ? 's' : ''} sur ${n} <a href="#" data-page="rolesPage">Choisir</a></li></ul>` +
            '<p class="hint">Les rôles sont tirés au hasard. Montrez ensuite sa carte à chaque joueur.</p>';
        main.hidden = false;
        main.disabled = !ready;
        main.textContent = ready ? '🎲 Distribuer les rôles' : 'Joueurs et rôles à compléter';
        $('logList').innerHTML = '';
        return;
    }
    const st = game.step || {};
    $('stepTitle').textContent = st.title || '';
    $('currentAction').innerHTML = game.result != null ? game.result : (st.text || '');
    if (game.result == null) {
        for (const b of st.buttons || []) {
            const el = document.createElement('button');
            el.className = 'btn';
            el.textContent = b.label;
            el.addEventListener('click', () => {
                if (Date.now() < lockUntil) return;
                remember();
                finish(b.run());
            });
            btns.appendChild(el);
        }
    }
    let label = 'Suivant';
    if (game.over) label = null;
    else if (game.result == null && st.pick) {
        const min = st.min ?? st.pick, k = game.sel.length;
        if (k) label = `${st.okLabel || 'Valider'} (${k}/${st.pick})`;
        else label = min ? `Touchez ${min} joueur${min > 1 ? 's' : ''}` : (st.none || 'Passer');
        main.disabled = k < min;
    } else if (game.result == null && st.buttons && !st.ok) label = null;
    main.hidden = !label;
    main.textContent = label || '';
    $('logList').innerHTML = game.log.map(([t, m]) => `<li><span>${esc(t)}</span> ${esc(m)}</li>`).join('');
}

function renderPlayerList() {
    const ul = $('playerList');
    if (!ul) return;
    ul.innerHTML = players.map(p => `<li data-id="${p.id}" class="${p.dead ? 'dead' : ''}">` +
        '<span class="handle" aria-label="Déplacer">⇅</span>' +
        (p.role ? `<img src="${esc(roleDef(p.role).img)}" alt="">` : '') +
        `<span class="label">${esc(p.name)}${p.role ? `<small>${esc(p.role)}${p.dead ? ' — mort(e)' : ''}</small>` : ''}</span>` +
        `<button type="button" class="del" aria-label="Supprimer ${esc(p.name)}">✕</button></li>`).join('') ||
        '<li class="empty">Aucun joueur pour le moment.</li>';
}

function renderRoles() {
    const ul = $('rolesList');
    if (!ul) return;
    const total = totalRoles(), filter = $('rolesCampFilter').value;
    $('rolesTotal').textContent = `${total} / ${players.length}`;
    $('rolesTotal').classList.toggle('bad', total !== players.length);
    $('tabPlayers').textContent = players.length || '';
    $('tabRoles').textContent = `${total}/${players.length}`;
    $('tabRoles').classList.toggle('bad', total !== players.length);
    $('rolesCta').disabled = !players.length || total !== players.length;
    const labels = {Village: 'Village', Loup: 'Loups-Garous', Solitaire: 'Solitaires'};
    ul.innerHTML = Object.keys(labels).filter(c => filter === 'All' || filter === c).map(camp =>
        `<li class="roles-section">${labels[camp]}</li>` + ROLES.filter(r => r.camp === camp).map(r => {
            const off = r.requires && !roleDef(r.requires).count;
            const ctl = r.max > 1 && r.unit === 1
                ? `<button type="button" data-d="-1" aria-label="Retirer" ${off ? 'disabled' : ''}>−</button><span class="role-count">${r.count}</span><button type="button" data-d="1" aria-label="Ajouter" ${off ? 'disabled' : ''}>+</button>`
                : `<label class="switch"><input type="checkbox" aria-label="${esc(r.id)}" ${r.count ? 'checked' : ''} ${off ? 'disabled' : ''}><span class="slider"></span></label>`;
            return `<li class="role-item${r.count ? ' role-selected' : ''}${off ? ' disabled' : ''}" data-role="${esc(r.id)}">` +
                `<img class="role-avatar" src="${esc(r.img)}" alt="" loading="lazy" width="52" height="52">` +
                `<div class="role-meta"><div class="role-name">${esc(r.id)}${r.unit > 1 ? ` <small>(×${r.unit})</small>` : ''}</div>` +
                `<div class="role-desc">${esc(r.desc)}</div>${off ? `<div class="role-hint">Nécessite ${esc(r.requires)}</div>` : ''}</div>` +
                `<div class="role-controls">${ctl}</div></li>`;
        }).join('')).join('');
}

function renderAll() {
    renderPlayerList();
    renderRoles();
    renderGame();
}

function setRoleCount(r, count) {
    if (count < 0) return;
    if (count > r.max) toast(`Maximum ${r.max} pour ce rôle.`, 'warn');
    else if (count > r.count && totalRoles() - r.count + count > players.length) {
        toast(`Le total des rôles ne peut pas dépasser le nombre de joueurs (${players.length}).`, 'error');
    } else {
        r.count = count;
        if (!count) ROLES.forEach(d => { if (d.requires === r.id) d.count = 0; });
    }
    renderRoles();
    renderGame();
}

// Fiche joueur (toucher un joueur hors sélection) : infos + correction manuelle par le MJ
function openSheet(p) {
    const r = roleDef(p.role), info = [];
    if (p.lover) info.push(`❤ Amoureux de ${N(byId(p.lover))}`);
    if (p.modelId) info.push(`Modèle : ${N(byId(p.modelId))}`);
    if (p.role === 'Chien-Loup' && p.chien) info.push(`Camp choisi : ${p.chien === 'loup' ? 'Loup-Garou' : 'Chien (Village)'}`);
    if (p.transformed) info.push('🐺 Transformé en Loup-Garou');
    if (p.role === AMN) info.push(p.remembered ? '🧠 A retrouvé la mémoire' : '🧠 Se croit Villageois');
    if (p.infected) info.push('🦠 Infecté : Loup-Garou');
    if (p.mayor) info.push('★ Maire');
    if (p.oiled) info.push('🛢 Huilé');
    if (p.dead) info.push(`💀 Mort : ${esc(p.cause)}`);
    $('sheetCard').innerHTML = `<img class="reveal" src="${esc(r.img)}" alt=""><h2>${esc(p.name)}</h2><p><b>${esc(p.role)}</b></p>` +
        `<p class="role-desc">${esc(r.desc)}</p>${info.length ? `<p>${info.join('<br>')}</p>` : ''}<div class="row center">` +
        (game.over ? '' : p.dead ? '<button type="button" class="btn" data-act="revive">Ressusciter</button>' : '<button type="button" class="btn danger" data-act="kill">Tuer</button>') +
        '<button type="button" class="btn" data-act="close">Fermer</button></div>';
    $('sheet').dataset.id = p.id;
    $('sheet').classList.remove('hidden');
}

function onSheetClick(e) {
    const btn = e.target.closest('[data-act]');
    if (e.target.id !== 'sheet' && !btn) return;
    const p = byId($('sheet').dataset.id), act = btn && btn.dataset.act;
    if (act === 'kill' || act === 'revive') remember();
    if (act === 'kill') {
        const dead = [];
        kill(p, 'décision du MJ', dead);
        game.sel = game.sel.filter(id => !dead.some(d => d.id === id));
        toast(`${plain(dead)} : mort(e)`, 'info');
    }
    if (act === 'revive') {
        p.dead = false;
        delete p.cause;
        log(`✨ ${p.name} est ressuscité(e) par le MJ`);
    }
    $('sheet').classList.add('hidden');
    renderAll();
}

function toast(msg, type = 'info', ms = 3000) {
    let box = document.querySelector('.toast-container');
    if (!box) {
        box = document.createElement('div');
        box.className = 'toast-container';
        box.setAttribute('aria-live', 'polite');
        document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
        t.classList.remove('show');
        setTimeout(() => t.remove(), 250);
    }, ms);
}

// ---------- Import / Export ----------
function exportJson() {
    const data = {players: players.map(p => ({id: p.id, name: p.name})), roles: ROLES.map(r => ({id: r.id, count: r.count})), options};
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
    a.download = 'loup-garou.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); // iOS Safari annule le téléchargement si on révoque tout de suite
}

function importJson(text) {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.players) || !Array.isArray(data.roles)) throw new Error('structure manquante');
    game = null;
    players.length = 0;
    data.players.forEach(p => {
        if (p && p.name) players.push({id: String(p.id || uid()), name: String(p.name).slice(0, 40)});
    });
    ROLES.forEach(r => {
        const s = data.roles.find(x => x && x.id === r.id);
        r.count = s && Number.isInteger(s.count) ? Math.min(Math.max(s.count, 0), r.max) : 0;
    });
    const o = data.options || {};
    if (o.villageType === 'simple' || o.villageType === 'vv') options.villageType = o.villageType;
    options.voyanteBavarde = o.voyanteBavarde === true;
    syncOptions();
    renderAll();
}

function syncOptions() {
    $('optVillageType').value = options.villageType;
    $('optVoyanteBavarde').checked = options.voyanteBavarde;
}

// ---------- Branchements ----------
function init() {
    $('addPlayerForm').addEventListener('submit', e => {
        e.preventDefault();
        const name = $('playerName').value.trim();
        if (!name) return;
        if (game) return toast('Partie en cours : lancez une nouvelle partie pour modifier les joueurs.', 'warn');
        players.push({id: uid(), name: name.slice(0, 40)});
        $('playerName').value = '';
        renderAll();
    });
    $('playerList').addEventListener('click', e => {
        const li = e.target.closest('.del') && e.target.closest('li[data-id]');
        if (!li) return;
        if (game) return toast('Partie en cours : utilisez « Tuer » dans la partie.', 'warn');
        const p = byId(li.dataset.id);
        if (p && confirm(`Supprimer ${p.name} ?`)) {
            players.splice(players.indexOf(p), 1);
            renderAll();
        }
    });
    if (window.Sortable) {
        Sortable.create($('playerList'), {
            handle: '.handle', animation: 150,
            onEnd: () => {
                const order = [...$('playerList').children].map(li => li.dataset.id);
                players.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
                renderAll();
            }
        });
    }
    $('rolesCampFilter').addEventListener('change', renderRoles);
    $('rolesList').addEventListener('click', e => {
        const b = e.target.closest('button[data-d]');
        if (b) {
            const r = roleDef(b.closest('[data-role]').dataset.role);
            setRoleCount(r, r.count + Number(b.dataset.d));
        }
    });
    $('rolesList').addEventListener('change', e => {
        const r = roleDef(e.target.closest('[data-role]').dataset.role);
        setRoleCount(r, e.target.checked ? r.unit : 0);
    });
    $('playerCircle').addEventListener('click', e => {
        const li = e.target.closest('li[data-id]');
        if (li) onPlayerTap(li.dataset.id);
    });
    $('nextActionBtn').addEventListener('click', onMain);
    $('undoBtn').addEventListener('click', undo);
    $('sheet').addEventListener('click', onSheetClick);
    $('optVillageType').addEventListener('change', e => {
        options.villageType = e.target.value;
        save();
    });
    $('optVoyanteBavarde').addEventListener('change', e => {
        options.voyanteBavarde = e.target.checked;
        save();
    });
    $('exportJsonBtn').addEventListener('click', exportJson);
    $('importJsonInputPage').addEventListener('change', e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        f.text().then(importJson).then(() => toast('Import réussi', 'success'), err => toast(`Import JSON invalide (${err.message})`, 'error'));
        e.target.value = '';
    });
    $('newGameBtn').addEventListener('click', () => {
        if (!game || confirm('Abandonner la partie en cours ?')) newGame();
    });
    $('resetStateBtn').addEventListener('click', () => {
        if (!confirm('Tout effacer (joueurs, rôles, partie) ?')) return;
        game = null;
        undoStack = [];
        players.length = 0;
        ROLES.forEach(r => { r.count = 0; });
        renderAll();
    });
    document.addEventListener('pageChanged', renderAll);
    load();
    if (game) window.startPage = 'gamePage'; // lu par nav.js : reprise directe de la partie
    syncOptions();
    renderAll();
}

init();
