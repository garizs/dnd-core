import { proficiencyBonus } from "../character.js";
import { heroLevelLimit, heroSpellLimit } from "../progression.js";
import { arena } from "./arena.js";
import { cards } from "./forecast.js";
import { gearOf } from "./gear.js";
import { monster } from "./library.js";
import { actor } from "./world.js";
export const withinExampleLimit = ({ by, slot = 0 }) => !("hero" in by) || (by.level ?? 5) <= heroLevelLimit && slot <= heroSpellLimit;
export function castScene(book, one, fromSheet) {
    if (!withinExampleLimit(one))
        throw new RangeError("Уровни 1–12");
    const { by, slot = 0 } = one, level = "hero" in by ? by.level ?? 5 : 5;
    const bonus = proficiencyBonus(level);
    function unit(id, key, x, y) {
        const template = book.creatures.get("creature:" + key) ?? [...book.creatures.values()].find(t => t.card?.creature.id === key);
        if (!template)
            throw new Error("Нет существа " + key);
        return monster(template, id, "foe", { x, y });
    }
    const point = { x: 4, y: 5 };
    const caster = fromSheet ?? ("hero" in by ? actor("caster", { name: "Лия", level, hp: 60, maxHp: 60,
        scores: { str: 10, dex: 10, con: 10, wis: 18, int: 18, cha: 18 }, casting: "cha", spellAttack: 4 + bonus, spellDc: 12 + bonus,
        magic: { ["spell:" + one.act]: [{ id: by.hero, cls: by.hero, ability: "cha", dc: 12 + bonus, hit: 4 + bonus }] },
        build: { classes: { [by.hero]: level }, subclasses: by.subclass ? [by.subclass] : [], learned: ["spell:" + one.act],
            ...(by.affinity && { choices: { "choice:elemental-affinity": ["damage:" + by.affinity] } }) },
        known: ["spell:" + one.act, ...(by.features ?? []).map(id => "skill:" + id)] }) : unit("caster", by.creature, 0, 5));
    caster.position = { x: 0, y: 5 };
    caster.side = "friend";
    if (slot)
        caster.slots[slot] = 1;
    if (!fromSheet && one.chosen?.type && ["piercing", "bludgeoning"].includes(one.chosen.type)) {
        const name = one.chosen.type === "piercing" ? "dagger" : "light-hammer";
        caster.items = gearOf([{ uid: name, baseId: name, magicId: null, custom: null, qty: 1, equipped: true, attuned: false }], caster.id, caster.scores, []);
    }
    const list = [...cards(arena(book, [caster]), caster.id), ...cards(arena(book, [caster]), caster.id, true)]
        .filter(k => k.art === one.act || k.art === "mob:" + one.act);
    const option = list.find(k => (!k.level || k.level === slot) && !k.reason) ?? list[0];
    if (!option)
        throw new Error("Нет действия " + one.act);
    const { aim, command } = option;
    const near = (aim.range ?? 100) <= 5 || aim.kind === "self" || aim.fromSelf && !aim.direction;
    const spots = near ? [[1, 5], [1, 6], [1, 4]] : [[point.x, point.y], [point.x + 1, point.y], [point.x, point.y + 1]];
    const units = one.to.map(({ creature, hp, max = hp, ac }, i) => {
        const [x, y] = spots[i];
        const t = creature ? unit("target-" + i, creature, x, y) : actor("target-" + i, { position: { x: x, y: y } });
        t.hp = hp;
        t.maxHp = max;
        // PHB 117. Построением щадят своих.
        if ("protect" in one && one.protect?.ids.includes(i))
            t.side = "friend";
        if (ac !== undefined)
            t.ac = ac;
        return t;
    });
    const ids = units.map(t => t.id);
    const w = arena(book, [caster, ...units]);
    const explicit = ["target", "either", "object"].includes(aim.kind);
    const start = { ...command, ...(slot && { slot }), ...(explicit ? { targets: one.shots?.map(i => ids[i]) ?? ids } :
            aim.direction ? (aim.fromSelf ? { direction: point, point: caster.position } : { direction: point, point: { x: point.x - 1, y: point.y } }) : aim.fromSelf || aim.kind === "self" ? {} : { point }),
        ...(one.protect && { spare: one.protect.ids.map(i => ids[i]) }), ...(one.shares && { shares: one.shares }) };
    function pick(q) {
        if (!("options" in q))
            throw new Error(q.title);
        if (q.kind === "reaction" && !one.protect && !("hero" in by && by.features?.some(id => q.source === "skill:" + id)))
            return [];
        if (q.kind === "target")
            return one.protect?.ids.map(i => ids[i]) ?? ids.filter(id => q.options.some(o => o.id === id)).slice(0, q.max);
        const chosen = one.chosen?.type ?? one.chosen?.extra;
        return [q.options.find(o => chosen && o.id === "damage:" + chosen)?.id ?? q.options[0].id];
    }
    return { option, start, units, ids, caster, w, pick };
}
