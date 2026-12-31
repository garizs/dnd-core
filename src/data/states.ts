// 14 состояний и истощение. PHB RU, с. 290–292, английский текст: SRD 5.1, Appendix PH-A.
// Это данные: ветки кода по имени состояния нет, всё влияние записано теми же Mod, что у заклинаний.
import type { Condition, Imposed, Mod } from "../mechanic.js";

export interface State {
  name: string;
  /** Как его называют, когда снимают: «Можно снять: отравление». Есть у тех, которые снимают умения героев. */
  noun?: string;
  /** Печатная страница PHB RU. */
  page: number;
  mods: Mod[];
  /** Состояния, которые входят в это целиком. */
  also?: Condition[];
  /** Падает ничком и роняет то, что держит. Лежать остаётся и после того, как очнётся. */
  falls?: true;
  /** Кончается, когда источник недееспособен. */
  needsAbleSource?: true;
}

export const unseenAttacker: Mod = { against: "attack", mode: "advantage" };
const still: Mod[] = [{ stat: "speed", times: 0 }, { forbid: ["move"] }], helpless: Mod[] = [{ autoFail: ["str", "dex"] }, { against: "attack", mode: "advantage" }];
const speechless: Mod = { forbid: ["speak"] }, close: Mod = { crit: "within5" };

export const states: Record<Condition, State> = {
  blinded: { name: "Ослеплённый", noun: "слепота", page: 291, mods: [{ to: ["attack"], mode: "disadvantage" }, unseenAttacker, { failCheck: ["sight"] }] },
  charmed: { name: "Очарованный", noun: "очарование", page: 292, mods: [{ forbid: ["attackSource"] }, { against: "social", mode: "advantage" }] },
  deafened: { name: "Оглохший", noun: "глухота", page: 290, mods: [{ failCheck: ["hearing"] }] },
  frightened: { name: "Испуганный", noun: "испуг", page: 290, mods: [{ to: ["attack", "check"], mode: "disadvantage", when: { source: "visible" } }, { forbid: ["approachSource"] }] },
  grappled: { name: "Схваченный", page: 292, mods: [{ stat: "speed", times: 0 }], needsAbleSource: true },
  incapacitated: { name: "Недееспособный", page: 290, mods: [{ forbid: ["action", "bonus", "reaction"] }] },
  invisible: { name: "Невидимый", page: 290, mods: [{ to: ["attack"], mode: "advantage", when: { unseen: true } }, { against: "attack", mode: "disadvantage", when: { unseen: true } }] },
  paralyzed: { name: "Парализованный", noun: "паралич", page: 292, also: ["incapacitated"], mods: [...still, speechless, ...helpless, close] },
  petrified: { name: "Окаменевший", page: 291, also: ["incapacitated"], mods: [...still, speechless, ...helpless,
    { damage: "all", how: "resist" }, { damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }] },
  poisoned: { name: "Отравленный", noun: "отравление", page: 291, mods: [{ to: ["attack", "check"], mode: "disadvantage" }] },
  prone: { name: "Сбитый с ног", page: 292, mods: [{ to: ["attack"], mode: "disadvantage" }, { move: "crawl" },
    { against: "attack", mode: "advantage", when: { attacker: "within5" } }, { against: "attack", mode: "disadvantage", when: { attacker: "beyond5" } }] },
  restrained: { name: "Опутанный", page: 291, mods: [{ stat: "speed", times: 0 }, { to: ["attack"], mode: "disadvantage" },
    { against: "attack", mode: "advantage" }, { to: ["save"], ability: "dex", mode: "disadvantage" }] },
  stunned: { name: "Ошеломлённый", noun: "ошеломление", page: 292, also: ["incapacitated"], mods: [...still, ...helpless] },
  unconscious: { name: "Бессознательный", page: 290, also: ["incapacitated"], falls: true, mods: [...still, speechless, ...helpless, close] },
};
export const conditions = Object.keys(states) as Condition[];
/** Незнакомое состояние из старого сохранения влияния не имеет, но и не ломает расчёт. */
export const stateOf = (id: string): State | undefined => Object.hasOwn(states, id) ? states[id as Condition] : undefined;

/** Общая часть беспомощных состояний: нет действий и реакций, концентрация обрывается (PHB RU, с. 203 и 290). */
export const incapable: Condition = "incapacitated";
/** Состояние, в котором остаётся упавший. */
export const lying: Condition = "prone";
/** Состояние на нуле хитов (PHB RU, с. 197). */
export const senseless: Condition = "unconscious";
/** Состояние вместе с теми, что входят в него. */
export const wholeState = (id: Condition): Condition[] => [id, ...stateOf(id)?.also ?? []];
/** Состояние ничего не значит без источника: «Схваченный», «Испуганный», «Очарованный». Следует из данных выше. */
export const needsSource = (id: Condition): boolean => !!stateOf(id)?.needsAbleSource || !!stateOf(id)?.mods.some(m =>
  ("when" in m && !!m.when?.source) || ("forbid" in m && m.forbid.some(f => f === "approachSource" || f === "attackSource")));

/** Истощение, PHB RU, с. 291. Действует ступень и все прежние. Шестая — смерть, влияния у неё нет. */
export const exhaustionSteps: readonly Mod[] = [
  { label: "Истощение 1+", to: ["check"], mode: "disadvantage" }, { label: "Истощение 2+", stat: "speed", times: .5 },
  { label: "Истощение 3+", to: ["attack", "save"], mode: "disadvantage" }, { label: "Истощение 4+", stat: "hpMax", times: .5 },
  { label: "Истощение 5+", stat: "speed", times: 0 },
];
export const exhaustionDeath = 6;
export const exhaustionMods = (level: number): Mod[] => exhaustionSteps.slice(0, Math.max(0, level));
const tired = "exhaustion";
export const exhaustion = (level: number): Imposed & { power: number } => ({ key: tired, name: "Истощение " + level, art: "condition:exhaustion",
  power: level, mods: exhaustionMods(level), conditions: [], until: [{ manual: true }] });
export const isExhaustion = (e: { key: string }) => e.key === tired;