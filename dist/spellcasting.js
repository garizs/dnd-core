import { spendResource } from "./resources.js";
import { bonusSpellConflict, spellPayment } from "./spells.js";
import { slotChoices, spendSlot } from "./conditions.js";
import { wizardSpellFeature } from "./featureOptions.js";
import { spellEconomy } from "./acts.js";
import { economyBlocked, spendEconomy, turnMut, turnOf } from "./turn.js";
import { unproficientArmor } from "./rollcontext.js";
/** Pact Magic and Spellcasting slots are interchangeable (PHB 2014, Multiclassing). */
export function spellSlotSources(spell, c, sheet, classId) {
    if (!spell.level)
        return [];
    const out = [];
    const feature = classId === "wizard" && wizardSpellFeature(c, spell);
    if (feature === "mastery")
        out.push({ id: "mastery", kind: feature, level: spell.level, left: Infinity });
    if (feature === "signature") {
        const id = "signature-spell:" + spell.id;
        out.push({ id, kind: feature, level: 3, left: Math.max(0, 1 - (c.used[id] ?? 0)) });
    }
    for (const { source, level, left } of slotChoices(c, sheet, spell.level)) {
        if (source === "pact")
            out.push({ id: "pact", kind: "pact", level, left });
        else
            out.push({ id: `spellcasting:${level}`, kind: "spellcasting", level, left });
    }
    return out.sort((a, b) => a.level - b.level);
}
export function canRitualCast(l) {
    if (!l.spell.ritual)
        return false;
    if (l.ritualOnly)
        return true;
    if (l.resourceId || l.classId === "race" || l.classId.startsWith("owner:"))
        return false;
    if (l.classId === "warlock" && l.spell.id === "find-familiar" && l.always)
        return true;
    if (l.classId === "wizard")
        return true; // listed wizard spells are in the spellbook
    return ["bard", "cleric", "druid", "artificer"].includes(l.classId) && (l.prepared || l.always);
}
/** The bonus-action restriction applies to the entire turn, in either casting order.
 * Two action spells with Action Surge are legal; reactions on another turn are unaffected. */
export function bonusSpellBlocked(t, economy, level) {
    if (t.outsideTurn)
        return economy === "bonus" ? "Бонусное действие доступно только в свой ход." : null;
    if (!bonusSpellConflict(t.spells ?? [], { economy, level }))
        return null;
    return economy === "bonus"
        ? "В этом ходу уже было заклинание, отличное от заговора за 1 действие."
        : "После заклинания бонусным действием в этом ходу доступен только заговор за 1 действие.";
}
export function spellCastingBlocked(c, sheet, l, ritual = false) {
    if (c.toggles.rage)
        return "Во время ярости нельзя накладывать заклинания.";
    const armor = unproficientArmor(sheet);
    if (armor)
        return `Нет владения: ${armor.base.name}. Снимите доспех или щит, чтобы накладывать заклинания.`;
    if (ritual ? !canRitualCast(l) : l.ritualOnly)
        return ritual ? "Этот источник не позволяет накладывать заклинание ритуалом." : "Этот источник позволяет накладывать заклинание только ритуалом.";
    if (!ritual && l.spell.level > 0 && l.prepares && !l.prepared && !l.always)
        return "Сначала подготовьте заклинание после продолжительного отдыха.";
    const economy = ritual ? "action" : spellEconomy(l.spell.cast).economy;
    return bonusSpellBlocked(turnOf(c), economy, l.spell.level) ?? economyBlocked(turnOf(c), economy);
}
/** Revalidate against the latest character before spending anything. Returns the blocking reason. */
export function castSpell(c, sheet, l, sourceId, ritual = false) {
    const blocked = spellCastingBlocked(c, sheet, l, ritual);
    if (blocked)
        return blocked;
    const feature = l.classId === "wizard" ? wizardSpellFeature(c, l.spell) : null;
    const castLevel = spellPayment({ ...l.spell, feature, resourceId: l.resourceId, fixedSlot: l.fixedSlot }, ritual, ritual || l.resourceId || !l.spell.level ? null : sourceId ?? null, {
        resource(id, signature) {
            const resource = signature ? { max: 1, unlimited: false } : sheet.resources.find(r => r.id === id);
            if (!resource)
                return false;
            const used = spendResource({ ...resource, used: c.used[id] ?? 0 });
            if (used === undefined)
                return false;
            if (!resource.unlimited)
                c.used[id] = used;
            return true;
        },
        slot(minimum, chosen) {
            const slot = slotChoices(c, sheet, minimum).find(s => (s.source === "pact" ? "pact" : s.level) === chosen);
            return slot && spendSlot(c, sheet, slot) ? slot.level : "access";
        },
    });
    if (typeof castLevel !== "number")
        return l.resourceId ? "Использования закончились до отдыха." : "Нет доступной ячейки выбранного источника.";
    if (l.spell.conc) {
        c.concentration = l.spell.id;
        c.concentrationSlot = castLevel;
    }
    const turn = turnMut(c);
    const economy = ritual ? "action" : spellEconomy(l.spell.cast).economy;
    spendEconomy(turn, economy, l.spell.name);
    if (!turn.outsideTurn)
        (turn.spells ??= []).push({ economy, level: l.spell.level });
    return null;
}
