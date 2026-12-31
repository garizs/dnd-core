// PHB RU, с. 93. Указание пути и собственную реакцию зверя за приказ не считаем.
export const pet = "beast-master-rangers-companion", training = "beast-master-exceptional-training";
const attack = pet + "#0";
const quick = [training + "#0", training + "#1"];
const orders = [pet + "#1", pet + "#2", ...quick];
/** Приказ быстрее отдать, у зверя по-прежнему одно действие. Проверяем оба порядка. */
export function conflictingOrder(id, once) {
    return (id === attack || orders.includes(id)) && commanded(once) || quick.includes(id) && !!once?.[training];
}
/** Все приказы тратят одно действие. Ключ тот же, что в прежних сохранениях после удара. */
export function companionOrder(id, once) {
    return orders.includes(id) ? { ...once, [pet]: 1 } : undefined;
}
export function commanded(once = {}) {
    return !!once[pet];
}
/** Удар вслед в ход следопыта не тратит действие зверя, но исключает быстрый приказ даже при промахе. */
export function petReaction(rule, cards = [], once) {
    return rule === pet && cards.some(c => quick.includes(c.id)) ? { ...once, [training]: 1 } : undefined;
}
/** PHB RU, с. 93 и решение стола о звере. TCE RU, с. 17, 23, 30, 36.
 * Спутник без приказа уклоняется. Если хозяин без сознания, independent даёт
 * спутнику собственный ход. Смерть хозяина проверяется отдельно. */
export const steel = "battle-smith-steel-defender", servant = "infusion-homunculus-servant";
export const permanentCompanions = [pet, steel, servant];
export const permanentCompanion = (rule) => permanentCompanions.some(id => id === rule);
/** TCE RU, с. 30. Выбор в начале хода каждого существа, в том числе самого предмета. */
const dancer = "college-of-creation-animating-performance", dance = "irrepressible-dance", name = "Безудержный танец";
const pace = (flat) => ({ always: [{ kind: "apply", effect: {
                key: dance, name, art: "feature:" + dancer, conditions: [], mods: [{ stat: "speed", flat }], until: [{ edge: { of: "target", at: "turnEnd" }, skip: 0 }],
            } }] });
const steps = {
    id: dance, name, source: { book: "TCE RU", page: 30 }, when: { kind: "event", trigger: "turnStart", by: "all", ask: true },
    cost: [], if: { capable: true }, target: { kind: "creature", count: 1, who: "any", reach: 10, sight: false },
    choose: [{ key: "pace", from: ["up", "down"], names: { up: "+10 фт", down: "−10 фт" } }],
    outcome: pace(10), alt: { pace: { down: pace(-10) } },
};
const life = {
    [pet]: { base: 0, level: 4, int: false },
    [steel]: { base: 2, level: 5, int: true },
    [servant]: { base: 1, level: 1, int: true },
};
/** PHB RU, с. 93. TCE RU, с. 17, 23. Передаётся уровень класса хозяина. */
export function companionMaximum(id, level, intelligence, printed = 0) {
    const rule = life[id];
    return Math.max(1, printed, rule.base + rule.level * level + (rule.int ? intelligence : 0));
}
const companions = new Map([
    [pet, { independent: "beast" }],
    [steel, { independent: "card", dies: true }],
    [servant, { independent: "card", dies: true }],
    [dancer, { dies: true, replies: [steps] }],
    ["wildfire-summon-wildfire-spirit", { dies: true }],
]);
export const companionRule = (rule) => companions.get(rule);
export const diesWithMaster = (rule) => !!companionRule(rule)?.dies;
