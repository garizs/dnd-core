import { personalWorld } from "./heroPrevious.js";
import { resolve } from "./battle.js";
import { applyChanges } from "./changes.js";
import { cards } from "./forecast.js";
import { canJoin, heroActor, heroAfter } from "./hero.js";
export function outside(book, p, character, previous) {
    const id = previous ? "self" : p.characterId;
    const world = personalWorld(book, heroActor(book, id, p, { character }), previous);
    const offers = canJoin(p) ? cards(world, id, true) : [];
    const rows = offers.map(({ id, name, art, category, part, costs, level, reason, command }) => ({ id, name, art, category, part, costs, level, reason, source: command.magic, item: command.item }));
    function use(card, answers = {}) {
        const row = offers.find(e => e.id === card);
        if (!row || row.reason)
            return { reason: row?.reason ?? "Нет действия" };
        const result = resolve(world, row.command, answers);
        if (result.kind === "ask")
            return { question: result.questions[0], reason: "Требуется выбор" };
        if (result.kind === "invalid")
            return { reason: result.reason };
        const state = applyChanges(world.state, result.changes), actor = state.actors[id];
        const after = heroAfter(p, actor, state.active);
        const held = actor.focus && state.active.find(e => e.source === id && e.focus === actor.focus);
        const feature = held && held.origin.startsWith("skill:") ? {
            id: held.origin.slice(6), name: row.name, rounds: held.expiry.find(e => e.rounds !== undefined)?.rounds,
        } : undefined;
        if (!held)
            after.concentration = p.concentration;
        return { after, feature, state };
    }
    return { cards: rows, use };
}
