import { itemRules } from "./items.js";
import { artificerSpellStoringItem, alchemistExperimentalElixir } from "./heroes/artificer.js";
import { flexibleCastingCreatingSpellSlots, flexibleCastingConvertingSpellSlot } from "./heroes/sorcerer.js";
import { stats } from "./kit/index.js";
// Номера сохранённых счётчиков, TCE с. 14. В столе заряды хранятся у экземпляра.
const cards = [
    { skill: artificerSpellStoringItem, part: 0, name: artificerSpellStoringItem.name, counter: "spell-storing-item" },
    { skill: alchemistExperimentalElixir, part: 0, name: alchemistExperimentalElixir.name, counter: "experimental-elixir" },
    { skill: alchemistExperimentalElixir, part: 1, name: "Дополнительный эликсир" },
    { skill: flexibleCastingCreatingSpellSlots, part: 0, name: "Создать ячейку" },
    { skill: flexibleCastingConvertingSpellSlot, part: 0, name: "Получить единицы" },
];
export const thingCounters = new Set(cards.flatMap(r => r.counter ?? []));
const labels = new Map(cards.map(({ skill, part, name, counter }) => [skill.id + "#" + part,
    { name, counter, source: { book: skill.source.book.id.toUpperCase() + " RU", page: skill.source.page } }]));
export const itemCaption = (id) => labels.get(id);
export const ITEM_BASE = Object.fromEntries(Object.values(itemRules)
    .flatMap(i => i.base ? [[i.id, i.base.id]] : []));
// DMG RU, страницы свойств проклятых предметов. Нужны и для прежних сохранений.
export const cursedItems = { "armor-of-vulnerability": 159, "berserker-axe": 208, "demon-armor": 158, "shield-of-missile-attraction": 213 };
export const ITEM_BASE_WEAPON = Object.fromEntries(Object.values(itemRules)
    .flatMap(i => i.base?.kind === "weapon" ? [[i.id, i.base.id]] : []));
function describe(item) {
    const mods = [], lines = [];
    const append = (m, text) => { mods.push(m); lines.push(text); };
    const weapon = item.weapon ?? item.ammo;
    if (weapon)
        append({ k: "weapon", v: weapon }, "Атака и урон +" + weapon);
    if (item.ac)
        append({ k: "armor", v: item.ac }, "КД +" + item.ac);
    for (const part of item.skill?.parts ?? [])
        for (const m of part.mods ?? []) {
            if (m.m === "acBase" && typeof m.n !== "number" && m.n.n === "sum") {
                const base = m.n.of.find(v => typeof v === "number");
                if (typeof base === "number")
                    append({ k: "acBase", base, label: item.name }, "КД " + base + " + ЛОВ");
            }
            if (m.m !== "num" || typeof m.n !== "number")
                continue;
            const v = m.n, what = m.what, ability = what.of?.id;
            if (what.id === "score" && m.by === "min")
                append({ k: "abilitySet", v, ability }, what.of.name + " " + v);
            if (what.id === "score" && m.by === "add") {
                const upper = part.mods.find(x => x.m === "num" && x.by === "max" && x.what.of === what.of);
                if (upper?.m === "num" && typeof upper.n === "number")
                    append({ k: "abilityAdd", v, ability, max: upper.n }, what.of.name + " +" + v + " до " + upper.n);
            }
            if (what === stats.ac && !item.ac)
                append({ k: "ac", v, ...(m.if?.length && { when: "noArmorNoShield" }) }, "КД +" + v);
            if (what === stats.prof)
                append({ k: "prof", v }, "Мастерство +" + v);
            if (what === stats.saves)
                append({ k: "save", v }, "Спасброски +" + v);
            if (what === stats.checks)
                append({ k: "check", v }, "Проверки +" + v);
            if (what === stats.spellAttack)
                append({ k: "spellAttack", v }, "Атаки заклинаниями +" + v);
            if (what === stats.spellDc)
                append({ k: "spellDc", v }, "Сл заклинаний +" + v);
        }
    function damage(parts, when = "") {
        for (const p of parts)
            for (const op of p.do ?? []) {
                if (op.do === "apply" && op.what.kind === "effect")
                    damage(op.what.parts, "Пока действует «" + op.what.name + "»");
                if (op.do !== "damage" || typeof op.n === "number" || op.n.n !== "dice" ||
                    typeof op.n.count !== "number" || typeof op.n.sides !== "number" || typeof op.type === "string")
                    continue;
                const dice = op.n.count + "d" + op.n.sides;
                const type = p.on && "kind" in p.on ? p.on.if?.find(c => c.if === "type") : undefined;
                const rule = type?.if === "type" && !("kind" in type.of) ? "Цель — " + type.of.map(t => t.name).join(" или ") : when;
                append({ k: "weaponExtra", dice, type: op.type.id, when: rule }, [op.type.name + " +" + dice.replace("d", "к"), rule].filter(Boolean).join(" · "));
            }
    }
    damage(item.skill?.parts ?? []);
    if (!mods.length)
        return;
    const base = item.ammo ? "ammunition" : item.base ? undefined :
        item.ac ? "armor" : item.place === "hand" && mods.some(m => m.k === "weapon" || m.k === "weaponExtra") ? "weapon" : undefined;
    const cite = "РМ с. " + item.page;
    return { mods, base, cite, ruleText: [...lines, cite].join(" · ") };
}
export const ITEM_EFFECTS = Object.fromEntries(Object.values(itemRules)
    .flatMap(i => { const row = describe(i); return row ? [[i.id, row]] : []; }));
