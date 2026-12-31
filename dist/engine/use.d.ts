import { type Part } from "../skills/kit/index.js";
import { type Blow, type Frame, type Source } from "./frame.js";
import { type Plan } from "./price.js";
import { type Run } from "./runtime.js";
import type { Actor, Aim, Command, Id, Weapon } from "./world.js";
export declare function hands(u: Actor, unarmed?: boolean, r?: Run, follow?: readonly string[]): Weapon[];
export declare function weaponBlow(w: Weapon): Blow;
export declare const handAttack: (p: Part) => boolean;
export declare const helping: (f: Frame) => boolean;
/** Помощник платит и бросает сам. Смена исполнителя допустима лишь
 * у явно отмеченной части и без вмешательства в действия носителя. */
export declare function canHelp(f: Frame, id: Id): boolean;
export declare function allows(f: Frame): boolean;
/** Номера действий выданного заклинания, если их больше одного. */
export declare function grantedWays(f: Frame): number[];
export declare function givenSpell(f: Frame): Frame;
export declare function prepare(r: Run, s: Source, index: number, aim?: Aim, operator?: Id, follow?: readonly string[]): Frame;
export declare function attacks(r: Run, id: Id, mode: Blow["mode"], target?: Id, weaponId?: Id, follow?: readonly string[]): Frame[];
/** PHB 78. Пойманный снаряд летит обратно без лука: бросок рукой, и чары
 * самого стрелявшего оружия на него уже не действуют. */
export declare function throwCaught(r: Run, id: Id, shot: Weapon, target?: Id): Frame[];
export declare function request(r: Run, c: Extract<Command, {
    type: "use" | "attack";
}>): Frame;
export declare function begin(r: Run, command: Extract<Command, {
    type: "use" | "attack";
}>): void;
/** Прибавка действует лишь на текущий выстрел. Состояние оружия не меняется. */
export declare function loadShot(f: Frame, plan: Plan): void;
/** SCAG 142–143. Удар тем же клинком, которым оплатили компонент. При внешнем
 * учёте цены остаётся выбрать оружие в руке. Бросок и прогноз берут его одинаково. */
export declare function drawBlade(f: Frame): void;
export declare function activate(f: Frame, plan: Plan, released?: boolean): void;
