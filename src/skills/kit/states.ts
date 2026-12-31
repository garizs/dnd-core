// 14 состояний и истощение: свои имена, а внутри те же влияния, что у любого эффекта. PHB RU, с. 290–292; SRD 5.1, Appendix PH-A.
import { actor, bearer, dex, poison, skills, source, str } from "./things.js";
import { able, any, beyond, same, sees, stacksFrom, within } from "./needs.js";
import { adv, autoFail, ban, crawl, dis, immuneDamage, immuneTo, multiply, resist, speedSet, speedTimes, state, stats, unseen, weapon, type Effect } from "./effect.js";
import { kill, move, type Part } from "./part.js";
import { auto, on } from "./time.js";
const { save, attack, checks, incoming, saves, maxHp } = stats;

const still = [speedSet(0), ban(["move"])], helpless = [autoFail(save(str)), autoFail(save(dex)), adv(incoming)];
/** Любое попадание из пяти футов — критическое. */
const close = weapon("any", { critFrom: 0 }, within(5, actor, bearer));

const blinded = state({ id: "blinded", name: "Ослеплён", mods: [ban(["see"]), dis(attack), adv(incoming)] });
const charmed = state({ id: "charmed", name: "Очарован", mods: [ban(["attack"], source), adv(stats.check(skills.persuasion)), adv(stats.check(skills.deception)), adv(stats.check(skills.intimidation)), adv(stats.check(skills.performance))] });
const deafened = state({ id: "deafened", name: "Оглох", mods: [ban(["hear"])] });
const frightened = state({ id: "frightened", name: "Испуган", mods: [dis(attack, sees(bearer, source)), dis(checks, sees(bearer, source)), ban(["approach"], source)] });
// Мастер ставит захват и без захватчика. Тогда держать может что угодно, и своя недееспособность его не снимает.
const grappled = state({ id: "grappled", name: "Схвачен", mods: [speedSet(0)], needs: [any(able(source), same(source, bearer))] });
const incapacitated = state({ id: "incapacitated", name: "Недееспособен", mods: [ban(["action", "bonus", "reaction", "concentrate"])] });
const invisible = state({ id: "invisible", name: "Невидим", mods: [unseen(), adv(attack), dis(incoming)] });
const paralyzed = state({ id: "paralyzed", name: "Парализован", with: [incapacitated], mods: [...still, ban(["speak"]), ...helpless, close] });
const poisoned = state({ id: "poisoned", name: "Отравлен", mods: [dis(attack), dis(checks)] });
const petrified = state({ id: "petrified", name: "Окаменел", with: [incapacitated], mods: [...still, ban(["speak", "see", "hear"]), ...helpless, resist("all"), immuneDamage([poison]), immuneTo([poisoned]), immuneTo("disease"), immuneTo("aging")] });
const prone = state({ id: "prone", name: "Сбит с ног", mods: [crawl, dis(attack), adv(incoming, within(5, actor, bearer)), dis(incoming, beyond(5, actor, bearer))] });
const restrained = state({ id: "restrained", name: "Опутан", mods: [speedSet(0), dis(attack), adv(incoming), dis(save(dex))] });
const stunned = state({ id: "stunned", name: "Ошеломлён", with: [incapacitated], mods: [...still, ban(["speak"]), ...helpless] });
const falls: Part = { name: "Упасть", how: auto, on: on.applied(bearer), do: [move("drop", 0, { to: bearer })] };
const unconscious = state({ id: "unconscious", name: "Без сознания", with: [incapacitated], mods: [...still, ban(["speak", "senses"]), ...helpless, close], parts: [falls] });
/** PHB, с. 189. Наложение до конца первого хода. */
const caughtUnaware = state({ id: "surprised", name: "Застигнут врасплох", nature: "surprise", mods: [ban(["action", "bonus", "reaction", "move"])], ends: [on.turnEnd(bearer)] });
export const conditions = { surprised: caughtUnaware, blinded, charmed, deafened, frightened, grappled, incapacitated, invisible, paralyzed, petrified, poisoned, prone, restrained, stunned, unconscious } as const;

/** Истощение копится ступенями, действует ступень и все прежние. На шестой смерть. */
export const exhaustion: Effect = state({ id: "exhaustion", name: "Истощение", stacks: 6,
  mods: [dis(checks), speedTimes(0.5, "all", stacksFrom(2)), dis(attack, stacksFrom(3)), dis(saves, stacksFrom(3)), multiply(maxHp, 0.5, stacksFrom(4)), speedSet(0, "all", stacksFrom(5))],
  parts: [{ name: "Смерть", how: auto, on: on.applied(bearer), needs: [stacksFrom(6)], do: [kill("dead", bearer)] }] });
