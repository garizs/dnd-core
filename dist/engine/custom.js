// Граница редактора и боя. Запись мастера остаётся вместе с фигурой. В книгу
// сцены попадает только собранная карточка с собственными стабильными ссылками.
import { hitsOf, resistId } from "../creature.js";
import * as k from "../skills/kit/index.js";
import { ref } from "./book.js";
import { template } from "./library.js";
import { importPart, retune } from "./customAction.js";
const source = { book: { kind: "book", id: "custom", name: "Мастер" } };
export const customId = (token) => "custom/" + encodeURIComponent(token);
const notes = new WeakMap();
export const unconverted = (t) => t && notes.get(t) || [];
function cr(text) {
    const [n, d] = text.split("/").map(Number);
    return d ? n / d : n;
}
function stats(c) {
    const hp = c.hp.dice;
    const scores = Object.values(k.abilities);
    return {
        type: k.types[c.type], size: k.sizes[c.size], ac: c.ac, hp: hitsOf(c),
        hitDice: k.sum(k.d(hp.n, hp.d), hp.plus ?? 0),
        scores: scores.map(a => [a, c.scores[a.id]]),
        saves: scores.flatMap(a => {
            const n = c.saves[a.id];
            return n === undefined ? [] : [[a, n]];
        }),
        skills: Object.values(k.skills).flatMap(s => {
            const n = c.skills[s.id];
            return n === undefined ? [] : [[s, n]];
        }),
        speeds: { ...c.speeds }, senses: { ...c.senses }, cr: cr(c.cr), passive: c.passive, mastery: c.mastery,
        languages: c.languages, inorganic: c.inorganic,
        onZero: typeof c.onZero === "string" ? c.onZero : "waitTurn" in c.onZero ? "waitTurn" : undefined,
    };
}
function guards(c, warn) {
    const mods = [];
    if (c.initiative !== undefined)
        mods.push(k.setTo(k.stats.initiative, c.initiative));
    for (const m of [...c.mods, ...c.wards ?? []]) {
        if ("conditionImmune" in m && !m.by && Array.isArray(m.conditionImmune) && m.conditionImmune.every(id => Object.hasOwn(k.conditions, id)))
            mods.push(k.immuneTo(m.conditionImmune.map(id => k.conditions[id])));
        else if ("damage" in m && "how" in m) {
            if ("ask" in m && m.ask) {
                warn(m.ask);
                continue;
            }
            if (m.damage !== "all" && (!Array.isArray(m.damage) || m.damage.some(id => !Object.hasOwn(k.damages, id)))) {
                warn("Защита");
                continue;
            }
            if (!["resist", "weak", "immune"].includes(m.how)) {
                warn("Защита");
                continue;
            }
            const damage = m.damage === "all" ? "all" : m.damage.map(id => k.damages[id]);
            const conds = [];
            if (m.from === "spells")
                conds.push(k.spellIs({}));
            else if (m.from) {
                conds.push(k.blowIs(k.blows.weapon));
                if (m.from === "nonmagical")
                    conds.push(k.not(k.blowIs(k.blows.magical)));
                if (m.from === "magical")
                    conds.push(k.blowIs(k.blows.magical));
            }
            if ("except" in m && m.except)
                conds.push(k.not(k.blowIs(m.except === "silver" ? k.blows.silvered : k.blows.adamantine)));
            const defend = m.how === "resist" ? k.resist : m.how === "weak" ? k.weakTo : k.immuneDamage;
            mods.push(defend(damage, ...conds));
        }
        else if ("to" in m && m.when?.pack && m.mode === "advantage" && m.to.length === 1 && m.to[0] === "attack") {
            mods.push(k.adv(k.stats.attack, k.beside(5, k.victim, k.ally, { able: true })));
        }
        else
            warn(m.label ?? "Защита");
    }
    if (c.exhaustionImmune)
        mods.push(k.immuneTo("exhaustion"));
    return mods;
}
function traits(t) {
    const out = [];
    if (t.saves)
        out.push(k.adv(k.stats.saves, t.saves === "magic" ? k.magicSave : k.spellIs({})));
    if (t.weapons)
        out.push(k.weapon("any", { magical: true }));
    if (t.evasion)
        out.push(k.evade(k.dex));
    if (t.incorporeal)
        out.push(k.ghost);
    if (t.flyby)
        out.push(k.ignore("opportunity"));
    return out;
}
/** Слова, рисунки и пометки редактора правил не меняют. */
const words = new Set(["name", "art", "text", "label", "source", "languages", "own", "words"]);
function rules(value) {
    if (Array.isArray(value))
        return value.map(rules);
    if (!value || typeof value !== "object")
        return value;
    return Object.entries(value).filter(([key, v]) => !words.has(key) && v !== undefined).sort(([a], [b]) => a < b ? -1 : 1).map(([key, v]) => [key, rules(v)]);
}
export const sameRules = (a, b) => a === b || JSON.stringify(rules(a)) === JSON.stringify(rules(b));
/** Копия книжного существа. Правки мастера собираются заново, а всё нетронутое берёт книжные записи:
 * там есть захваты, облики и заклинания, которых строка редактора не выражает. */
function copied(own, c, { template: base, record }) {
    const card = base.card, creature = own.card.creature, skills = [...card.traits, ...card.actions, ...card.reactions];
    const id = (kind, key) => own.species.replace(/^creature:/, "") + "/" + kind + "/" + encodeURIComponent(key);
    const named = (name) => skills.find(s => s.name === name);
    const native = (s) => s.variants.flatMap(v => v.of.some(x => ref(x) === base.species) ? v.parts : []);
    const mine = [...own.card.traits, ...own.card.actions, ...own.card.reactions];
    const kept = new Set(), swapped = new Map(), extra = [], gone = new Set(), faces = new Map();
    // Кинжал в книге один, а в редакторе это две строки: удар и бросок. Правки обеих собираются в одну запись.
    const rows = new Map();
    for (const now of c.acts) {
        const was = record.acts.find(b => b.id === now.id), key = was ? was.name : id("act", now.id);
        rows.set(key, [...rows.get(key) ?? [], { was, now }]);
    }
    for (const [name, list] of rows) {
        const from = list[0].was && named(name), whole = record.acts.filter(a => a.name === name).length === list.length;
        const same = !!list[0].was && whole && list.every(({ was, now }) => was.name === now.name && sameRules(was, now));
        // Сменили только рисунок: действие книжное до последнего шага, отличается лишь видом.
        const face = list.find(({ was, now }) => now.art && now.art !== was?.art)?.now.art;
        if (same && !(face && from)) {
            kept.add(name);
            if (face)
                faces.set(name, face);
            continue;
        }
        const builds = list.flatMap(({ now }) => mine.find(s => s.id === id("act", now.id)) ?? []);
        if (list[0].was)
            gone.add(name);
        const parts = from && native(from).flatMap(p => {
            const far = !!(p.at?.a === "creature" && p.at.long), pair = list.length > 1 || !whole ? list.find(({ was }) => !!(was.target.kind === "creature" && was.target.long) === far) : list[0];
            return !pair ? [] : same ? [{ ...p, ...(pair.now.art && { art: pair.now.art }) }] : [retune(p, pair.was, pair.now)];
        });
        if (from && parts?.length && parts.every(p => p !== undefined))
            swapped.set(ref(from), { ...from, id: id("act", list[0].now.id), name: list[0].now.name, variants: [{ of: [creature], parts: parts }] });
        else
            extra.push(...builds);
    }
    for (const t of c.traits ?? []) {
        const was = record.traits?.find(b => b.id === t.id), built = mine.find(s => s.id === id("trait", t.id));
        if (was && sameRules(was, t))
            kept.add(was.name);
        else if (built)
            extra.push(built);
    }
    for (const x of [...record.acts, ...record.traits ?? []])
        if (!kept.has(x.name))
            gone.add(x.name);
    // «Проглатывание» и Мультиатака зовут удар по ссылке: правленый удар должен дойти и до них.
    const steps = (list) => {
        let changed = false;
        const next = list.map(s => {
            const what = s.do === "again" ? s.what.map(w => "kind" in w && w.kind === "skill" && swapped.get(ref(w)) || w) : undefined;
            if (s.do !== "again" || !what || what.every((w, i) => w === s.what[i]))
                return s;
            changed = true;
            return { ...s, what };
        });
        return changed ? next : list;
    };
    const relink = (p) => { const next = p.do && steps(p.do); return next === p.do ? p : { ...p, do: next }; };
    for (const [key, s] of swapped)
        swapped.set(key, Object.assign(s, { variants: s.variants.map(v => ({ ...v, parts: v.parts.map(relink) })) }));
    const known = skills.flatMap(s => {
        const other = swapped.get(ref(s));
        if (other)
            return [other];
        if (gone.has(s.name))
            return [];
        const parts = native(s), next = parts.map(relink);
        return [next.every((p, i) => p === parts[i]) ? s : { ...s, id: id("kept", s.id), variants: [{ of: [creature], parts: next }] }];
    });
    known.push(...extra);
    const resist = c.legendaryResist === record.legendaryResist ? card.legendaryResistance : own.card.legendaryResistance;
    const magic = sameRules([c.magic, c.slots], [record.magic, record.slots]), multi = sameRules(c.multi, record.multi);
    const added = (own.card.legendary?.parts ?? []).filter(p => !kept.has(p.name));
    const legends = [...(card.legendary?.parts ?? []).filter(p => !gone.has(p.name)).map(p => { const art = faces.get(p.name); return art ? { ...relink(p), art } : relink(p); }), ...added];
    const multiattack = (multi ? card.multiattack : own.card.multiattack)?.map(p => multi ? relink(p) : { ...p, do: p.do?.map(s => s.do !== "again" ? s : { ...s, what: s.what.map(w => {
                const a = "id" in w && c.acts.find(a => id("act", a.id) === w.id), from = a && named(record.acts.find(b => b.id === a.id)?.name);
                return from ? swapped.get(ref(from)) ?? from : w;
            }) }) });
    const spells = magic ? card.spells : own.card.spells, same = c.type === record.type;
    const stats = { ...own.card.stats, ...(same && { kinds: card.stats.kinds }), ...(sameRules(c.onZero, record.onZero) && { onZero: card.stats.onZero }) };
    const guards = sameRules([c.mods, c.wards, c.exhaustionImmune], [record.mods, record.wards, record.exhaustionImmune])
        ? [...base.guards, ...own.guards.filter(m => m.m === "num" && m.by === "set")] : own.guards;
    return { ...own, kin: base.species, kinds: same ? base.kinds : own.kinds, level: base.level, guards,
        ...(base.speed.hover && own.speed.fly && { speed: { ...own.speed, hover: own.speed.fly } }),
        ...(base.casting && !own.casting ? { casting: base.casting, spellAttack: base.spellAttack, spellDc: base.spellDc } : {}),
        parts: [...multiattack ?? [], ...card.changeForm ?? [], ...spells?.flatMap(s => s.parts) ?? [], ...legends],
        known: [...new Set([...known.map(ref), ...resist ? [ref(resist.skill)] : []])],
        card: { ...card, stats, traits: known.filter(s => card.traits.includes(s)), reactions: known.filter(s => card.reactions.includes(s)),
            actions: known.filter(s => !card.traits.includes(s) && !card.reactions.includes(s)), multiattack, spells, guards, legendaryResistance: resist,
            legendary: c.legendary ? { max: c.legendary, parts: legends } : undefined } };
}
export function customTemplate(book, token, c, kin) {
    const id = customId(token), creature = { kind: "creature", id, name: c.name };
    const missing = new Set();
    const warn = (name) => { missing.add(name); };
    const skill = (suffix, name, parts) => k.mobSkill({ id: id + "/" + suffix, name, source }, [{ of: [creature], parts }]);
    const actions = new Map();
    for (const act of c.acts)
        actions.set(act.id, skill("act/" + encodeURIComponent(act.id), act.name, []));
    const reactions = [], legends = [], ordinary = [];
    for (const act of c.acts) {
        const def = actions.get(act.id);
        const part = importPart({ book, warn, id: def.id, actions, choices: new Map() }, act);
        if (!part) {
            actions.delete(act.id);
            continue;
        }
        // На этот объект могут уже ссылаться повторы в более ранних действиях.
        def.variants[0].parts.push(part);
        if (part.cost?.some(x => x.c === "legendary"))
            legends.push(part);
        else
            (part.on || part.ready ? reactions : ordinary).push(def);
    }
    const multiattack = c.multi?.flatMap(row => {
        const steps = [];
        for (const action of row) {
            const target = actions.get(action.id);
            if (!target) {
                warn("Мультиатака");
                return [];
            }
            steps.push(k.again(target, { count: action.n }));
        }
        return [{ name: "Мультиатака", how: k.action, do: steps }];
    });
    const forms = [];
    if (c.forms?.length) {
        const change = skill("form", "Изменение облика", [
            { name: "Изменение облика", how: k.action, at: k.at(k.me), do: [k.transform("offered")] },
            { name: "Истинный облик", how: k.action, at: k.at(k.me), needs: [k.changedForm(k.me)], do: [k.end("form")] },
        ]);
        ordinary.push(change);
        for (const f of c.forms) {
            const use = f.acts.flatMap(x => actions.get(x) ?? []);
            if (use.length !== f.acts.length)
                warn(f.name);
            forms.push({ kind: "form", id: id + "/form/" + encodeURIComponent(f.id), name: f.name,
                size: f.size && k.sizes[f.size], ac: f.ac, speeds: f.speeds, senses: f.senses, actions: [change, ...use],
                parts: [], mods: [], ends: [k.on.died(k.me)] });
        }
    }
    const passives = [];
    for (const t of c.traits ?? []) {
        const mods = traits(t);
        if (mods.length)
            passives.push(skill("trait/" + encodeURIComponent(t.id), t.name, [{ name: t.name, how: k.always, mods }]));
        if ((!mods.length && !t.acts?.length && !(c.legendaryResist && t.id === resistId)) || t.partly || t.asks?.length)
            warn(t.name);
    }
    const max = c.legendaryResist;
    const legendaryResistance = max ? { max, skill: skill("resist", "Легендарное сопротивление", [
            { name: "Успех", how: k.free, on: k.on.saveFailed(k.me), cost: [k.uses(max, "day")], do: [k.bendRoll({ becomes: "success" })] },
        ]) } : undefined;
    const magic = c.magic;
    const slots = c.slots?.map((n, i) => k.pool(id + "/slot/" + (i + 1), "Ячейка " + (i + 1), n, "long"));
    const spells = magic ? [{ ability: k.abilities[magic.ability], dc: magic.dc, hit: magic.attack, slots, parts: [] }] : undefined;
    const t = template({ creature, source, stats: stats(c), traits: passives, actions: ordinary, reactions, forms,
        spells, guards: guards(c, warn), multiattack, legendaryResistance,
        legendary: c.legendary ? { max: c.legendary, parts: legends } : undefined });
    if (c.slots && !magic)
        t.slots = Object.fromEntries(c.slots.map((n, i) => [i + 1, n]));
    if (typeof c.onZero === "object" && "form" in c.onZero)
        warn("Облик при нуле хитов");
    for (const lair of c.lair ?? [])
        warn(lair.name);
    if (kin?.template.card) {
        const done = copied(t, c, kin), kept = [...c.acts, ...c.traits ?? []].filter(x => sameRules(x, [...kin.record.acts, ...kin.record.traits ?? []].find(y => y.id === x.id)));
        // О том, что исполняет книжная запись, мастера не спрашиваем.
        const tuned = c.acts.filter(a => kin.record.acts.some(b => b.id === a.id));
        const left = kept.length === c.acts.length + (c.traits?.length ?? 0) ? [] : [...missing].filter(name => ![...kept, ...tuned].some(x => x.name === name));
        if (left.length)
            notes.set(done, left);
        return done;
    }
    if (missing.size)
        notes.set(t, [...missing]);
    return t;
}
