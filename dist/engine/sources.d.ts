import { type Deed, type Effect, type Mod, type Stat, type Thing, type Tuning } from "../skills/kit/index.js";
import { type Frame, type Signal, type Source } from "./frame.js";
import { type Active, type Actor, type Id, type Place, type Point, type Ref } from "./world.js";
import type { Run } from "./runtime.js";
export declare const center: (r: Run, a: Place) => Point;
/** Круг вокруг существа меряют от занятых им клеток, а не от угла сетки (PHB 204). */
export declare const bodyWidth: (r: Run, a: Place) => number | undefined;
export declare const widthOf: (size: string) => number;
export declare const resizes: (def: Effect) => boolean;
/** Размер сейчас: своё тело и всё наложенное на него по порядку (PHB 191, 284). Это единственный расчёт, стол показывает его ответ.
 * Одинаковые эффекты не складываются (PHB 205), а тому, кому при наложении не хватило места, размер не меняется. */
export declare function sizeOf(r: Run, u: Actor): string;
/** Сколько клеток по стороне занимает сейчас. */
export declare const wide: (r: Run, u: Actor) => number;
/** PHB 245. Заклинание не выше предела, наложенное снаружи, внутри преграды
 * не действует. Смотрим собственный круг заклинания, а не потраченную ячейку. */
export declare function repelled(r: Run, spell: string, from: Id, id: Id, at?: Point): boolean;
/** Стены карты режут область: без прямой от её начала место в неё не входит, а «огибает углы» её обтекает (PHB, с. 204). */
export declare function openings(r: Run, a: Place): ((cell: Point) => boolean) | undefined;
/** Высота полёта у стола одна, без футов: над местом не выше 5 футов летящий проходит. */
export declare const flownOver: (r: Run, area: {
    height?: number;
    depth?: number;
}, id: Id, at: Point) => boolean;
export declare function inside(r: Run, a: Place, id: Id, p?: Point, whole?: boolean): boolean;
/** Расстояние от ближайших занятых клеток. Размер не меняет цену шага самой фигуры. */
/** Где существо сейчас. PHB 229, 238: ушедшее с поля не занимает клетку, его не выбрать целью и не задеть областью. */
export declare function planeOf(r: Run, id: Id): string;
export declare const together: (r: Run, a: Id, b: Id) => boolean;
export declare function apart(r: Run, a: Id, b: Id): number;
export declare function nearestCell(r: Run, u: Actor, p: Point): Point;
export declare const pointDistance: (r: Run, u: Actor, p: Point) => number;
export declare function liveOn(r: Run, id: Id, what: Effect | "this", f?: Frame, mine?: boolean): Active | undefined;
/** Состояние держит само место или аура: отдельной записи на участнике нет. */
export declare const bathed: (r: Run, id: Id, what: Effect) => boolean;
export declare function strongest(list: Active[]): Active[];
export declare function indexPreview(r: Run): void;
export declare function paused(r: Run, a: Active): boolean;
export declare function sources(r: Run, u: Actor, e?: Signal, events?: boolean, forId?: Id): Source[];
export interface Influence<M extends Mod = Mod> {
    mod: M;
    f: Frame;
    from: string;
}
export type Kind = Mod["m"];
export type Of<K extends Kind> = Extract<Mod, {
    m: K;
}>;
/** about: о каком броске или числе речь. Условия поправок к чему-то другому не проверяем: среди них бывают вопросы игроку. */
export declare function mods<K extends Kind>(r: Run, id: Id, kinds: K | readonly K[], e?: Signal, target?: string, about?: Stat): Influence<Of<K>>[];
/** Кого этот участник находит чувством или меткой, даже не видя. typed: вместе с местом он узнаёт и вид. */
export declare function locates(r: Run, who: Id): {
    id: Id;
    from: string;
    by?: Ref;
    typed: boolean;
}[];
/** PHB RU, с. 144. Доспех с отметкой «Помеха» мешает проверкам Скрытности и тому, кто им владеет. */
export declare function loudArmor(r: Run, u: Actor, what: Stat, e?: Signal): import("./world.js").Item[];
/** PHB RU, с. 144. Щит требует отдельного владения. У монстров и старых
 * фигур без исходного листа перечня владений может не быть. */
export declare function untrainedArmor(r: Run, u: Actor, e?: Signal): import("./world.js").Item[];
/** Высота есть у поднятого правилом. Кто летит сам, знает карта: стол хранит способ движения, а не футы.
 * Сбитый с ног летун падает, PHB 2014, с. 191. */
export declare function aloft(r: Run, id: Id): boolean;
export declare function banned(r: Run, id: Id, deed: Deed, e?: Signal, target?: string): boolean;
/** Из нескольких видов действия за ход доступен один (PHB 225, TCE 114). */
export declare function spentOther(r: Run, id: Id, what: "action" | "bonus" | "move", e?: Signal): boolean;
export declare const mustStay: (r: Run, id: Id, e?: Signal) => boolean;
export declare function skips(r: Run, id: Id, what: Of<"ignore">["what"], e?: Signal): boolean;
/** Уже наложенные открытые метки карты. Условия самого броска требуют Run. */
export declare function limitSight(book: import("./book.js").Book, effects?: readonly {
    key: string;
}[]): number;
/** PHB 177. От того, кто видит ясно, не спрячешься. Место называет карта, свойства разрешают прятаться и там, где другие не могут. */
export declare function inPlainSight(r: Run, from: Id, id: Id, e?: Signal): boolean;
export declare function canSee(r: Run, from: Id, to: Id, e?: Signal): boolean;
/** Полностью ли укрыта точка. В списке карточек одну пару точек спрашивают для каждого удара и заклинания. */
export declare function sheltered(r: Run, from: Point, to: Point): boolean;
/** Чувство, которому невидимость не помеха, на таком расстоянии. */
export declare const pierces: (r: Run, from: Id, feet: number, e?: Signal) => boolean;
export declare function matchesStat(f: Frame, m: Stat, stat: Stat): boolean;
export declare function tunes(f: Frame, what: Thing | {
    id: string;
    n: "named";
} | NonNullable<Frame["part"]>): Tuning[];
/** Настройки одного поля для действия, умения или выбора: дальность, срок, лишние варианты. */
export declare function tuning<K extends keyof Tuning>(f: Frame, what: readonly (Thing | NonNullable<Frame["part"]> | undefined)[], field: K): NonNullable<Tuning[K]>[];
