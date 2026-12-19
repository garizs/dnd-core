import { abilitySlot, slotId, economyUse, nextAttack, planAbility } from "./actions.js";
export const ATTACK_ACTION = "Атака";
export const turnOf = (c) => c.turn ?? {};
/** mutable access inside store.update */
export const turnMut = (x) => (x.turn ??= {});
export function newTurn(x) {
    const active = x.turn?.revelation;
    x.turn = active && active.rounds > 1 ? { revelation: { ...active, rounds: active.rounds - 1 } } : {};
}
/**
 * Spend an economy slot on something. Returns a hint when the slot was already taken (the spend
 * still happens: the player knows better — a readied action, a house rule, a mistake to undo).
 */
export function spendEconomy(t, economy, label) {
    if (economy === "action") {
        if (!t.action) {
            t.action = label;
            return null;
        }
        if (economyUse(t, economy) === "extra") {
            t.extraActions -= 1;
            t.action = `${t.action}, ${label}`;
            return null;
        }
        const was = t.action;
        t.action = `${t.action}, ${label}`;
        return `действие уже ушло на «${was}»`;
    }
    if (economy === "bonus") {
        const was = t.bonus;
        t.bonus = was ? `${was}, ${label}` : label;
        return was ? `бонусное действие уже ушло на «${was}»` : null;
    }
    if (economy === "reaction") {
        const was = t.reaction;
        t.reaction = was ? `${was}, ${label}` : label;
        return was ? `реакция уже ушла на «${was}» (она вернётся в начале вашего хода)` : null;
    }
    return null;
}
/**
 * The slot is already spent this turn: an action (unless Action Surge gave one more), the bonus
 * action, the reaction. Free it by tapping the slot in the turn strip or with «Новый ход».
 */
export function economyBlocked(t, economy) {
    const result = economyUse(t, economy);
    if (result === "outside")
        return "это доступно только в ваш ход";
    if (result !== "spent")
        return null;
    if (economy === "action")
        return `действие уже потрачено: ${spentLabel(t.action)}`;
    if (economy === "bonus")
        return `бонусное уже потрачено: ${spentLabel(t.bonus)}`;
    if (economy === "reaction")
        return `реакция уже потрачена: ${spentLabel(t.reaction)}`;
    return null;
}
/** "Атака, Атака, Рывок" → "Атака ×2, Рывок" (what a slot went to, repeats counted) */
export function spentLabel(s) {
    const n = new Map();
    for (const x of s.split(", "))
        n.set(x, (n.get(x) ?? 0) + 1);
    return [...n].map(([x, k]) => (k > 1 ? `${x} ×${k}` : x)).join(", ");
}
/**
 * One attack roll from the attack list. Takes, in order: an attack of the Attack action already
 * started, a granted bonus attack (Flurry of Blows), or starts the Attack action.
 */
export function attackStep(t, perAction, kind = "unarmed") {
    if (t.outsideTurn)
        return { from: "none", n: 0, of: perAction, hint: "чужой ход — атака не тратит действие вашего хода" };
    const inAttack = t.action === ATTACK_ACTION || t.action?.endsWith(`, ${ATTACK_ACTION}`);
    const step = nextAttack({ attacking: !!inAttack, attacks: t.attacks, pool: t.pool }, perAction, kind);
    if (step.from === "continue") {
        t.attacks = step.attacks;
        return { from: "action", n: t.attacks, of: perAction, hint: null };
    }
    if (step.from === "pool" && t.pool) {
        t.pool.left = step.left;
        const label = t.pool.label;
        if (t.pool.left === 0)
            t.pool = null;
        return { from: "pool", n: 0, of: 0, hint: label };
    }
    if (!economyBlocked(t, "action")) {
        spendEconomy(t, "action", ATTACK_ACTION);
        t.attacks = 1;
        return { from: "action", n: 1, of: perAction, hint: null };
    }
    // the action is spent and no granted attacks are left: the roll is outside the turn
    // (an opportunity attack, a readied attack) and changes nothing in it
    return {
        from: "none",
        n: 0,
        of: perAction,
        hint: inAttack ? `все атаки действия Атака (${perAction}) уже сделаны` : `действие уже потрачено: ${t.action}`,
    };
}
/** Action Surge and the like: one more action this turn */
export function addAction(t) {
    t.extraActions = (t.extraActions ?? 0) + 1;
}
export function usedThisTurn(t, id) {
    return t.once?.[id] ?? 0;
}
export function markOnce(t, id) {
    t.once = { ...(t.once ?? {}), [id]: (t.once?.[id] ?? 0) + 1 };
}
export function cardPlan(t, card, attacks, raging, reminders) {
    return planAbility(card, { ...t, turn: t.outsideTurn ? "other" : "own", raging,
        attacking: t.action?.split(", ").at(-1) === ATTACK_ACTION }, attacks, reminders);
}
export function applyCardPlan(t, card, plan) {
    const hint = spendEconomy(t, card.economy, card.name);
    if (plan.once)
        t.once = plan.once;
    if (plan.pool)
        t.pool = { ...plan.pool, label: card.name };
    if (plan.extraActions)
        t.extraActions = plan.extraActions;
    return hint;
}
/** Recheck a whole hit before mutating the store, including shared
 * allowances and a pact slot reserved for either or both smites. */
export function planHit(t, cards, attacks, raging, slots, smite) {
    const next = { ...t };
    const available = slots.map(slot => ({ ...slot }));
    const selected = [];
    for (const card of cards) {
        const plan = cardPlan(next, card, attacks, raging, false);
        if (typeof plan === "string" || economyBlocked(next, card.economy))
            return;
        applyCardPlan(next, card, plan);
        const cost = card.cost;
        if (cost && "slot" in cost) {
            const slot = abilitySlot(available, card.key, cost.slot, card.key === "divine-smite" && smite ? slotId(smite) : undefined);
            if (!slot || (card.key === "divine-smite" && smite?.level !== slot.level))
                return;
            slot.left--;
            selected.push({ card, slot });
        }
        else
            selected.push({ card, slot: null });
    }
    return { next, selected };
}
