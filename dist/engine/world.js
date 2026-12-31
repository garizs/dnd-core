export function own(values, key) {
    return Object.hasOwn(values, key) ? values[key] : undefined;
}
export function never(x) { throw new Error("Неизвестный вид механики " + JSON.stringify(x)); }
export const freshTurn = (overrides = {}) => ({
    action: 1, bonus: 1, reaction: 1, attacks: 0, moved: 0, legendary: 0, trail: [], attacked: [], hurt: 0, spells: [], ...overrides,
});
export function actor(id, init = {}) {
    const hp = init.hp ?? init.maxHp ?? 10;
    return { id, name: id, position: { x: 0, y: 0 }, side: id, type: "humanoid", kinds: [], size: "medium", level: 1, hp,
        maxHp: init.maxHp ?? hp, temp: 0, failed: 0, success: 0, speed: { walk: 30 }, senses: {}, initiative: 0,
        scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, saves: {}, skills: {}, trained: [], expertise: [],
        known: [], items: [], stock: {}, slots: {}, slotMax: { ...init.slots }, diceLeft: init.level ?? 1, turn: freshTurn(), ...init };
}
export function initial(actors, order = actors.map(a => a.id)) {
    if (new Set(actors.map(a => a.id)).size !== actors.length)
        throw new Error("Два участника с одним номером");
    return { actors: Object.fromEntries(actors.map(a => [a.id, a])), active: [],
        clock: { current: order[0] ?? "", order: [...order], turn: 1, round: 1, elapsed: 0, sequence: 0, marks: [] } };
}
