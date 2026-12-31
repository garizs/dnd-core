export interface Thing<K extends string = string> {
    readonly kind: K;
    readonly id: string;
    readonly name: string;
}
export type Ability = Thing<"ability">;
export declare const abilities: {
    readonly str: Thing<"ability">;
    readonly dex: Thing<"ability">;
    readonly con: Thing<"ability">;
    readonly int: Thing<"ability">;
    readonly wis: Thing<"ability">;
    readonly cha: Thing<"ability">;
};
export declare const str: Thing<"ability">, dex: Thing<"ability">, con: Thing<"ability">, int: Thing<"ability">, wis: Thing<"ability">, cha: Thing<"ability">;
export type DamageType = Thing<"damage">;
export declare const damages: {
    readonly acid: Thing<"damage">;
    readonly bludgeoning: Thing<"damage">;
    readonly cold: Thing<"damage">;
    readonly fire: Thing<"damage">;
    readonly force: Thing<"damage">;
    readonly lightning: Thing<"damage">;
    readonly necrotic: Thing<"damage">;
    readonly piercing: Thing<"damage">;
    readonly poison: Thing<"damage">;
    readonly psychic: Thing<"damage">;
    readonly radiant: Thing<"damage">;
    readonly slashing: Thing<"damage">;
    readonly thunder: Thing<"damage">;
};
export declare const acid: Thing<"damage">, bludgeoning: Thing<"damage">, cold: Thing<"damage">, fire: Thing<"damage">, force: Thing<"damage">, lightning: Thing<"damage">, necrotic: Thing<"damage">, piercing: Thing<"damage">, poison: Thing<"damage">, psychic: Thing<"damage">, radiant: Thing<"damage">, slashing: Thing<"damage">, thunder: Thing<"damage">;
export declare const allDamage: readonly DamageType[];
/** Дробящий, колющий и рубящий. */
export declare const physical: readonly DamageType[];
export interface Skill extends Thing<"skill"> {
    readonly ability: Ability;
}
export declare const skills: {
    readonly acrobatics: Skill;
    readonly animalHandling: Skill;
    readonly arcana: Skill;
    readonly athletics: Skill;
    readonly deception: Skill;
    readonly history: Skill;
    readonly insight: Skill;
    readonly intimidation: Skill;
    readonly investigation: Skill;
    readonly medicine: Skill;
    readonly nature: Skill;
    readonly perception: Skill;
    readonly performance: Skill;
    readonly persuasion: Skill;
    readonly religion: Skill;
    readonly sleightOfHand: Skill;
    readonly stealth: Skill;
    readonly survival: Skill;
};
export type Size = Thing<"size"> & {
    readonly step: number;
};
export declare const sizes: {
    readonly tiny: Size;
    readonly small: Size;
    readonly medium: Size;
    readonly large: Size;
    readonly huge: Size;
    readonly gargantuan: Size;
};
export type CreatureType = Thing<"type">;
export declare const types: {
    readonly aberration: Thing<"type">;
    readonly beast: Thing<"type">;
    readonly celestial: Thing<"type">;
    readonly construct: Thing<"type">;
    readonly dragon: Thing<"type">;
    readonly elemental: Thing<"type">;
    readonly fey: Thing<"type">;
    readonly fiend: Thing<"type">;
    readonly giant: Thing<"type">;
    readonly humanoid: Thing<"type">;
    readonly monstrosity: Thing<"type">;
    readonly ooze: Thing<"type">;
    readonly plant: Thing<"type">;
    readonly undead: Thing<"type">;
};
export type School = Thing<"school">;
export declare const schools: {
    readonly abjuration: Thing<"school">;
    readonly conjuration: Thing<"school">;
    readonly divination: Thing<"school">;
    readonly enchantment: Thing<"school">;
    readonly evocation: Thing<"school">;
    readonly illusion: Thing<"school">;
    readonly necromancy: Thing<"school">;
    readonly transmutation: Thing<"school">;
};
/** Чем бьют. blow — сам удар, prop — свойство оружия. weapon — «атака оружием» в смысле книги, безоружный удар в неё входит; armed — именно с оружием в руке. */
export type Blow = Thing<"blow">;
export declare const blows: {
    readonly rock: Thing<"blow">;
    readonly adamantine: Thing<"blow">;
    readonly firearm: Thing<"blow">;
    readonly melee: Thing<"blow">;
    readonly ranged: Thing<"blow">;
    readonly weapon: Thing<"blow">;
    readonly spell: Thing<"blow">;
    readonly unarmed: Thing<"blow">;
    readonly thrown: Thing<"blow">;
    readonly natural: Thing<"blow">;
    readonly offhand: Thing<"blow">;
    readonly opportunity: Thing<"blow">;
    readonly twoHanded: Thing<"blow">;
    readonly oneHanded: Thing<"blow">;
    readonly magical: Thing<"blow">;
    readonly silvered: Thing<"blow">;
    readonly monk: Thing<"blow">;
    readonly armed: Thing<"blow">;
    readonly meleeWeapon: Thing<"blow">;
    readonly rangedWeapon: Thing<"blow">;
    readonly simple: Thing<"blow">;
    readonly martial: Thing<"blow">;
};
export type Prop = Thing<"prop">;
/** Род внутри типа: у исчадия — демон или дьявол, у гуманоида — гоблиноид. */
export type Kind = Thing<"kind">;
export declare const kinds: {
    readonly dwarf: Kind;
    readonly gnome: Kind;
    readonly grimlock: Kind;
    readonly titan: Kind;
    readonly lizardfolk: Kind;
    readonly merfolk: Kind;
    readonly sahuagin: Kind;
    readonly demon: Kind;
    readonly devil: Kind;
    readonly shapechanger: Kind;
    readonly goblinoid: Kind;
    readonly elf: Kind;
    readonly orc: Kind;
    readonly human: Kind;
    readonly gnoll: Kind;
    readonly kobold: Kind;
    readonly angel: Kind;
};
export declare const props: {
    readonly finesse: Thing<"prop">;
    readonly light: Thing<"prop">;
    readonly heavy: Thing<"prop">;
    readonly reach: Thing<"prop">;
    readonly thrown: Thing<"prop">;
    readonly twoHanded: Thing<"prop">;
    readonly versatile: Thing<"prop">;
    readonly ammunition: Thing<"prop">;
    readonly loading: Thing<"prop">;
    readonly special: Thing<"prop">;
};
/** Оружие даёт действующее умение. Вариант follow доступен только продолжению атаки. */
export type Weapon = Thing<"weapon"> & {
    issued?: true | "follow";
};
/** Оружие, которого нет в снаряжении: коготь зверя, психический клинок. Числа даёт влияние weapon([оно], { die, type, … }). */
export declare const ownWeapon: (id: string, name: string, issued?: true | "follow") => Weapon;
export type Armor = Thing<"armor"> & {
    readonly armor?: {
        cat: "light" | "medium" | "heavy" | "shield";
        base: number;
        dex: boolean;
        max: number | null;
        str: number;
        stealth: boolean;
    };
    readonly weight?: number;
    readonly gold?: number;
};
/** Род доспеха, если умению важен не один предмет, а весь род. */
export declare const armorKinds: {
    light: {
        kind: "armor";
        id: string;
        name: string;
    };
    medium: {
        kind: "armor";
        id: string;
        name: string;
    };
    heavy: {
        kind: "armor";
        id: string;
        name: string;
    };
    any: {
        kind: "armor";
        id: string;
        name: string;
    };
    shield: {
        kind: "armor";
        id: string;
        name: string;
    };
    metal: {
        kind: "armor";
        id: string;
        name: string;
    };
};
/** Вещь, которую создаёт или требует само умение. */
export type Item = Thing<"item">;
export declare const item: (id: string, name: string) => Item;
export type Class = Thing<"class">;
export interface Subclass extends Thing<"subclass"> {
    readonly of: Class;
}
export type Race = Thing<"race">;
export type Creature = Thing<"creature"> & {
    readonly custom?: true;
};
/** В бестиарии нет карточки. Мастер выбирает собственное существо с такими параметрами. */
export declare const unspecifiedCreature: (id: string, name: string) => Creature;
/** Роль: кого часть касается. me — хозяин умения; target — цель части; actor и victim — виновник и пострадавший события;
 *  bearer — на ком висит эффект; source — кто его повесил; summoned — призванное этим умением; master — хозяин призванного. */
export type Role = Thing<"role">;
export declare const roles: {
    readonly me: Thing<"role">;
    readonly target: Thing<"role">;
    readonly actor: Thing<"role">;
    readonly victim: Thing<"role">;
    readonly bearer: Thing<"role">;
    readonly source: Thing<"role">;
    readonly summoned: Thing<"role">;
    readonly master: Thing<"role">;
    readonly holder: Thing<"role">;
    readonly helper: Thing<"role">;
    readonly cause: Thing<"role">;
    readonly origin: Thing<"role">;
    readonly container: Thing<"role">;
};
export declare const me: Thing<"role">, target: Thing<"role">, actor: Thing<"role">, victim: Thing<"role">, bearer: Thing<"role">, source: Thing<"role">, summoned: Thing<"role">, master: Thing<"role">, holder: Thing<"role">, helper: Thing<"role">, cause: Thing<"role">, origin: Thing<"role">, container: Thing<"role">;
/** Кто угодно из круга: для целей и событий. other — любой, кроме вас; ally и foe — свои и враги, кроме вас. */
export type Side = Thing<"side">;
export declare const sides: {
    readonly anyone: Thing<"side">;
    readonly other: Thing<"side">;
    readonly ally: Thing<"side">;
    readonly foe: Thing<"side">;
    readonly friends: Thing<"side">;
    readonly spirit: Thing<"side">;
    readonly chosen: Thing<"side">;
};
/** chosen — кого вы назвали сами. */
export declare const anyone: Thing<"side">, other: Thing<"side">, ally: Thing<"side">, foe: Thing<"side">, friends: Thing<"side">, chosen: Thing<"side">;
export type Who = Role | Side;
