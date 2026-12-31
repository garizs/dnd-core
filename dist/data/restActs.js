const page = (book, page) => ({ source: { book, page } });
export const restActs = {
    "arcane-recovery#0": page("PHB RU", 115),
    "natural-recovery#0": page("PHB", 68),
    "forge-blessing-of-the-forge#0": page("XGE", 33),
};
export const restAct = (card) => Object.hasOwn(restActs, card) ? restActs[card] : undefined;
/** PHB RU, с. 54. Кость зависит от уровня барда, его карточка уже выбрана листом. */
const songs = { "song-of-rest-d6#0": 6, "song-of-rest-d8#0": 8, "song-of-rest-d10#0": 10, "song-of-rest-d12#0": 12 };
export const sings = (cards, die) => cards.some(({ id }) => songs[id] === die);
export const meditationMinutes = 30; // PHB, с. 78
export const recoveryRules = {
    "arcane-recovery": { slotsOf: "wizard", perDay: true }, // PHB RU, с. 115
    "act:natural-recovery": { slotsOf: "druid" }, // PHB, с. 68
    "ki": { meditation: meditationMinutes },
    "sorcery-points": { partial: { short: 4, full: 20 } }, // PHB, с. 102
    "war-magic-power-surge": { partial: { short: 1, long: 1, empty: true } }, // XGE, с. 59
    "abjuration-arcane-ward": { partial: { short: 0, long: 0 } }, // PHB RU, с. 117: защита кончается, создаёт её новое заклинание
};
export const recoveryRule = (id) => Object.hasOwn(recoveryRules, id) ? recoveryRules[id] : undefined;
/** Транс сокращает отдых, отсутствие потребности во сне само по себе его не сокращает. */
export const sleepTraits = {
    trance: { minutes: 240, sleep: 240 }, // PHB, с. 23. SRD 5.1, Elf, Trance.
    // Совместимость с прежними записями листа (rules/rest.ts, needsSleep). У таких героев
    // нет обязательного сна. Срок прежний, обычный долгий отдых PHB, с. 186.
    "sentrys-rest": { minutes: 480, sleep: 0 },
    "deathless-nature": { minutes: 480, sleep: 0 },
    "constructed-resilience": { minutes: 480, sleep: 0 },
};
