import { buff, type DamageType, type Skill_, type Thing } from "./kit/index.js";
export interface ItemRule {
    id: string;
    name: string;
    page: number;
    attune: boolean;
    place: "hand" | "wear" | "carry" | "ammo";
    base?: Thing;
    weapon?: number;
    ac?: number;
    ammo?: number;
    finesse?: boolean;
    damage?: DamageType;
    /** Прибавка действует и без настройки: DMG 185. */ always?: boolean;
    flexible?: boolean;
    trained?: boolean;
    potion?: [number, number];
    scroll?: number;
    skill?: Skill_;
    previous?: {
        prefix: string;
        effect: ReturnType<typeof buff>;
    };
}
export declare const missileCharges: import("./kit/time.js").Pool;
/** Священные символы в снаряжении жреца и паладина, PHB 57, 84, 150–151.
 * На листе и в описи по-прежнему три отдельных предмета с собственным весом. */
export declare const holySymbol: import("./kit/things.js").Item;
export declare const implementsById: Readonly<Record<string, {
    name: string;
    as: typeof holySymbol;
}>>;
/** Цена одного оружия в зм, PHB 149. Сверяем с каталогом на листе. */
export declare const weaponGold: Readonly<Record<string, number>>;
/** PHB 150–152, 227. Святая вода расходуется при защите. */
export declare const componentsById: Readonly<Record<string, {
    gold: number;
    spells: readonly string[];
}>>;
export declare const itemSkills: Skill_[];
export declare const itemRules: Record<string, ItemRule>;
