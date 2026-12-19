import { spellFormula, spellRule, effectDiceCount } from "./combatSpells.js";
import { formatDice } from "./notation.js";
import { cantripCount } from "./spells.js";
import { totalLevel } from "./progression.js";
import { abilityShort, calc } from "./derive.js";
import { add, average, dice, flat, maximum, parseDice, scale } from "./dice.js";
import { evalExpr } from "./effects.js";
const eff = (kind, expr, type, extra = {}) => ({
    kind, expr, type, count: 1, parts: [formatDice(expr)], ...extra,
});
export const SPELL_OVERRIDES = {
    "eldritch-blast": {
        effects: ({ charLevel }) => [
            eff("damage", dice(1, 10), "force", { count: cantripCount(charLevel), countLabel: "луч" }),
        ],
    },
    "scorching-ray": {
        effects: ({ slot }) => [eff("damage", dice(2, 6), "fire", { count: 3 + Math.max(0, slot - 2), countLabel: "луч" })],
    },
    "magic-missile": {
        effects: ({ slot }) => [eff("damage", add(dice(1, 4), flat(1)), "force", { count: effectDiceCount(spellRule("magic-missile"), slot, 0), countLabel: "снаряд" })],
    },
    "flame-strike": {
        effects: ({ slot }) => {
            const up = Math.max(0, slot - 5);
            return [
                eff("damage", dice(4, 6), "fire"),
                eff("damage", dice(4, 6), "radiant"),
                ...(up ? [eff("damage", dice(up, 6), null, { note: "к огню или излучению, на выбор" })] : []),
            ];
        },
    },
    sleep: {
        effects: ({ slot }) => [eff("pool", dice(5 + 2 * Math.max(0, slot - 1), 8), null, { note: "сумма хитов существ, которые засыпают" })],
    },
    "prismatic-spray": {
        effects: () => [eff("damage", dice(10, 6), null, { note: "тип урона по цвету луча (к8)" })],
    },
    "spirit-guardians": {
        effects: ({ slot }) => [eff("damage", dice(3 + Math.max(0, slot - 3), 8), "radiant", { note: "излучением, у злых персонажей некротической энергией" })],
    },
    "hunters-mark": {
        effects: () => [eff("rider", dice(1, 6), null, { note: "дополнительно к каждому попаданию оружием по цели" })],
    },
    weird: {
        effects: () => [eff("damage", dice(4, 10), "psychic", { note: "в конце каждого хода испуганного существа" })],
    },
    "spike-growth": {
        effects: () => [eff("damage", dice(2, 4), "piercing", { note: "за каждые 5 футов перемещения" })],
    },
    "false-life": {
        effects: ({ slot }) => [eff("temp", add(dice(1, 4), flat(4 + 5 * Math.max(0, slot - 1))), null)],
    },
    aid: {
        effects: ({ slot }) => [eff("hpmax", flat(5 + 5 * Math.max(0, slot - 2)), null, { note: "до трёх существ" })],
    },
    "heroes-feast": {
        effects: () => [eff("hpmax", dice(2, 10), null)],
    },
    "enhance-ability": {
        effects: () => [eff("temp", dice(2, 6), null, { note: "только вариант «Выносливость медведя»" })],
    },
};
/** Pick the entry with the largest key not above `level` ("2": "3d6", "4": "4d6" -> slot 3 = 3d6). */
export function pickByLevel(table, level) {
    const keys = Object.keys(table).map(Number).filter((k) => k <= level).sort((a, b) => b - a);
    return keys.length ? table[String(keys[0])] ?? null : null;
}
function ancestryDamageType(choiceIds) {
    const id = choiceIds.find((x) => x.startsWith("dragon-ancestor-"));
    const m = id ? /---(\w+)-damage$/.exec(id) : null;
    return m?.[1] ?? null;
}
export function spellSlotOptions(spell, sheet, _classId) {
    if (spell.level === 0)
        return [0];
    const opts = new Set();
    if (sheet.pact) {
        if (sheet.pact.level >= spell.level)
            opts.add(sheet.pact.level);
    }
    sheet.slots.forEach((n, i) => {
        if (n > 0 && i + 1 >= spell.level)
            opts.add(i + 1);
    });
    if (!opts.size)
        opts.add(spell.level);
    return [...opts].sort((a, b) => a - b);
}
export function computeSpell(spell, c, sheet, opts = {}) {
    const featureIds = new Set(sheet.features.map((f) => f.feature.id));
    const has = (id) => featureIds.has(id);
    const classId = opts.classId ?? c.spells.find((s) => s.id === spell.id)?.classId ?? sheet.casting.find((k) => spell.classes.includes(k.classId))?.classId ?? sheet.casting[0]?.classId ?? null;
    const caster = sheet.casting.find((k) => k.classId === classId) ?? null;
    const ability = caster?.ability ?? null;
    const abilityMod = ability ? sheet.mods[ability] : 0;
    const slotOptions = spellSlotOptions(spell, sheet, classId);
    const slot = spell.level === 0 ? 0 : Math.max(spell.level, opts.slot ?? slotOptions[0] ?? spell.level);
    const charLevel = totalLevel(c);
    const notes = [];
    const attack = spell.attack && caster ? caster.attack : null;
    const save = spell.save && caster ? { ability: spell.save.ability, dc: caster.dc, success: spell.save.success } : null;
    // ---- base effects ----
    let effects = [];
    const override = SPELL_OVERRIDES[spell.id];
    const vars = { MOD: abilityMod };
    // SRD 5.1 pp. 100–101. The trusted instant effects use the exact same
    // formula as combat. Preserve catalogue-specific multi-part and rider effects.
    const rule = spellRule(spell.id);
    const printed = rule && rule.level === spell.level ? spellFormula({ id: spell.id, mod: abilityMod }, slot, charLevel) : null;
    if (override) {
        effects = override.effects({ slot: slot || spell.level, charLevel });
    }
    else {
        for (const d of spell.dmg ?? []) {
            const raw = spell.level === 0 && d.char ? pickByLevel(d.char, charLevel) : d.slot ? pickByLevel(d.slot, slot) : d.char ? pickByLevel(d.char, charLevel) : null;
            if (!raw)
                continue;
            const expr = parseDice(printed && rule?.type === d.type && spell.dmg?.length === 1 ? printed : raw, vars);
            const parts = [formatDice(parseDice(raw.replace(/\s*\+\s*MOD/, ""), vars))];
            if (/MOD/.test(raw) && ability)
                parts.push(`${abilityMod >= 0 ? "+" : "−"}${Math.abs(abilityMod)} (${abilityShort(ability)})`);
            effects.push({ kind: "damage", expr, count: 1, type: d.type, parts });
        }
        if (spell.heal) {
            const raw = pickByLevel(spell.heal, slot || spell.level);
            if (raw) {
                const expr = parseDice(printed && rule?.type === "heal" ? printed : raw, vars);
                const parts = [formatDice(parseDice(raw.replace(/\s*\+\s*MOD/, ""), vars))];
                if (/MOD/.test(raw) && ability)
                    parts.push(`${abilityMod >= 0 ? "+" : "−"}${Math.abs(abilityMod)} (${abilityShort(ability)})`);
                effects.push({ kind: "heal", expr, count: 1, type: null, parts });
            }
        }
    }
    // ---- feature modifiers ----
    const baseExpressions = effects.map((effect) => effect.expr);
    if (spell.id === "eldritch-blast" && has("eldritch-invocation-agonizing-blast")) {
        // "When you cast eldritch blast, add your Charisma modifier to the damage it deals on a hit."
        for (const e of effects) {
            e.expr = add(e.expr, flat(sheet.mods.cha));
            e.parts.push(`${sheet.mods.cha >= 0 ? "+" : "−"}${Math.abs(sheet.mods.cha)} (Мучительный взрыв, ХАР)`);
        }
    }
    if (spell.id === "eldritch-blast" && has("eldritch-invocation-repelling-blast")) {
        notes.push("Отталкивающий взрыв: при попадании можете оттолкнуть цель от себя на расстояние до 10 футов по прямой.");
    }
    const firstDamage = effects.find((e) => e.kind === "damage");
    if (firstDamage && classId === "wizard" && spell.school === "evocation" && has("empowered-evocation")) {
        // "add your Intelligence modifier to one damage roll of any wizard evocation spell you cast"
        firstDamage.expr = add(firstDamage.expr, flat(sheet.mods.int));
        firstDamage.parts.push(`+${sheet.mods.int} (Усиленное воплощение, ИНТ)`);
        if (firstDamage.count > 1)
            notes.push("Усиленное воплощение добавляется к одному броску урона, не к каждому лучу.");
    }
    if (has("potent-cantrip") && spell.level === 0 && spell.save) {
        notes.push("Мощный заговор: при успешном спасброске цель получает половину урона заговора, если он есть, и избегает его дополнительных эффектов.");
    }
    if (has("elemental-affinity") && classId === "sorcerer") {
        const t = ancestryDamageType(c.choices["dragon-ancestor"] ?? []);
        const target = effects.find((e) => e.kind === "damage" && e.type === t);
        if (target) {
            // "add your Charisma modifier to one damage roll of that spell"
            target.expr = add(target.expr, flat(sheet.mods.cha));
            target.parts.push(`+${sheet.mods.cha} (Родство со стихией, ХАР)`);
            notes.push("Родство со стихией: можно потратить 1 единицу чародейства, чтобы получить сопротивление этому типу урона на 1 час.");
        }
    }
    const healing = effects.find((e) => e.kind === "heal");
    if (healing && has("disciple-of-life") && spell.level >= 1) {
        // "the creature regains additional hit points equal to 2 + the spell's level"
        const bonus = 2 + slot;
        healing.expr = add(healing.expr, flat(bonus));
        healing.parts.push(`+${bonus} (Последователь жизни: 2 + уровень ${slot})`);
    }
    if (healing && has("supreme-healing")) {
        // "you instead use the highest number possible for each die"
        const max = maximum(healing.expr);
        healing.parts.push(`= ${max} (Высшее исцеление: кубы на максимум)`);
        healing.expr = flat(max);
    }
    if (healing && has("blessed-healer") && spell.level >= 1)
        notes.push(`Благословенный целитель: если лечите другого, сами восстанавливаете ${2 + slot} хитов.`);
    // ---- book features (data/books): Potent Spellcasting, Empowered Healing-style bonuses ----
    for (const { e, owner, vars } of sheet.spellEffects) {
        const v = evalExpr(e.value, { ...vars, slot });
        if (!v)
            continue;
        const sign = `${v > 0 ? "+" : "−"}${Math.abs(v)} (${owner})`;
        if (e.k === "cantripDamage") {
            const target = spell.level === 0 && (!e.classId || e.classId === classId) ? effects.find((x) => x.kind === "damage") : undefined;
            if (target) {
                target.expr = add(target.expr, flat(v));
                target.parts.push(sign);
            }
        }
        else if (e.k === "spellDamage") {
            const ok = (!e.classId || e.classId === classId) && (!e.school || e.school === spell.school) && (!e.spells || e.spells.includes(spell.id));
            const target = ok ? effects.find((x) => x.kind === "damage" && (!e.damageType || x.type === e.damageType)) : undefined;
            if (target) {
                target.expr = add(target.expr, flat(v));
                target.parts.push(sign);
                if (e.note)
                    notes.push(`${owner}: ${e.note}`);
            }
        }
        else if (e.k === "healBonus") {
            if (healing && spell.level >= (e.minLevel ?? 1)) {
                healing.expr = add(healing.expr, flat(v));
                healing.parts.push(sign);
            }
        }
    }
    // Modifier rules above replace expressions, or add a ruling to notes.
    // Generic critical/concentration hints below do not change the spell.
    const manual = notes.length > 0 || effects.some((effect, i) => effect.expr !== baseExpressions[i]);
    if (spell.attack === "melee" || spell.attack === "ranged") {
        if (sheet.critFrom < 20)
            notes.push(`Критическое попадание на ${sheet.critFrom}–20 относится только к атакам оружием.`);
    }
    if (spell.conc && c.concentration && c.concentration !== spell.id)
        notes.push("Вы уже концентрируетесь на другом заклинании: новое прервёт его.");
    return {
        spell,
        classId,
        ability,
        slot,
        slotOptions,
        attack,
        save,
        effects,
        ...(manual ? { manual } : {}),
        notes,
    };
}
/** Total for one effect across all its instances */
export function effectTotal(e) {
    return scale(e.expr, e.count);
}
export function effectAverage(e) {
    return average(effectTotal(e));
}
export { calc };
