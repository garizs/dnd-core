// Строгая проверка рецепта из файла: влияния, защиты, особенности и действия до последней части. Стол, карточка и расчёт опасности
// читают их без оглядки, поэтому одно незнакомое состояние или число вместо списка роняет страницу. Пределы величин и общая форма — в mob.ts.
// У записи фигуры в начатой игре этой строгости нет нарочно: из-за одного поля кампания не должна перестать открываться.
import { abilities } from "./character.js";
import { skills } from "./data/skills.js";
import { stateOf } from "./data/states.js";
import { sizes } from "./geometry/grid.js";
import { damageTypes } from "./items.js";
import { among, isPlaced, longest, many, maybe, number, plain, text, timed, yes } from "./legacy.js";
import type { CreatureType, Trigger } from "./mechanic.js";

type Is = (x: unknown) => boolean;
type Dict = Record<string, unknown>;
export const creatureTypes: readonly CreatureType[] = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];
const triggers: Readonly<Record<Trigger, true>> = { attackDeclared: true, attackKnown: true, damageKnown: true, casting: true, leavesReach: true, turnStart: true, turnEnd: true, otherTurnEnd: true, enter: true, down: true, dies: true, vanish: true, damaged: true,
  saveFailed: true, initiative: true, used: true, targetedBy: true, moves: true, falls: true, ready: true };

const num: Is = x => number(x, 1e6), str: Is = x => typeof x === "string", flag: Is = x => typeof x === "boolean";
const some = (ok: Is): Is => x => many(x, 64, ok), strings = some(str);
/** Поля объекта: у обязательного проверка сама не пропускает undefined. */
const has = (fields: Readonly<Record<string, Is>>): Is => x => plain(x) && Object.entries(fields).every(([k, ok]) => ok(x[k]));
const opt = (ok: Is): Is => x => maybe(x, ok);
/** Вид узнают по полю: назван хотя бы один, и каждый названный верен. Незнакомый вид — файл другой версии. */
const oneOf = (kinds: Readonly<Record<string, Is>>): Is => x => plain(x) && Object.entries(kinds).some(([k]) => x[k] !== undefined) && Object.entries(kinds).every(([k, ok]) => x[k] === undefined || ok(x));
const byKind = (kinds: Readonly<Record<string, Is>>): Is => x => plain(x) && typeof x.kind === "string" && Object.hasOwn(kinds, x.kind) && kinds[x.kind]!(x);

const ability = among(...abilities), damageType = among(...damageTypes), condition: Is = x => typeof x === "string" && !!stateOf(x), skill: Is = x => typeof x === "string" && Object.hasOwn(skills, x);
const creatureType = among(...creatureTypes), size = among(...sizes), chosen = has({ choose: x => text(x) }), party = among("actor", "target", "other", "all"), toActor = opt(among("actor"));
const shape: Is = x => among("sphere", "cone", "line", "cube", "cylinder", "ring", "wall")(x) || chosen(x);
const harm: Is = x => x === "all" || some(damageType)(x), how = among("resist", "immune", "weak"), mode = among("advantage", "disadvantage"), until = some(timedFully);
const dice = has({ n: num, d: x => num(x) && x !== 0, plus: opt(num), maximum: opt(yes) });
const amount: Is = x => plain(x) && ("fixed" in x ? num(x.fixed) : "n" in x ? dice(x)
  : has({ of: among("spellMod", "attackMod", "hpMax", "level", "slot", "dealt", "speed"), mode: opt(among("fly")), who: opt(among("actor", "target")), type: opt(damageType), times: opt(num), plus: opt(dice) })(x));
const bonus: Is = x => plain(x) && ("fixed" in x ? num(x.fixed) : "base" in x ? num(x.base) && x.plus === "spellLevel" : among("attack", "spellAttack", "spellDc", ...abilities)(x.rule) || skill(x.rule));

/** timed проверяет размер срока, здесь ещё и отдых. */
function timedFully(x: unknown): boolean { return timed(x) && maybe((x as Dict).rest, among("short", "long")); }
const edge = has({ of: among("target", "source"), at: among("turnStart", "turnEnd") });
const filter = has({ bears: opt(strings), spared: opt(str), under: opt(str), metalArmor: opt(yes), maxInt: opt(num), flying: opt(yes), dim: opt(yes), minSize: opt(size), provoked: opt(str), foe: opt(yes), aware: opt(yes), hears: opt(yes), type: opt(some(creatureType)), notType: opt(some(creatureType)), maxSize: opt(size), condition: opt(some(condition)), notCondition: opt(some(condition)), open: opt(some(condition)), hp: opt(among("zero", "positive")), dead: opt(yes), notMaster: opt(yes), inorganic: opt(yes), hpUpTo: opt(num), crUpTo: opt(num), minInt: opt(num), hurt: opt(yes), focused: opt(yes), immune: opt(some(damageType)), grapplesActor: opt(yes),
  gripLimit: opt(some(has({ maxSize: size, count: x => Number.isSafeInteger(x) && Number(x) > 0 }))) });
const when = has({ chase: opt(yes), focused: opt(yes), self: opt(flag), visible: opt(yes), outside: opt(yes), fooled: opt(yes), later: opt(yes), besideSource: opt(num), kin: opt(num), unseen: opt(yes), hit: opt(yes), capable: opt(yes), strike: opt(has({ mode: opt(among("melee", "ranged")), type: opt(some(damageType)) })), source: opt(among("visible", "within5")), attacker: opt(among("within5", "beyond5", "visible")), target: opt(filter), tookDamage: opt(some(damageType)), notTookDamage: opt(some(damageType)), notIn: opt(strings), hp: opt(among("zero", "positive")), other: opt(filter), elsewhere: opt(yes), atSource: opt(yes), magic: opt(yes), blow: opt(among("melee", "ranged", "weapon")) });
const skillsOf: Is = x => skill(x) || some(skill)(x);
const edges = some(has({ mode, if: opt(filter), ask: opt(str), fighting: opt(yes), inside: opt(yes) }));
const check = byKind({
  attack: has({ mode: among("melee", "ranged"), bonus, spellAbility: opt(ability), half: opt(yes), edges: opt(edges) }), save: has({ ability, or: opt(ability), dc: bonus, edges: opt(edges), magical: opt(yes), unwilling: opt(yes), mayFail: opt(among(true, "accept")), whole: opt(yes), passes: opt(filter) }),
  ability: has({ ability: x => ability(x) || x === "casting", or: opt(ability), skill: opt(skillsOf), dc: bonus,
    bonus: opt(num), auto: opt(among("slotAtLeastTarget")) }),
  contest: has({ actor: x => x === "casting" || skillsOf(x) || has({ bonus: num, advantageUpTo: opt(size) })(x), target: some(skill), versus: opt(ability) }),
});
const cost = oneOf({ economy: has({ economy: among("action", "bonus", "reaction", "interaction", "attack") }), feet: has({ feet: num }), slot: has({ slot: num }), resource: has({ resource: str, n: num }), perDay: has({ perDay: num }),
  recharge: has({ recharge: num }), legendary: has({ legendary: num }), item: has({ item: str, n: num }) });

const mod = oneOf({
  nextSpell: has({ nextSpell: among("hinder", "maximum") }),
  castAs: has({ castAs: among("bonus") }),
  to: has({ to: some(among("attack", "save", "check", "initiative", "death", "concentration", "damage")), ability: opt(x => ability(x) || chosen(x)), skill: opt(x => some(skill)(x) || chosen(x)), needs: opt(among("sight", "hearing")), turn: opt(yes), arms: opt(str), least: opt(num), versus: opt(some(condition)), dice: opt(dice), sign: opt(among(1, -1)), flat: opt(num), mastery: opt(yes), mode: opt(mode), when: opt(when) }),
  against: has({ against: among("attack", "social"), mode, when: opt(when) }),
  stat: has({ stat: among("ac", "speed", "hpMax"), flat: opt(num), times: opt(num), min: opt(num) }),
  acBase: has({ acBase: num, plus: some(ability) }), gives: has({ gives: among("fly", "swim", "climb", "burrow"), feet: x => num(x) || x === "walk", only: opt(yes) }), lifted: has({ lifted: num }), grounded: has({ grounded: yes }), attacks: has({ attacks: num }), leaps: has({ leaps: num }),
  move: has({ move: among("crawl") }), failCheck: has({ failCheck: some(among("sight", "hearing")) }), damage: has({ damage: harm, how, from: opt(among("nonmagical", "weapon", "exceptMagicWeapon")) }), chosenDamage: has({ chosenDamage: str, how: among("resist", "lost") }), conditionImmune: has({ conditionImmune: some(condition), by: opt(some(creatureType)), ends: opt(yes) }),
  flee: has({ flee: num }), guise: has({ guise: among("disguise", "true") }), leash: has({ leash: num }), exposed: has({ exposed: yes }), shelters: has({ shelters: among("self", "source") }), casting: has({ casting: num }), afterHeal: has({ afterHeal: amount, within: opt(num), recipients: opt(among("inside")) }), extraStrike: has({ extraStrike: dice }), chases: has({ chases: among("source") }), slips: has({ slips: yes }), ethereal: has({ ethereal: has({ sight: num, perFoot: num }) }), strides: has({ strides: yes }), presence: has({ presence: some(str), feet: num, favored: opt(num) }), senses: has({ senses: some(str), feet: num, locationOnly: opt(yes), guardedBy: opt(str) }), opens: has({ opens: among("source") }), carry: has({ carry: num }), crit: has({ crit: among("within5") }), critFrom: has({ critFrom: num }), autoFail: has({ autoFail: some(ability) }), forbid: has({ forbid: some(among("action", "bonus", "reaction", "move", "speak", "audible", "approachSource", "attackSource", "verbal", "spells", "cast")) }),
  onHit: has({ onHit: has({ dice, weapon: opt(yes), melee: opt(yes), ranged: opt(yes), within: opt(num), shot: opt(yes), turn: opt(yes), whole: opt(yes), arms: opt(str), apart: opt(yes), keen: opt(dice), any: opt(yes), type: x => x === "weapon" || x === "blow" || damageType(x) || chosen(x) }), by: among("source", "bearer") }), blocks: has({ blocks: str }), grant: has({ grant: among("action"), only: strings }), immuneTo: has({ immuneTo: str, until }),
  blocksUpTo: has({ blocksUpTo: x => x === "all" || num(x) }), keeps: has({ keeps: among("hpMax") }), sense: has({ sense: among("darkvision", "blindsight", "truesight", "tremorsense", "invisible", "ethereal"), feet: num }), light: has({ light: has({ bright: num, dim: num }) }), seen: has({ seen: yes }), away: has({ away: yes, travel: opt(among("plane", "teleport")) }),
  ignores: has({ ignores: some(among("difficult", "restrained", "water")) }), jump: has({ jump: num, vertical: opt(yes) }), halfFall: has({ halfFall: yes }), limit: has({ limit: among("attacks", "oneOf"), n: num }), guard: has({ guard: x => check(x) }), weapon: has({ weapon: has({ fist: opt(yes), type: opt(damageType), mod: opt(num), only: opt(strings), plain: opt(yes), shot: opt(has({ dice, type: damageType })), die: opt(num), ability: opt(among("casting")), magical: opt(yes), arms: opt(str) }) }),
  heals: has({ heals: among("max", "none") }), astray: has({ astray: yes }), standsAt: has({ standsAt: num }), shares: has({ shares: among("damage") }), evasion: has({ evasion: yes, when: opt(when) }), halves: has({ halves: ability }), images: has({ images: num }), grows: has({ grows: size }), sized: has({ sized: among(1, -1) }), tracked: has({ tracked: yes }), wound: has({ wound: dice, type: chosen }),
});
const mods = some(x => mod(x) && maybe((x as Dict).label, str));

const effects: Is = x => some(effect)(x);
const outcome: Is = x => plain(x) && Object.entries(x).every(([side, list]) => among("always", "hit", "miss", "crit", "fail", "success")(side) && maybe(list, effects));
const repeat: Is = x => plain(x) && (x.at !== undefined || x.hurt !== undefined)
  && has({ at: opt(edge), check, if: opt(when), hurt: opt(among(true, "advantage")), fail: opt(effects) })(x);
const imposed = has({ afterHit: opt(has({ check: opt(check), outcome })), key: x => text(x), name: str, art: str, mods, conditions: some(condition), until, tick: opt(has({ at: edge, if: opt(when), outcome: effects })), retry: opt(repeat), reacts: opt(some(has({ at: x => typeof x === "string" && Object.hasOwn(triggers, x), if: opt(when), within: opt(num), to: among("other", "bearer", "source"), outcome: effects }))), acts: opt(some(isExactAct)), drives: opt(some(isExactAct)), again: opt(num), lends: opt(yes), sole: opt(yes), needs: opt(condition), wanes: opt(yes), escape: opt(has({ cost: some(cost), label: opt(str), check: opt(check) })),
  personal: opt(yes), affliction: opt(among("disease", "curse", "abilityLoss")), transfer: opt(has({ cost: among("bonus"), reach: num })), hop: opt(num), strides: opt(num), beside: opt(yes), most: opt(num), count: opt(has({ fails: opt(num), successes: opt(num), then: effects, onSuccess: opt(effects) })), persists: opt(yes), requires: opt(condition), knocksDown: opt(yes), onEnd: opt(effects), endsOn: opt(some(among("hurt", "shaken", "attacks", "casts", "harms", "unconscious", "shaped", "allies", "wronged"))), single: opt(yes), watches: opt(yes), hide: opt(among("gm")), magical: opt(yes) });
const hazard: Is = x => has({ store: opt(yes), paid: v => v === undefined, check: opt(check), outcome, ownTurn: opt(yes), everyEntry: opt(yes), within: opt(yes), only: opt(filter), whole: opt(yes), also: opt(hazard), held: opt(effects) })(x), reach = has({ price: opt(num), appear: opt(hazard), swept: opt(hazard), step: opt(hazard), enter: opt(hazard), turnStart: opt(hazard), turnEnd: opt(hazard), while: opt(mods), light: opt(among("bright", "dim", "dark")), states: opt(some(condition)) });
const placed: Is = x => isPlaced(x) && has({ until, hp: opt(amount), inside: opt(reach), near: opt(reach), burn: opt(has({ until, turnStart: hazard })), charges: opt(num), above: opt(yes), stops: opt(filter), orders: opt(some(isExactAct)), dismiss: opt(some(cost)), move: opt(has({ cost: some(cost), feet: num, within: opt(num), paces: opt(num), by: opt(among("owner")) })), hunts: opt(str), glow: opt(has({ bright: num, dim: num })), carries: opt(yes), drift: opt(has({ feet: num, shrinks: opt(num) })), quells: opt(has({ light: among("dark", "lit"), upTo: num })) })(x);
const being: Is = x => str(x) || chosen(x);
const effect = byKind({
  hide: () => true,
  damage: has({ wounded: opt(x => typeof x === "number" && [4, 6, 8, 10, 12, 20].includes(x)), near: opt(num), spares: opt(yes), most: opt(filter), parts: some(has({ dice: amount, type: x => damageType(x) || chosen(x) })), to: toActor }), lose: has({ dice: amount }), heal: has({ dice: amount, to: toActor }), temp: has({ dice: amount, to: toActor, other: opt(has({ nearTarget: num, sight: yes })) }), hpMax: has({ dice: amount, sign: among(1, -1), until }),
  apply: has({ effect: imposed, to: toActor, from: opt(among("master")) }), end: has({ knownOrRandom: opt(yes), what: among("concentration", "condition", "effect", "exhaustion", "spells", "curse", "ailment"), id: opt(being), to: toActor, by: opt(some(creatureType)) }), move: has({ feet: amount, flight: opt(yes), arrival: opt(isExactAct), how: among("push", "pull", "teleport", "self", "flee", "rise", "fall", "stand", "in", "out", "put"), gone: opt(effects), random: opt(yes), repeat: opt(among("action", "bonus")), friend: opt(among(true, "all")), crash: opt(x => effects(x)) }), place: has({ what: placed, aside: opt(yes) }),
  summon: has({ creature: being, count: dice, order: among("own", "shared", "after", "master"), after: opt(dice), until: opt(until), fades: opt(yes), again: opt(num), harmless: opt(yes), sole: opt(x => yes(x) || x === "reform"), times: opt(plain), counts: opt(plain), quantity: opt(str), like: opt(x => str(x) || has({ choose: str })(x)), adds: opt(has({ from: num, n: num })), grown: opt(has({ times: num, more: num })), orders: opt(some(isExactAct)), body: opt(has({ mods, traits: opt(some(x => trait(x))), acts: some(isExactAct) })), hostile: opt(yes), rolls: opt(has({ die: num, rows: some(has({ upTo: num, like: str, count: num, other: opt(some(str)) })) })), needs: opt(plain), leash: opt(has({ check, stays: dice, spoken: opt(str) })), gift: opt(amount), grows: opt(has({ from: num, ac: opt(among(1)), hp: opt(num), damage: opt(among(1)), attacks: opt(among("half")), toHit: opt(among("caster")) })) }), check: has({ check, outcome }), exhaust: has({ levels: num, until: opt(until) }), stabilize: () => true, cancel: () => true,
  outcome: has({ set: among("success", "fail", "miss") }), use: has({ mechanic: str, n: opt(num), randomWithin: opt(num), otherwise: opt(has({ toward: among("enemy"), speed: num, free: opt(yes) })) }), shots: has({ n: num }), become: has({ name: str, mods }), pool: has({ dice, effect: imposed, skip: opt(filter), immune: opt(condition) }),
  form: has({ creature: being, hp: among("own", "new"), overflow: flag, keep: some(ability), until }), ask: has({ text: str }),
  if: has({ target: filter, then: x => effects(x), else: opt(x => effects(x)) }), around: has({ size: num, who: opt(among("actor", "called")), picks: opt(yes), count: opt(num), only: opt(filter), check: opt(check), outcome }), table: has({ die: num, rows: some(has({ upTo: num, name: str, effects: x => effects(x), table: opt(str), surge: opt(yes) })) }),
  share: has({ pool: amount, give: among("heal", "temp"), most: opt(among("half")), each: opt(num) }), revive: has({ within: x => number(x, 1e8), hp: amount }), slay: () => true, leave: () => true, turns: has({ dice }), weapon: () => true,
});

const lift = has({ dice: opt(dice), count: opt(num), flat: opt(num), size: opt(num), uses: opt(num), lasts: opt(until) }), dict = (ok: Is): Is => x => plain(x) && Object.values(x).every(ok);
const upcast: Is = x => plain(x) && ("at" in x ? dict(lift)(x.at) : among(1, 2)(x.per) && lift(x) && maybe(x.upTo, num) && maybe(x.now, yes) && maybe(x.type, y => damageType(y) || chosen(y)) && maybe(x.ruins, amount));
const act = has({
  when: byKind({ turn: () => true, minutes: has({ value: num }), event: has({ trigger: x => typeof x === "string" && Object.hasOwn(triggers, x), by: opt(party), also: opt(has({ trigger: x => typeof x === "string" && Object.hasOwn(triggers, x), rule: str })) }) }),
  cost: some(cost), if: opt(when), choose: opt(some(has({ key: str, from: x => many(x, longest, str), after: opt(strings), toggle: opt(has({ group: among("kinds", "wards", "summonGuard"), name: str, empty: opt(yes) })), names: opt(plain) }))), check: opt(check), outcome, alt: opt(dict(dict(outcome))), upcast: opt(upcast), lasts: opt(until),
  tags: opt(some(among("magical", "weapon", "aroundCorners", "throughWalls", "ignoresCover", "notSingle"))), manual: opt(has({ reason: str, recipientMods: opt(some(mod)), active: opt(has({ school: str, minutes: num })) })), spell: opt(has({ level: num, school: str, components: str, kind: opt(str), en: opt(str) })), note: opt(str), bids: opt(has({ dice: opt(dice) })), strikes: opt(has({ choose: str, dice: opt(dice), thrown: opt(yes) })), faces: opt(has({ d: num, types: some(damageType), hop: num })), blow: opt(str), ways: opt(dict(dict(plain))),
  target: byKind({ self: () => true, cell: has({ reach: num, exact: opt(yes) }), creature: has({ count: num, reach: num, long: opt(num), who: among("enemy", "ally", "any"), only: opt(filter), gap: opt(num), gapFrom: opt(among("first")), points: opt(yes), spots: opt(has({ reach: num, step: opt(num) })), around: opt(yes) }),
    area: has({ shape, size: num, width: opt(num), height: opt(num), reach: num, from: among("point", "self"), only: opt(filter), exempt: opt(among("chosen")), seenBy: opt(yes), count: opt(num), who: opt(among("enemy", "ally", "any")) }) }),
});
function isExactAct(x: unknown): boolean { return has({ id: v => text(v), name: str })(x) && act(x); }

const doubt: Is = x => plain(x) && str(x.text) && (x.at === "save" || x.at === "cast" && has({ upTo: opt(num), aim: opt(some(among("line", "ranged", "darts"))) })(x) || x.at === "damage" && maybe(x.type, damageType)
  || x.at === "down" && maybe(x.unless, has({ crit: opt(yes), type: opt(some(damageType)) })));
const trait = has({ incorporeal: opt(yes), gapInches: opt(num), saves: opt(among("spells", "magic")), weapons: opt(among("magical")), reacts: opt(among("everyTurn")), acts: opt(strings), asks: opt(some(doubt)), text: opt(str) });
const ward = has({ how, damage: harm, from: among("nonmagical", "magical", "spells"), except: opt(among("silver", "adamantine")), ask: opt(str) });
const form = has({ size: opt(size), ac: opt(num), speeds: opt(dict(opt(num))), senses: opt(dict(opt(num))), acts: strings });

/** Всё ли внутри рецепта названо словами модели. Общую форму рецепта до этого проверяет isMobRecipe. */
export const isExactRecipe: Is = has({ mods, wards: opt(some(ward)), traits: opt(some(trait)), forms: opt(some(form)), lair: opt(some(isExactAct)), acts: some(has({ act: isExactAct })) });
