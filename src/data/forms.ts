import { abilityModifier } from "../character.js";
import { checkBonus, saveBonus } from "../creature.js";
import type { Ability, Creature, Skill } from "../mechanic.js";
// PHB RU, с. 67, 69, 263. Числа тел и страницы SRD 5.1 — в beasts.
import { beasts, type Beast } from "./beasts.js";
import type { ActiveEffect, DamageType, FormPool, Imposed, Mod } from "../mechanic.js";
import { formatDice } from "../notation.js";
import { no } from "../refusals.js";
import { average, parseDice } from "../dice.js";

const byId = new Map(beasts.map(b => [b.id, b]));
export const bodyOf = (id?: string) => id ? byId.get(id) : undefined;
/** Первое сохранение тела заклинания 26 декабря имело своё значение вида. */
export const earlierBody = { key: "shape", was: "polymorph", now: "spell" } as const;
export const bodyEffect = (effects: readonly ActiveEffect[] = []) => effects.find(e => e.form);
export const bodyPool = (effects?: readonly ActiveEffect[]) => bodyEffect(effects)?.form;
export const wildSeconds = (level: number) => Math.floor(level / 2) * 3600;
const maxText = (n: number) => n === 0.125 ? "1/8" : n === 0.25 ? "1/4" : n === 0.5 ? "1/2" : String(n);
export function allowedBody(level: number, moon: boolean, b: Beast) {
  if (level < 2) return "Со 2 уровня";
  if (b.elemental) return !moon ? "Только Круг Луны" : level >= 10 ? null : "С 10 уровня";
  if (b.speeds.fly && level < 8) return "Полёт с 8 уровня";
  if (b.speeds.swim && level < 4) return "Плавание с 4 уровня";
  const max = moon ? Math.max(1, Math.floor(level / 3)) : level >= 8 ? 1 : level >= 4 ? 0.5 : 0.25;
  return b.cr > max ? "ПО выше " + maxText(max) : null;
}
export const wildCards = new Set([
  "wild-shape-cr-1-4-or-below-no-flying-or-swim-speed#0", "wild-shape-cr-1-2-or-below-no-flying-speed#0",
  "wild-shape-cr-1-or-below#0", "moon-combat-wild-shape#0", "moon-elemental-wild-shape#0",
]);
export const moonHeal = "moon-combat-wild-shape#1";
export const leaveBody = "wild-shape-return#0";
export const wildChoices = (level: number, moon: boolean, card: string) => wildCards.has(card) ? beasts.filter(b =>
  !!b.elemental === (card === "moon-elemental-wild-shape#0") && !allowedBody(level, moon, b)) : [];
/** Столько последних обликов героя стол помнит. */
export const recentForms = 6;
export const remembered = (id: string, recent: readonly string[] = []) => [id, ...recent.filter(one => one !== id)].slice(0, recentForms);
export const formModes = ["fly", "swim", "climb"] as const;
export type FormMode = typeof formModes[number];
/** Чем облик отличается от соседнего: хиты, КД, движение и самый сильный удар. */
export interface FormView {
  id: string; name: string; art: string; cr: number; danger: string; hp: number; ac: number;
  walk?: number; moves: { mode: FormMode; feet: number }[]; /** Сколько таких приходит сразу: «Призыв животных», PHB RU, с. 264. */ count?: number; /** Какой по счёту с конца, если герой его уже принимал. */ recent?: number;
  blow?: { name: string; bonus: number; damage: { formula: string; type: string }[] };
}
/** Недавние в их порядке, за ними самые сильные. Кто на суше не двинется с места, стоит последним, пока не ищут пловца. */
export function orderForms(a: FormView, b: FormView, mode?: FormMode): number {
  const stuck = (one: FormView) => Number(mode !== "swim" && !one.walk && !one.moves.some(m => m.mode !== "swim"));
  return (a.recent ?? recentForms + 1) - (b.recent ?? recentForms + 1) || stuck(a) - stuck(b) || b.cr - a.cr || b.hp - a.hp || a.name.localeCompare(b.name, "ru");
}
const mean = (a: Beast["attacks"][number]) => a.damage.reduce((sum, { dice }) => sum + average(parseDice(dice)), 0);
export function formView(b: Beast, recent: readonly string[] = []): FormView {
  const [best] = b.attacks.filter(a => a.bonus !== undefined && a.damage.length).sort((x, y) => mean(y) - mean(x));
  return {
    id: b.id, name: b.name, art: "beast:" + b.id, cr: b.cr, danger: maxText(b.cr), hp: b.hp, ac: b.ac,
    ...(b.speeds.walk !== undefined && { walk: b.speeds.walk }),
    moves: formModes.flatMap(mode => b.speeds[mode] ? [{ mode, feet: b.speeds[mode]! }] : []),
    ...(recent.includes(b.id) && { recent: recent.indexOf(b.id) + 1 }),
    ...(best && { blow: { name: best.name, bonus: best.bonus!, damage: best.damage.map(d => ({ formula: formatDice(parseDice(d.dice)), type: d.type })) } }),
  };
}
export const moonDice = (level: number) => level + "к8";
export const moonReason = (pool?: FormPool) => !pool || pool.kind !== "wild" ? "Нужен дикий облик"
  : pool.current >= pool.max ? no.whole : undefined;

export function bodyMark(b: Beast, kind: FormPool["kind"], minutes: number, current = b.hp, before?: { ac: number; speed: number }): Imposed {
  const mods: Mod[] = [];
  if (before) mods.push({ stat: "ac", flat: b.ac - before.ac }, { stat: "speed", flat: (b.speeds.walk ?? 0) - before.speed });
  for (const [how, types] of [["resist", b.resists], ["immune", b.immune], ["weak", b.vulnerable]] as const)
    if (types.length) mods.push({ damage: types as DamageType[], how });
  for (const gives of ["swim", "fly", "burrow", "climb"] as const)
    if (b.speeds[gives]) mods.push({ gives, feet: b.speeds[gives]! });
  for (const sense of ["blindsight", "darkvision", "tremorsense"] as const)
    if (b.senses[sense]) mods.push({ sense, feet: b.senses[sense]! });
  return { key: "shape", name: b.name, art: "beast:" + b.id, conditions: [], magical: true,
    form: { id: b.id, kind, current, max: b.hp }, mods,
    until: kind === "wild" ? [{ minutes }, { down: true }] : [{ minutes }, { concentration: true }] };
}

export function druidOf(c: { classes: readonly { classId: string; level: number; subclassId?: string | null }[] }) {
  const druid = c.classes.find(k => k.classId === "druid");
  if (druid && druid.level >= 2) return { level: druid.level, moon: druid.subclassId === "moon" };
}
export const isShapeCard = (id: string) => wildCards.has(id) || id === moonHeal;
export function visibleHealth<T extends { current: number; max: number; temp: number }>(hp: T | undefined, effects?: readonly ActiveEffect[]) {
  const form = bodyPool(effects);
  return form && hp ? { current: form.current, max: form.max, temp: hp.temp, original: { current: hp.current, max: hp.max } } : hp;
}
export const wildArmor = (effects?: readonly ActiveEffect[]) => bodyOf(bodyPool(effects)?.id)?.ac;
export const bodyAttacks = (b: Beast, magical = false) => b.attacks.flatMap(a => {
  const [damage, ...extra] = a.damage;
  if (!damage || a.bonus === undefined) return [];
  return [{ id: "beast:" + a.id, name: a.name, art: "beast:" + b.id, toHit: a.bonus, critFrom: 20, offHand: false,
    damageType: damage.type, damage: damage.dice, ...(magical && { magical: true }),
    ...(a.ranged ? { range: { normal: a.reach } } : { reach: a.reach }),
    ...(extra.length && { extraDamage: extra.map(t => ({ type: t.type as DamageType, dice: t.dice })) }) }];
});

// PHB RU, с. 263. Доступность сверяется по настоящим числам цели на сервере.
// Варианты на экранах не выдают опасность, уровень или свойство перевёртыша.
export const changeChoices = beasts.filter(b => !b.elemental && b.id !== "giant-rat-diseased")
  .sort((a, b) => a.cr - b.cr || a.name.localeCompare(b.name, "ru")).map(b => b.id);
export function canChangeBody(b: Beast, current?: number, danger?: number, traits?: readonly { id: string }[]) {
  if (b.elemental || !current || traits?.some(t => t.id === "shapechanger")) return false;
  return danger === undefined ? undefined : b.cr <= danger;
}
export function beastTitle(id: string) {
  const b = bodyOf(id);
  return b && { name: b.name + " · ПО " + maxText(b.cr), art: "beast:" + id };
}

/** PHB RU, с. 67, 263. При диком облике остаются владения и умственные характеристики.
 * Превращение заменяет также их. Числа карточки уже включают мастерство. */
export function bodyBonus(kind: FormPool["kind"], creature: Creature, ability: Ability, roll: "check" | "save",
  own: number, mod: number, skill?: Skill) {
  const bonus = roll === "save" ? saveBonus(creature, ability) : checkBonus(creature, ability, skill);
  if (kind === "spell") return bonus;
  const physical = ability === "str" || ability === "dex" || ability === "con";
  const adjusted = physical ? own - mod + abilityModifier(creature.scores[ability]) : own;
  const trained = roll === "save" ? creature.saves[ability] : skill && creature.skills[skill];
  return trained === undefined ? adjusted : Math.max(adjusted, bonus);
}
