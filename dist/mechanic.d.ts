import type { Ability } from "./character.js";
import type { Board, Point, Space } from "./geometry/grid.js";
import type { Side } from "./geometry/path.js";
import type { Senses } from "./geometry/senses.js";
import type { Wall } from "./geometry/walls.js";
import type { DamageType } from "./items.js";
interface SlotChoice {
    source: "spell" | "pact";
    level: number;
    left: number;
}
export interface Purse {
    /** Лишнее действие от «Всплеска действий» учитывает приложение. */
    action?: boolean;
    bonus?: boolean;
    reaction?: boolean;
    slots?: readonly SlotChoice[];
    resources?: Readonly<Record<string, number>>;
    /** Сколько применений осталось на сегодня, по Mechanic.id. */
    perDay?: Readonly<Record<string, number>>;
    /** Что ещё не перезарядилось, по Mechanic.id. Нет поля — перезарядку Core не знает, решает ГМ. */
    recharging?: readonly string[];
    legendary?: number;
    /** Заклинания, наложенные в этот ход. */
    cast?: readonly {
        economy: string;
        level: number;
    }[];
}
export type { Ability, DamageType };
export type Skill = "acrobatics" | "animal-handling" | "arcana" | "athletics" | "deception" | "history" | "insight" | "intimidation" | "investigation" | "medicine" | "nature" | "perception" | "performance" | "persuasion" | "religion" | "sleight-of-hand" | "stealth" | "survival";
export type Condition = "blinded" | "charmed" | "deafened" | "frightened" | "grappled" | "incapacitated" | "invisible" | "paralyzed" | "petrified" | "poisoned" | "prone" | "restrained" | "stunned" | "unconscious";
export type Size = "tiny" | "small" | "medium" | "large" | "huge" | "gargantuan";
export type CreatureType = "aberration" | "beast" | "celestial" | "construct" | "dragon" | "elemental" | "fey" | "fiend" | "giant" | "humanoid" | "monstrosity" | "ooze" | "plant" | "undead";
export type Cell = [number, number];
/** Раунд, чей ход и порядковый номер события: им сравнивают, что раньше. round — сквозной счёт раундов по 6 секунд:
 *  новый бой его не сбрасывает, час вне боя прибавляет 600. Номер раунда в очереди стол ведёт отдельно. */
export interface Stamp {
    round: number;
    turn: string;
    n: number;
}
export interface Dice {
    n: number;
    d: number;
    plus?: number; /** Максимум после определения числа и размера костей. */
    maximum?: true;
}
/** Число, которое зависит от участников: «хиты как у хозяина», «столько, сколько нанёс». */
export type Amount = Dice | {
    fixed: number;
} | {
    of: "spellMod" | /** Модификатор, которым бьют оружием. Число ставит стол. */ "attackMod" | "hpMax" | "level" | "slot" | "dealt" | "speed";
    mode?: "fly";
    who?: "actor" | "target";
    type?: DamageType;
    times?: number;
    plus?: Dice;
};
/** Бонус по правилам, своё число ГМа (own, видно везде, где показано) или «10 + круг заклинания». */
export type Bonus = {
    rule: "attack" | "spellAttack" | "spellDc" | Ability | Skill;
} | {
    fixed: number;
    own?: true;
} | {
    base: number;
    plus: "spellLevel";
}
/** Сложность держит в уме мастер: бросок уходит ему, «Быстрые руки», PHB RU, с. 97. */  | {
    ask: true;
};
/** Что меняет ячейка выше: каждые per кругов либо ступени. Ключ ступени — круг ячейки, у заговоров — уровень героя. */
export type Upcast = {
    per: 1 | 2;
    dice?: Dice;
    count?: number;
    flat?: number;
    size?: number; /** Больше запас наложения: метеоры, зачарованные стрелы. */
    uses?: number;
    /** Круг, после которого уже не растёт: «Град шипов», PHB RU, с. 220. */ upTo?: number;
    /** Растёт только то, что сразу, отложенный урон прежний: «Едкий шар», XGE RU, с. 149. */ now?: true;
    /** Кости встают отдельной частью этого вида: «Небесный огонь», PHB RU, с. 242. */ type?: DamageType | {
        choose: string;
    };
    /** Своя прибавка у того, что остаётся от сломанного куска, см. Placed.ruins. Без неё там всё прежнее. */ ruins?: Dice;
} | {
    at: Record<number, {
        dice?: Dice;
        count?: number;
        flat?: number;
        size?: number;
        lasts?: Until[];
    }>;
};
export type Shape = "sphere" | "cone" | "line" | "cube" | "cylinder" | "ring" | "wall";
/** PHB RU, с. 102. К одному броску урона выбранной стихии. */
export type DamageBonus = {
    type: DamageType;
    plus: number;
};
export interface Protection {
    immune?: boolean;
    resistant?: boolean;
    vulnerable?: boolean;
}
export interface Mechanic {
    /** Если при наложении ещё нет урона или его типа, прибавка ждёт первого подходящего броска. */
    delayedDamage?: DamageBonus;
    /** PHB RU, с. 101–102. Только первый спасбросок при наложении. */
    metaSave?: "careful" | "heightened";
    id: string;
    name: string;
    art?: string;
    source: {
        book: string;
        page?: number;
        homebrew?: true;
    };
    spell?: SpellFacts;
    /** Умение с карточки героя, а не заклинание: место и прыжок у него те же. */ card?: true;
    /** Делает не герой, а его спутник: дальность, область и бросок от фигуры, цена с героя. Здесь ключ умения, которым он вызван. */ by?: string;
    /** Не дальше стольких футов от хозяина спутник ещё слышит приказ. */ heard?: number;
    /** Момент запуска. Что при этом тратится, записано в cost. */
    when: {
        kind: "turn";
    } | {
        kind: "minutes";
        value: number;
    } | {
        kind: "event";
        trigger: Trigger;
        ask: boolean;
        /** Кто отвечает: виновник события, тот, с кем оно случилось, или кто-то третий. Не указано — обычная для события сторона, moments.ts. */ by?: Party;
        /** Ещё один повод: «Щит» отвечает и на «Волшебную стрелу», нацеленную на хозяина. */ also?: {
            trigger: Trigger;
            rule: string;
        };
    };
    cost: Cost[];
    if?: When;
    choose?: {
        key: string;
        from: string[];
        /** Этот вариант доступен лишь до назначения места самим заклинателем. */ unmarked?: {
            effect: string;
            value: string;
        };
        /** В одной группе можно отметить несколько вариантов. Первая строка from задаёт исходное значение. */
        toggle?: {
            group: "kinds" | "wards" | "summonGuard";
            name: string;
            empty?: true;
        };
        /** Какой ещё выбор нужен при названном первом варианте. */ after?: string[];
        /** Как назвать вариант, если это вещь самого героя: его оружие. */ names?: Record<string, string>;
    }[];
    target: Target;
    check?: Check;
    outcome: Outcome;
    /** Готовая запись серии атак. После первого попадания разовая прибавка уже использована. */
    afterHit?: Outcome;
    /** Второй удар и после промаха, своим оружием. «Звериная ярость», PHB RU, с. 93. */
    nextStrike?: Pick<Mechanic, "name" | "check" | "outcome">;
    /** Другой исход для варианта из choose: «вместо урона схватить». */
    alt?: Record<string, Record<string, Outcome>>;
    /** Другая цель, проверка или срок для варианта из choose: «Пиротехника», «Гнев природы». */
    ways?: Record<string, Record<string, Partial<Pick<Mechanic, "target" | "check" | "lasts" | "cost" | "nextStrike">>>>;
    upcast?: Upcast;
    /** Срок и концентрация. Обязательны и у того, что решает ГМ: стол ведёт их сам. */
    lasts?: Until[];
    /** Каждую цель бьёт отдельным броском оружие, выбранное этим ключом: «Залп», PHB RU, с. 93. Кости и бонус — самого оружия. */ strikes?: {
        choose: string; /** Кости приёма сверх урона оружия: «Быстрый бросок», TCE RU, с. 42. */
        dice?: Dice; /** Дальнобойная атака, даже если цель вплотную. */
        thrown?: true;
    };
    /** Цель сразу бьёт реакцией один раз оружием. Кость — к урону: «Удар командующего», PHB RU, с. 74. */ bids?: {
        dice?: Dice;
    };
    /** Вид урона называет выпавшая грань кости к{d}: первая грань — первый вид. Из разных граней выбирает бьющий, а две одинаковые бьют ещё раз,
     * по новой цели не дальше hop футов от прежней: «Снаряд Хаоса», XGE RU, с. 165. */ faces?: {
        d: number;
        types: DamageType[];
        hop: number;
    };
    /** Бьёт одним своим ударом с этим id: «Проглатывание» — укусом. Поправил мастер укус — изменилось и оно. */ blow?: string;
    /** notSingle — цель не обязательно одно существо: предмет или перескок на другую. Удвоить такое нельзя. */
    /** XGE RU, с. 167. Приказ выпускает из руки то, чем бьёт наложение, или возвращает его: пока не вернули, бить нечем. */ hand?: "leaves" | "returns";
    tags?: ("magical" | "weapon" | "aroundCorners" | /** Стены месту не помеха: «Создание прохода», PHB RU, с. 278. */ "throughWalls" | "ignoresCover" | "notSingle")[];
    manual?: {
        reason: string;
        recipientMods?: Mod[]; /** Изменение своей видимой магии. PHB RU, с. 116. */
        active?: {
            school: string;
            minutes: number;
        };
    };
    /** Чего стол в этом действии не считает, словами для мастера. Всё остальное он считает сам. */ note?: string;
}
/** О чём заклинание. По этому слову его ищут и подписывают. */
export type SpellKind = "thing" | "creature" | "area" | "barrier" | "aura" | "effect" | "damage" | "heal" | "move" | "form" | "special" | "downtime";
/** kind и en есть у каждой записи каталога. en — английское имя, по нему тоже ищут. */
export interface SpellFacts {
    level: number;
    school: string;
    ritual?: true;
    components: string;
    kind?: SpellKind;
    en?: string;
}
export type Outcome = Partial<Record<"always" | "hit" | "miss" | "crit" | "fail" | "success", Effect[]>>;
export type Cost = {
    economy: "action" | "bonus" | "reaction" | "interaction" | "attack";
} | {
    feet: number;
} | {
    slot: number;
} | {
    resource: string;
    n: number;
} | {
    perDay: number;
} | {
    recharge: number;
} | {
    legendary: number;
} | {
    item: string;
    n: number;
};
/** Дальность до клетки, в которую ставят цель. */
export interface Carry {
    reach: number;
    /** «Телекинез». Ограничение перемещения самой цели по прямой, без прохода сквозь стену. */
    step?: number;
    /** Можно вместо существа взять видимую вещь. Предел веса и ключ сменяемой хватки. */
    lift?: {
        pounds: number;
        grip: string;
        marker: Placed;
    };
    /** «Скрытые пути», XGE RU, с. 28. Дальность от переносимого, видимость от хозяина. */
    fromTarget?: true;
    /** Появляется новое существо, цель остаётся на месте. */ called?: Pick<Creature, "size" | "name">;
    /** Достаточно видеть цель, место видеть не требуется. */ blind?: true;
}
export type Target = {
    kind: "self";
}
/** who — подсказка прицела, а не запрет: «Ошеломляющий удар» действует на другое существо, по которому попали (PHB RU, с. 78),
 *  «Сглаз» — на существо, которое видите (с. 275). По союзнику ответ тоже предлагается. Запрет книги — only.
 *  split: снаряды делятся между целями, цель может повторяться. others: книга говорит «другое существо», себя выбрать нельзя.
 *  gap: цели не дальше стольких футов друг от друга, а с gapFrom — от первой: «Цепная молния».
 *  any: сколько угодно целей, count тогда — предел стола. */
 | {
    kind: "creature";
    count: number;
    reach: number;
    long?: number;
    who: "enemy" | "ally" | "any";
    sight: boolean;
    only?: Filter;
    split?: true;
    others?: true;
    gap?: number;
    gapFrom?: "first";
    any?: true;
    /** Число включает заклинателя, даже если он не отмечен отдельно. */ includesCaster?: true;
    /** Цель заклинания — вещь. Для счёта на поле указано существо у неё или на пути предмета. */
    object?: true;
    /** XGE RU, с. 153. Вместо любой цели можно отметить клетку земли. */
    points?: true;
    spots?: Carry;
    /** Дистанция — от края места, из которого действуют, а не от его середины. 0 — только внутри: «Гнев природы», «Аура живучести». */ around?: true;
}
/** sight — задевает только тех, кого видно: «Слово сияния». count — сколько таких областей ставят: «Метеоритный дождь». */
 | {
    kind: "area";
    shape: Shape | {
        choose: string;
    };
    size: number;
    width?: number;
    height?: number;
    reach: number;
    from: "point" | "self";
    only?: Filter;
    exempt?: "chosen";
    protect?: number;
    others?: true;
    sight?: boolean;
    /** Выбранный размер от одной клетки до size. */
    variable?: true;
    /** Меняется местность, не существа. Вся область должна быть в пределах reach. */
    terrain?: {
        change: number;
    };
    /** Только на тех, кто видит действующего: «Час жатвы», SCAG RU, с. 130. */ seenBy?: true;
    count?: number;
    /** Кому хуже: подсказка первого прицела, не запрет. */ who?: "enemy" | "ally" | "any";
}
/** sight — клетку нужно видеть: «Туманный шаг». */
 | {
    kind: "cell";
    reach: number;
    free: boolean;
    sight?: boolean; /** Положение задаёт игрок, соседнее место не подходит. */
    exact?: true; /** Из тусклого света или темноты в такое же место: «Шаг тени», PHB RU, с. 80. */
    dim?: true; /** Только туда, где уже был в этот ход: «Сапоги извилистого пути», TCE RU, с. 23. */
    been?: true; /** Только рядом с существом: не дальше стольких футов от видимого под наложением героя с одним из этих key либо, без них, от своего. «Безжалостное проклятие», XGE RU, с. 38. */
    near?: {
        feet: number;
        bears?: readonly string[];
    };
};
/** Преимущество или помеха самому броску проверки. if — только у такой цели. ask — чего стол не видит, спрашивает мастера. */
/** fighting: только когда цель сражается с заклинателем или его спутниками, PHB RU, с. 253, 257, 259. В бою это видно по сторонам, вне боя решает мастер. */
export interface CheckEdge {
    mode: "advantage" | "disadvantage";
    if?: Filter;
    ask?: string;
    fighting?: true; /** Цель стоит внутри места, из которого бьют: «Сфера бури», XGE RU, с. 166. */
    inside?: true;
}
export type Check = 
/** half — промах наносит половину: «Кислотная стрела». */
{
    kind: "attack";
    mode: "melee" | "ranged";
    bonus: Bonus;
    half?: true;
    /** PHB RU, с. 205. Характеристика из выбранной записи сохраняется и у последующей атаки. */
    spellAbility?: Ability;
    /** Магическим считается только оружие, не спасбросок при попадании. XGE RU, с. 27. */ weaponMagic?: true;
    edges?: CheckEdge[];
} | {
    kind: "save";
    ability: Ability; /** Спасается только тот, кто против: «Свет» на вещь врага, PHB RU, с. 274. */
    unwilling?: true; /** XGE RU, с. 148. Цель вправе выбрать провал. PHB RU, с. 275. Принятие эффекта без броска провалом не считается. */
    mayFail?: true | "accept"; /** Другой спасбросок на выбор цели: «Гнев природы», PHB RU, с. 87. Стол берёт тот, что лучше у цели. */
    or?: Ability;
    dc: Bonus;
    half?: true;
    edges?: CheckEdge[]; /** Кто в этом состоянии от того, кто действует, проваливает сам: «Мантия величия», XGE RU, с. 11. true — без условия, PHB RU, с. 61. */
    doomed?: Condition | true; /** Спасбросок от магии, хотя сам удар не волшебный: клюв кокатрикса. */
    magical?: true; /** Урон не зависит от спасброска: «Раскалённый металл», PHB RU, с. 272. */
    whole?: true;
    /** Такая цель проходит сама, без броска: глухой и «Диссонирующий шёпот», PHB RU, с. 222. */ passes?: Filter;
}
/** Проверка против сложности: вырваться, «Контрзаклинание», первая помощь. auto: ячейка не ниже круга чужого заклинания. */
 | {
    kind: "ability"; /** casting — базовая характеристика заклинателя: «Контрзаклинание», PHB RU, с. 233. */
    ability: Ability | "casting"; /** Другая характеристика на выбор того, кто бросает: «Эвардовы чёрные щупальца», PHB RU, с. 289. */
    or?: Ability;
    /** Список — выбирает тот, кто бросает: вырваться Атлетикой или Акробатикой, PHB RU, с. 195. */ skill?: Skill | Skill[];
    dc: Bonus;
    auto?: "slotAtLeastTarget"; /** Прибавка к броску у того, кто накладывает. Ставит castAct. */
    bonus?: number;
} | {
    kind: "contest";
    actor: Skill | Skill[] | {
        bonus: number;
        advantageUpTo?: Size;
    } | /** Базовая характеристика заклинателя: «Телекинез», PHB RU, с. 281. */ "casting";
    target: Skill[]; /** Цель отвечает самой характеристикой, а не навыком. */
    versus?: Ability;
};
export type Party = "actor" | "target" | "other" | "all";
/** Все заполненные условия должны выполниться. */
export interface When {
    source?: "visible" | "within5";
    /** Тот, кто бьёт по носителю, в 5 футах от него, дальше либо виден ему: «Сбитый с ног», «Уклонение». */ attacker?: "within5" | "beyond5" | "visible";
    /** Другая сторона броска видит носителя («Огонь фей»). */ visible?: true;
    /** Другая сторона броска носителя не видит: «Невидимый». Неизвестно — считается, что не видит. */ unseen?: true;
    /** Другая сторона броска — союзник того, кто наложил эффект: «Помощь» в атаке. */ ally?: true;
    /** Дееспособный союзник носителя в 5 футах от цели броска: «Тактика стаи». */ pack?: true;
    /** Носитель держит заклинание концентрацией: «Стойкая магия», XGE RU, с. 26. */ focused?: true;
    /** Бьют вслед уходящему: «Побег от орды», PHB RU, с. 93. */ chase?: true;
    /** Атака, на которую отвечают, попала: «Щит», «Ошеломляющий удар». */ hit?: true;
    /** Другая сторона вне этого места: стрела пересекает его край. «Защитный ветер», XGE RU, с. 150. */ outside?: true;
    /** Не дальше стольких футов другой носитель такого же наложения от того же источника: «Ободряющая связь», TCE RU, с. 32. */ kin?: number;
    /** Какая это атака: «Парирование» отбивает рукопашную, камень ловят из воздуха. type — такой урон в ней есть. */ strike?: {
        mode?: "melee" | "ranged";
        type?: DamageType[];
    };
    /** Наложение на самом наложившем либо на другом: «Левитация», PHB RU, с. 234. */ self?: boolean;
    /** Носитель дееспособен. Скорость здесь ни при чём, в отличие от able: «Аура страха» адского исчадия. */ capable?: true;
    /** Носитель дееспособен и его скорость не 0: «Уклонение». */ able?: true;
    /** Другая сторона броска подходит: «Защита от добра и зла». */ other?: Filter;
    /** Другая сторона — не тот, кто наложил эффект: «Вызов на дуэль». */ elsewhere?: true;
    /** Другая сторона — тот, кто наложил: «Длань Бигби» прикрывает хозяина, PHB RU, с. 222, «Проклятие» мешает бить его, с. 268. */ atSource?: true;
    /** Бросок против заклинания или другой магии: «Круг силы». */ magic?: true;
    /** Не в ход наложения, а в следующий ход того, кто наложил: «Меткий удар», PHB RU, с. 239. Вне боя ходов нет, и ждать нечего. */ later?: true;
    /** Другая сторона полагается на зрение и видеть сквозь иллюзии не может: «Размытый образ», PHB RU, с. 272. */ fooled?: true;
    /** Другая сторона не дальше стольких футов от источника, и он её видит: «Звериные узы», XGE RU, с. 150. */ besideSource?: number;
    /** Чем бьют: «Каратели», «Доспех Агатиса». */ blow?: "melee" | "ranged" | "weapon";
    target?: Filter;
    tookDamage?: DamageType[];
    notTookDamage?: DamageType[];
    notIn?: string[];
    hp?: "zero" | "positive";
    hurt?: true;
}
export interface Filter {
    bears?: readonly string[]; /** Под наложением действующего с этим key: «Длань Бигби» сжимает того, кого держит, PHB RU, с. 222. */
    under?: string; /** Не под наложением действующего с этим key: «Разящее око», PHB RU, с. 272. */
    spared?: string; /** Под наложением действующего с этим key и уже ранил кого-то, кроме него: «Непоколебимая метка», XGE RU, с. 31. */
    provoked?: string;
    metalArmor?: true; /** Враждебна тому, кто действует: «Щегольство», XGE RU, с. 49. */
    foe?: true; /** Видит или слышит: «Требование порядка», TCE RU, с. 33. */
    aware?: true; /** Слышит обращённые к нему слова, PHB RU, с. 215. */
    hears?: true;
    type?: CreatureType[];
    notType?: CreatureType[];
    maxSize?: Size;
    condition?: Condition[];
    notCondition?: Condition[]; /** Нет иммунитета к этим состояниям: «Порицание врага», PHB RU, с. 88. */
    open?: Condition[];
    grappledByActor?: true; /** Держит того, кто действует: «Шипастая шкура». */
    grapplesActor?: true;
    willing?: true;
    /** Осталось место для нового захвата. Один из вариантов должен вместить всех, кого уже держат, и новую цель. */
    gripLimit?: {
        maxSize: Size;
        count: number;
    }[];
    /** «Превращение» не действует на цель с 0 хитов, PHB RU, с. 263. When.hp — про того, кто действует. */ hp?: "zero" | "positive";
    /** Сделано из неорганического: «Дребезги». */ inorganic?: true; /** Хитов не больше: «Слово силы: смерть». */
    hpUpTo?: number; /** PHB RU, с. 59. */
    crUpTo?: number; /** PHB RU, с. 224. Нижняя граница Интеллекта цели. */
    minInt?: number; /** В тусклом свете или в темноте: «Теневой клинок», XGE RU, с. 167. */
    dim?: true; /** Не меньше такого размера: «Опутывающий удар», PHB RU, с. 250. */
    minSize?: Size; /** PHB RU, с. 224. Интеллект не выше: «Дружба с животными». */
    maxInt?: number;
    /** Мертва: «Возрождение». */ dead?: true;
    /** Кто угодно, кроме хозяина этого спутника: «Гнойная аура», TCE RU, с. 112. */ notMaster?: true;
    /** Хиты не полные: «Погребальный звон». */ hurt?: true;
    /** Летит: «Власть над ветрами», XGE RU, с. 147. */ flying?: true;
    /** Поддерживает концентрацию: «Метель», PHB RU, с. 238. */ focused?: true;
    /** Невосприимчив хоть к одному из этих видов урона: «Зловонное облако», PHB RU, с. 228. */ immune?: DamageType[];
    /** Достаточно одного совпадения, а не всех. */ any?: true;
}
export type Trigger = "attackDeclared" | "attackKnown" | "damageKnown" | "casting" | "leavesReach" | "turnStart" | "turnEnd" | "otherTurnEnd" | "enter" | "down" | "dies" | "vanish" | "damaged" | "saveFailed" | "initiative" | "targetedBy"
/** Само двинулось: «Громовой клинок». Падает с высоты: «Падение пёрышком». */  | "moves" | "falls"
/** Герой оплатил применение карточки. */  | "used"
/** Подготовленное действие: повод назвал сам игрок. */  | "ready";
export type Effect = 
/** Засада по обычным правилам Скрытности. */ {
    kind: "hide";
}
/** to: по умолчанию цель; actor — тот, кто действует («вампир лечится на столько же»). */
/** note — когда или чему, словами карточки: «За каждые 5 фт перемещения». brief — слово плашки прицела, без которого число прочтут неверно: «за 5 фт». */
 | {
    kind: "damage"; /** XGE RU, с. 159. Другая кость при неполных хитах. */
    wounded?: number;
    /** После сдвига, и только если цель оказалась не дальше стольких футов: «Лассо молнии», SCAG RU, с. 143. */ near?: number;
    /** Не опускает ниже 1 хита: «Поражение», PHB RU, с. 261. */ spares?: true;
    /** Такой цели — наибольший урон, без броска: «Усыхание», PHB RU, с. 286. */ most?: Filter;
    parts: {
        dice: Amount;
        type: DamageType | {
            choose: string;
        };
    }[];
    to?: "actor";
    note?: string;
    brief?: string;
} | {
    kind: "heal";
    dice: Amount;
    to?: "actor";
    note?: string;
} | {
    kind: "temp";
    dice: Amount;
    to?: "actor";
    other?: {
        nearTarget: number;
        sight: true;
    };
    note?: string;
} | {
    kind: "hpMax";
    dice: Amount;
    sign: 1 | -1;
    until: Until[];
    note?: string;
    /** Проходит вместе с болезнью: «Поражение», PHB RU, с. 261. */ affliction?: "disease";
}
/** Теряет хиты, а не получает урон: ни вида, ни сопротивления, ни проверки концентрации. Адская рана, кровь для стирга. */
 | {
    kind: "lose";
    dice: Amount;
}
/** rolled — к КД прибавляется выпавшее на костях этого удара: «Цветение клинков», XGE RU, с. 10. */
/** rolls — кость бросают при наложении, выпавшее прибавляется к КД: «Активное уклонение», PHB RU, с. 73. У прыжка (hop) выпавшее умножает футы. */
 | {
    kind: "apply";
    effect: Imposed; /** Сохранить точку источника. */
    here?: true;
    to?: "actor"; /** Второй источник наложения. */
    from?: "master";
    rolled?: "ac";
    rolls?: Dice;
}
/** Вернуть потраченную ячейку не старше выпавшего. once — наложение, с которым второй раз нельзя: «Поддерживающая магия», TCE RU, с. 25. */
 | {
    kind: "slot";
    upTo: Dice;
    once: Imposed;
}
/** spells — все заклинания на цели или одно место на поле, круг не выше ячейки снимается без проверки: «Рассеивание магии», PHB RU, с. 273. */
 | {
    kind: "end"; /** PHB RU, с. 227. Одна известная причина либо случайная из всех. */
    knownOrRandom?: true;
    what: "concentration" | "condition" | "effect" | "exhaustion" | "spells" | "curse" | "ailment";
    id?: string | {
        choose: string;
    }; /** Своё, а не цели: «Обнаружение мыслей» кончает успех цели, PHB RU, с. 245. */
    to?: "actor"; /** Наложенное только такими существами: «Рассеивание добра и зла», PHB RU, с. 273. */
    by?: CreatureType[];
}
/** flee — уходит своим ходом прочь: «Диссонирующий шёпот». stand — встать за реакцию (PHB RU, с. 277). rise и fall — вверх и вниз: «Левитация», «Притяжение земли». in и out — внутрь этого места и на ближайшую свободную клетку снаружи, футы не считают. Внутри тесно — случайный из тех, кого держали, вываливается ничком: «Водяная сфера», XGE RU, с. 148. */
 | {
    kind: "move";
    feet: Amount; /** Продолжение после успешного перехода. Цель выбирают из нового места. */
    arrival?: Mechanic; /** XGE RU, с. 28. Другая фигура через put может переноситься телепортацией. */
    teleport?: true;
    how: "push" | "pull" | "teleport" | "self" | "flee" | "rise" | "fall" | "stand" | "in" | "out" | /** В клетку, которую назвали для этой цели, см. spots. */ "put"; /** Для out: что вместо этого, когда самого места уже нет: «Водяная сфера» роняет, XGE RU, с. 148. */
    gone?: Effect[]; /** От середины самого места или к ней: «Водоворот», XGE RU, с. 147. */
    centre?: true; /** Куда сдвинет, решает к4: север, юг, восток, запад. «Нашествие», XGE RU, с. 156. */
    random?: true;
    /** К футам прибавляется выпавшее на костях этого удара. */ rolled?: true;
    provokes?: false;
    /** XGE RU, с. 60. Летит до выбранной клетки, даже если своей скорости полёта нет. */ flight?: true;
    /** Клетку может занимать свой Маленький или Средний: тогда они меняются местами. PHB RU, с. 119. */ swap?: true; /** Цена следующего перемещения под той же концентрацией. */
    repeat?: "bonus" | "action";
    /** Берёт с собой одного согласного не больше себя в 5 футах. Он встаёт в 5 футах от места прибытия: «Переносящая дверь», PHB RU, с. 255. all — всех согласных рядом, любого размера: «Огненная телепортация», TCE RU, с. 36. */ friend?: true | "all";
    /** Вслепую на занятое место: этот урон прыгуну и спутнику вместо прыжка. */ crash?: Effect[];
} | {
    kind: "place";
    what: Placed;
    /** Приказом добавить часть места. limit — число точек, layer — сплошные непересекающиеся участки,
     *  exclusive — один из вариантов, независимо от того, сколько точек у выбранного. */
    section?: {
        limit?: number;
        layer?: string;
        exclusive?: string; /** Продлить саму область до указанного числа клеток. */
        extend?: number;
    }; /** PHB RU, с. 232. Спасбросок для выхода реакцией до появления стены. */
    encloses?: Ability; /** Повторить выбранное действие в том же месте. */
    again?: {
        key: string;
        value: string;
        change?: true;
    }; /** Ставят на существо, а его самого сдвигают рядом: «Кости земли», XGE RU, с. 153. */
    aside?: true;
}
/** order: own — свой ход, shared — один ход на всех, after — сразу за хозяином (TCE RU, с. 109), master — в ход хозяина, по команде за command.
 *  pick — вид выбирают по опасности: «Призыв животных». grows — показатели от ячейки и хозяина: «Призыв духа зверя». */
 | {
    kind: "summon";
    creature: string | {
        choose: string;
    };
    count: Dice;
    order: "own" | "shared" | "after" | "master";
    after?: Dice;
    until?: Until[];
    command?: Cost[];
    /** Спутник умения: своя запись с числами хозяина. creature — ключ умения, по нему спутника узнают карточки (Mechanic.by). */ body?: Creature;
    /** Вид из бестиария: чего в body нет, берут у него. См. companions.ts. */ like?: string | {
        choose: string;
    };
    /** Изменения печатного вида при призыве. Новые особенности дополняют его собственные. */
    form?: Pick<Creature, "size" | "type" | "name" | "traits">;
    /** Не говорит, даже если говорит исходный вид. XGE RU, с. 163. */ mute?: true;
    /** Временные хиты при появлении. */ temp?: number;
    /** Преследует только указанную цель до нуля её хитов. Вблизи цель спасается от заклинаний хозяина с помехой. */
    pursuit?: {
        saveFeet: number;
    };
    /** Сколько доступных целей выбрано, в пределах числа по кругу. XGE RU, с. 159. */ quantity?: string;
    /** Кого приходит больше одного, по числу существ: «Призыв животных», PHB RU, с. 264. */ counts?: Record<number, string[]>;
    /** На нуле хитов исчезает, тела не остаётся. */ fades?: true;
    /** Что оно делает по слову хозяина, без его действия: «Призыв духа зверя», TCE RU, с. 109. У каждого приказа by — этот же ключ. */ orders?: Mechanic[];
    /** Столько приказов в ход. */ again?: number;
    /** Атаковать не может: «Поиск фамильяра», PHB RU, с. 260. */ harmless?: true;
    /** Один на хозяина. PHB RU, с. 260. При смене формы можно остаться на своей клетке. */ sole?: true | "reform";
    /** Во сколько раз их больше с такой ячейки: «Призыв животных», PHB RU, с. 264. */ times?: Record<number, number>;
    /** Сколько добавит каждый круг выше from: «Восставший труп», «Оживление вещей», PHB RU, с. 217 и 249. */ adds?: {
        from: number;
        n: number; /** Доля ещё одной вещи, оставшаяся на базовом круге. */
        remainder?: number;
    }; /** То же, уже посчитанное для ячейки. */
    grown?: {
        times: number;
        more: number;
    };
    /** Против всех, и хозяина тоже: «Призыв низших демонов», XGE RU, с. 161. */ hostile?: true;
    /** Кого и сколько придёт, решает кость при наложении. */ rolls?: {
        die: number;
        rows: {
            upTo: number;
            like: string;
            count: number; /** Другие виды на выбор ведущего. */
            other?: string[];
        }[];
    };
    /** С какой ячейки можно позвать этот вид. Нет в списке — с любой: «Призыв высшего демона», XGE RU, с. 161. */ needs?: Record<string, number>;
    /** Спасбросок в конце каждого его хода. Успех — вышел из-под власти до конца заклинания, а без концентрации держится ещё столько раундов. */ leash?: {
        check: Check;
        stays: Dice; /** Заклинатель может сказать это вслух перед спасброском и дать помеху. */
        spoken?: string;
    };
    /** Прибавка к его атакам и урону: «Пляска смерти», XGE RU, с. 159. */ gift?: Amount;
    pick?: {
        type: CreatureType[];
        sets: {
            count: number;
            cr: string;
        }[];
    };
    grows?: {
        from: number;
        ac?: 1;
        hp?: number;
        damage?: 1;
        attacks?: "half";
        toHit?: "caster";
    };
} | {
    kind: "check";
    check: Check;
    outcome: Outcome;
}
/** Спутник, который это сделал, исчезает: «Взрывоопасная пушка», TCE RU, с. 16. */  | {
    kind: "leave";
}
/** Истощение: прибавляет ступени к той, что есть, PHB RU, с. 291. */
 | {
    kind: "exhaust";
    levels: number; /** Ступени уходят вместе с этим сроком: «Болезненное сияние», XGE RU, с. 147. */
    until?: Until[];
}
/** Отряд узнаёт защиты этого вида существ: «Охотничьи чувства», XGE RU, с. 55. */
 | {
    kind: "reveal";
    what: "defence";
}
/** Первая помощь: стабилен, но в сознание не приходит. */
 | {
    kind: "stabilize";
}
/** Прервать действие, на которое ответили. Цену оно не возвращает. */
 | {
    kind: "cancel"; /** Мягкий спуск в футах за раунд до конца срока. */
    descent?: number;
} | {
    kind: "outcome";
    set: "success" | "fail" | "miss";
}
/** Выполнить другое своё действие: «атака хвостом», удар оружием. */
 | {
    kind: "use";
    mechanic: string;
    n?: number;
    /** Выбирает стол, от любой стороны. Если никого нет, можно сблизиться без удара. TCE RU, с. 110. */
    randomWithin?: number;
    otherwise?: {
        toward: "enemy";
        speed: number;
        free?: true;
    };
}
/** Столько выстрелов сверх действия «Атака», до конца хода: «Быстрый колчан», PHB RU, с. 213. Только у приказа наложению. */
 | {
    kind: "shots";
    n: number;
}
/** Наложение, которому приказали, становится другим, срок и концентрация прежние: «Смена обличья», PHB RU, с. 277. Только у приказа наложению. */
 | {
    kind: "become";
    name: string;
    mods: Mod[];
}
/** Запас хитов по возрастанию: «Сон». */
 | {
    kind: "pool";
    dice: Dice;
    effect: Imposed;
    skip?: Filter;
    immune?: Condition;
    note?: string;
}
/** Разное по тому, какова цель: «Погребальный звон», «Слово силы: оглушение». */
 | {
    kind: "if";
    target: Filter;
    then: Effect[];
    else?: Effect[];
}
/** Второй круг последствий вокруг цели или действующего: «Ледяной нож», «Град шипов». others — кроме самой цели. */
/** who — вокруг кого: сделавшего или того, кого только что позвали. */
 | {
    kind: "around";
    who?: "actor" | "called";
    size: number;
    others?: true; /** По выбору, стол берёт врагов: «Священное оружие», XGE RU, с. 164. */
    picks?: true;
    count?: number;
    only?: Filter;
    check?: Check;
    outcome: Outcome;
}
/** Бросок по таблице: «Замешательство», «Радужные брызги». */
 | {
    kind: "table";
    die: number;
    rows: {
        upTo: number;
        name: string;
        effects: Effect[]; /** Та же грань по таблице карточки. В старом бою — surge. */
        table?: string;
        surge?: true;
    }[];
}
/** Общий запас, который делят между целями: «Множественное полное исцеление». half — никому не выше половины хитов. */
 | {
    kind: "share";
    pool: Amount;
    give: "heal" | "temp";
    most?: "half"; /** Прибавка каждому сверх запаса. */
    each?: number;
}
/** Вернуть к жизни того, кто умер не раньше стольких минут назад. */
 | {
    kind: "revive";
    within: number;
    hp: Amount;
} | {
    kind: "slay";
}
/** Ходы подряд: «Остановка времени». */
 | {
    kind: "turns";
    dice: Dice;
}
/** Удар своим оружием: «Громовой клинок». */
 | {
    kind: "weapon";
} | {
    kind: "form";
    creature: string | {
        choose: string;
    };
    hp: "own" | "new";
    overflow: boolean;
    keep: Ability[];
    until: Until[];
} | {
    kind: "ask";
    text: string;
};
export interface Edge {
    of: "target" | "source";
    at: "turnStart" | "turnEnd";
}
/** edge + skip: 0 — ближайшая граница, даже если этот ход уже идёт, 1 — граница следующего хода. */
export type Until = {
    edge: Edge;
    skip: 0 | 1;
} | {
    rounds: number;
    edge: Edge;
} | {
    minutes: number;
} | {
    concentration: true;
} | {
    rest: "short" | "long";
    by?: "source";
} | {
    leave: true;
} | {
    uses: number;
} | {
    down: true | /** Упал сам наложивший: «Охраняющая связь», PHB RU, с. 252. */ "source";
} | {
    incapacitated: true | "source";
} | {
    manual: true;
}
/** На этой границе хода носитель дальше стольких футов от источника либо источник его не видит. PHB RU, с. 49.
 *  Без at — сразу, как только оказался дальше, и только по расстоянию: «Вызов чемпиона», SCAG RU, с. 133. */  | {
    beyond: number;
    at?: Edge;
}
/** Пока длится ярость носителя. PHB RU, с. 48. */  | {
    raging: true;
}
/** Пока у носителя остались временные хиты: «Симбиотическая сущность», TCE RU, с. 40. */  | {
    drained: true;
};
/** Чем грозит провал спасброска: состоянием или ядом, который ранит. alone — нацелено на него одного. */
export type Peril = Condition | "poison" | "alone";
export type RollKind = "attack" | "save" | "check" | "initiative" | "death" | "concentration" | "damage";
/** label — подпись части эффекта, если она отличается от его имени: ступени истощения. */
export type Mod = Influence & {
    label?: string;
};
export type Influence = 
/** ask: игрок сам решает, тратить ли кость («Указание»). Такая кость предлагается, а не прибавляется молча. */
/** arms — только ударом выбранного оружия, здесь ключ из choose: «Священное оружие», PHB RU, с. 86. */
{
    to: RollKind[];
    arms?: string;
    needs?: "sight" | "hearing";
    ability?: Ability | {
        choose: string;
    }; /** Только эти умения: «Бесследное передвижение». */
    skill?: Skill[] | {
        choose: string;
    }; /** Кость не чаще раза в ход: «Ободряющая связь», TCE RU, с. 32. */
    turn?: true; /** На к20 не меньше: «Красноречие». */
    least?: number; /** Эти грани к20 перебрасываются один раз: «Везучий», PHB RU, с. 28. */
    reroll?: number[]; /** Только спасброски, при провале которых грозит одно из этих состояний: «Контрочарование», PHB RU, с. 54. */
    versus?: Peril[];
    dice?: Dice;
    sign?: 1 | -1;
    flat?: number; /** Бонус мастерства, если его там ещё нет, у умения — второй такой же: «Усиление навыка», XGE RU, с. 168. */
    mastery?: true;
    mode?: "advantage" | "disadvantage";
    ask?: true;
    when?: When;
}
/** Броски по носителю. social: проверки общения того, кто наложил эффект («Очарованный»). */
 | {
    against: "attack" | "social";
    by?: "source";
    mode: "advantage" | "disadvantage";
    when?: When;
}
/** Настолько меньше дробящий, колющий и рубящий урон от немагического оружия: «Мастер тяжёлых доспехов», PHB RU, с. 167. */
 | {
    soak: number;
} | {
    stat: "ac" | "speed" | "hpMax";
    flat?: number;
    times?: number;
    min?: number;
    when?: When;
}
/** КД без доспеха считается от другого числа: «Доспехи мага». */
 | {
    acBase: number;
    plus: Ability[];
}
/** Новый способ движения: «Полёт». */
 | {
    gives: "fly" | "swim" | "climb" | "burrow";
    feet: number | /** Столько же, сколько ходит: «Паук», PHB RU, с. 255. */ "walk"; /** И больше никак: «Газообразная форма», PHB RU, с. 219. */
    only?: true;
}
/** Поднят над землёй на столько футов и сам не двигается: «Левитация», PHB RU, с. 234. */
 | {
    lifted: number;
}
/** Летать не может: «Узы земли», XGE RU, с. 168. */
 | {
    grounded: true;
}
/** Прыгает во столько раз дальше: «Прыжок», PHB RU, с. 269. */
 | {
    leaps: number;
} | {
    move: "crawl";
} | {
    failCheck: ("sight" | "hearing")[];
}
/** nonmagical — только от оружия без магии: «Каменная кожа». */
 | {
    damage: DamageType[] | "all";
    how: "resist" | "immune" | "weak";
    from?: "nonmagical" | /** Только от атак оружием, хоть и магическим: «Защита от оружия», PHB RU, с. 227. */ "weapon" | /** Устойчивость исчадия, PHB RU, с. 109. Заклинаниям сопротивляется, магическому оружию нет. */ "exceptMagicWeapon";
}
/** Вид урона из choose. lost — сопротивление ему пропадает: «Защита от энергии», «Стихийное проклятие». */
 | {
    chosenDamage: string;
    how: "resist" | "lost";
} | {
    conditionImmune: Condition[]; /** PHB RU, с. 275. От каких существ. */
    by?: CreatureType[]; /** Снять и прежнее состояние. */
    ends?: true;
} | {
    flee: number;
}
/** Что видно поверх родного облика. «Изгнание неверного», PHB RU, с. 87, сильнее маскировки до конца изгнания. */
 | {
    guise: "disguise" | "true";
}
/** В действии «Атака» на атаку оружием больше, и её попадание добавляет эти кости вида оружия: «Угроза из засады», XGE RU, с. 54. */
 | {
    extraStrike: Dice;
}
/** В действии «Атака» ударов не меньше стольких: «Трансформация Тензера», XGE RU, с. 167. Со своей «Дополнительной атакой» не складывается. */
 | {
    attacks: number;
}
/** Удары вслед только по источнику: «Щегольство», XGE RU, с. 49. */
 | {
    chases: "source";
}
/** По носителю вслед не бьют: «Эфирный шаг», XGE RU, с. 54. */
 | {
    slips: true;
}
/** Граничный эфир. Дальность восприятия и урон за фут при возврате, PHB RU, с. 289. */
 | {
    ethereal: {
        sight: number;
        perFoot: number;
    };
}
/** Действие этого хода уйдёт только на заклинание не ниже этого круга: «Бурная магия» до заклинания, XGE RU, с. 60. */
 | {
    casting: number;
}
/** PHB RU, с. 104. Срабатывает при наложении подходящего заклинания. */
 | {
    nextSpell: "hinder" | "maximum";
}
/** PHB RU, с. 104. Вместо действия, пока действует наложение. */
 | {
    castAs: "bonus";
}
/** Может сразу, пусть и в чужой ход, реакцией пройти до своей скорости, и вслед ему не бьют: «Мантия вдохновения», XGE RU, с. 11. */
 | {
    strides: true;
}
/** Знает, где в стольких футах такие существа, и вид каждого, пока они не за полным укрытием: «Божественное чувство», PHB RU, с. 84. */
 | {
    senses: CreatureType[];
    feet: number;
    locationOnly?: true;
    guardedBy?: string;
}
/** Только присутствие вида. Ни местоположения, ни числа существ. PHB RU, с. 92. */
 | {
    presence: CreatureType[];
    feet: number;
    favored?: number;
}
/** «Скрытой атаке» источника по носителю преимущество не нужно, помеха мешает: «Проницательный бой», XGE RU, с. 51. */
 | {
    opens: "source";
}
/** Попавшей атаке источника или его союзника носитель уязвим ко всему её урону: «Путь к могиле», XGE RU, с. 34. */
 | {
    exposed: true;
}
/** PHB RU, с. 196, 222. Половина укрытия у носителя либо у источника против носителя. */
 | {
    shelters: "self" | "source";
}
/** Заклинание носителя за ячейку, вернувшее кому-то хиты, лечит ещё и рядом: одного не дальше within футов («Чаша», TCE RU, с. 38)
 * либо, без числа, каждого своего внутри места этого же эффекта («Дух единорога», XGE RU, с. 26). */
 | {
    afterHeal: Dice | {
        fixed: number;
    };
    within?: number;
    recipients?: "inside";
}
/** По своей воле не отходит от источника дальше стольких футов: «Вызов чемпиона», SCAG RU, с. 133. */
 | {
    leash: number;
} | {
    crit: "within5";
} | {
    autoFail: Ability[];
} | {
    forbid: ("action" | "bonus" | "reaction" | "move" | "speak" | "audible" | "approachSource" | "attackSource" | "verbal" | /** Выше заговора. */ "spells" | /** Любое заклинание. */ "cast")[];
}
/** Доплата к попаданию по отмеченной цели. by: source — бьёт хозяин метки, bearer — бьёт носитель эффекта. */
 | {
    onHit: {
        dice: Dice;
        weapon?: true;
        melee?: true; /** Только дальнобойной атакой: «Град шипов», PHB RU, с. 220. */
        ranged?: true; /** Цель не дальше стольких футов: «Покров духа», TCE RU, с. 107. */
        within?: number; /** Одно применение берёт сам выстрел, попал он или нет: «Пылающие стрелы», XGE RU, с. 162. */
        shot?: true; /** Только первое попадание в свой ход: «Мощь великана». */
        turn?: true; /** Только этим оружием: ключ из choose. */
        arms?: string; /** После атаки: крит эти кости не удваивает. */
        apart?: true; /** Вместо dice, если у атаки преимущество: «Ядовитый удар». */
        keen?: Dice; /** Весь урон удара становится этого вида: «Планарный воин», XGE RU, с. 53. */
        whole?: true; /** Не только попадание, но и любой урон: «Проклятие Ведьмовского клинка», XGE RU, с. 36. */
        any?: true; /** weapon — того же вида, что у удара: «Метка охотника». blow — того же вида, что у самого урона, хоть бы и от заклинания. */
        type: DamageType | "weapon" | "blow" | {
            choose: string;
        };
    };
    by: "source" | "bearer";
}
/** Атаки источника по носителю критуют с такой грани к20: «Проклятие Ведьмовского клинка», XGE RU, с. 36. */
 | {
    critFrom: number;
} | {
    blocks: string;
} | {
    grant: "action";
    only: string[];
} | {
    immuneTo: string;
    until: Until[];
}
/** Не действуют заклинания до такого круга: «Сфера неуязвимости». all — никакая магия: «Преграждающее магию поле». */
/** Заклинания не выше этого круга, наложенные снаружи места, внутри не действуют. Круг — самого заклинания, а не ячейки. «Сфера неуязвимости», PHB RU, с. 281. */  | {
    blocksUpTo: number | "all";
}
/** Максимум хитов не уменьшить: «Аура жизни», PHB RU, с. 211. */  | {
    keeps: "hpMax";
}
/** Чувства и свет: «Тёмное зрение», «Свет». seen — невидимость не помогает: «Огонь фей». */
 | {
    sense: "darkvision" | "blindsight" | "truesight" | "tremorsense" | "invisible" | "ethereal";
    feet: number;
} | {
    light: {
        bright: number;
        dim: number;
    };
} | {
    seen: true;
}
/** Нет на поле: «Изгнание», «Лабиринт». */  | {
    away: true;
    travel?: "plane" | "teleport"; /** Вернуться к точке этого наложения источника. */
    returnTo?: string;
}
/** Что не задерживает: труднопроходимая местность, вода, чужая магия, которая опутывает, парализует и замедляет. «Свобода перемещения», PHB RU, с. 274. */  | {
    ignores: ("difficult" | "restrained" | "water")[];
} | {
    jump: number;
    vertical?: true;
} | {
    halfFall: true;
} | {
    carry: number;
}
/** Меньше обычного за ход: «Замедление», «Ментальная плеть Таши». */  | {
    limit: "attacks" | "oneOf";
    n: number;
}
/** Кто целится в носителя, сначала спасается: «Святилище». */  | {
    guard: Check;
}
/** Оружие в руке: «Дубинка», «Магическое оружие». */  | {
    weapon: {
        die?: number; /** Удар без оружия: «Смена обличья», PHB RU, с. 277. */
        fist?: true; /** Вид урона вместо своего. */
        type?: DamageType;
        ability?: "casting"; /** Модификатор наложившего числом, его ставит numbered. */
        mod?: number; /** Только такое оружие: «Дубинка», PHB RU, с. 224. */
        only?: string[]; /** Только без своей магии: «Магическое оружие», PHB RU, с. 237. */
        plain?: true;
        magical?: true; /** Только выбранное: ключ из choose. */
        arms?: string; /** Дальнобойная атака наносит вместо урона оружия это, при промахе половину: «Молниевая стрела», PHB RU, с. 240. */
        shot?: {
            dice: Dice;
            type: DamageType;
        };
    };
}
/** Лечение по наибольшей грани или никакого: «Маяк надежды», «Леденящее прикосновение». */  | {
    heals: "max" | "none";
}
/** Упав до нуля, остаётся с одним хитом: «Защита от смерти». */  | {
    standsAt: 1;
}
/** Хозяин получает тот же урон: «Охраняющая связь». */  | {
    shares: "damage";
}
/** Успех спасброска за половину — ничего: «Круг силы». */  | {
    evasion: true;
    when?: When;
}
/** Урон оружием от этой характеристики вдвое меньше: «Луч слабости». */  | {
    halves: Ability;
}
/** Двойники: «Отражения». */  | {
    images: number;
}
/** Становится такого размера, если был меньше и хватает места: «Мощь великана», TCE RU, с. 45. */  | {
    grows: Size;
}
/** На размер больше или меньше, больше — только если хватает места: «Увеличение/уменьшение», PHB RU, с. 284. */  | {
    sized: 1 | -1;
}
/** Кого бить, решает случай: любой, кого он видит и достаёт. «Изобилие врагов», XGE RU, с. 151. */  | {
    astray: true;
}
/** Наложивший всегда знает, где носитель: от него не спрятаться, и невидимость против него не помогает. «Пронзание разума», XGE RU, с. 162. */  | {
    tracked: true;
}
/** Первый за ход урон этого вида по носителю, от кого угодно, добавляет такие же кости: «Проклятье стихий», XGE RU, с. 162. */  | {
    wound: Dice;
    type: {
        choose: string;
    };
};
export interface FormPool {
    id: string; /** wild — «Дикий облик», spell — превращение заклинанием. */
    kind: "wild" | "spell";
    current: number;
    max: number;
}
export interface Imposed {
    /** PHB RU, с. 67, 263. Срок и концентрация у наложения, хиты героя не заменяются. */
    form?: FormPool;
    /** PHB RU, с. 218, 237, 278. Только отмеченное в данных, без догадок по названию. */
    affliction?: "disease" | "curse" | "abilityLoss";
    key: string;
    name: string;
    art: string;
    mods: Mod[];
    conditions: Condition[];
    /** Кончается при первом наступившем. */
    until: Until[];
    tick?: {
        at: Edge;
        if?: When;
        outcome: Effect[];
    };
    /** at — на границе хода, hurt — за каждое получение урона. У «Подчинения личности» только урон, у «Жуткого смеха» оба повода. */
    retry?: {
        check: Check;
        if?: When;
        fail?: Effect[];
    } & ({
        at: Edge;
        hurt?: true | "advantage";
    } | {
        at?: never;
        hurt: true | "advantage";
    });
    /** Сначала урон onHit, затем последствия для задетой цели, отдельно от урона. */
    afterHit?: {
        check?: Check;
        outcome: Outcome;
    };
    /** Что делает эффект, когда случается событие: «Каратели», «Доспех Агатиса», «Адский щит». to — на ком: на другой стороне события, на носителе или на том, кто наложил. */
    reacts?: {
        at: Trigger;
        if?: When; /** От носителя до нападающего в момент удара, «Огненный щит». */
        within?: number;
        to: "other" | "bearer" | "source";
        outcome: Effect[]; /** После этого кончается. */
        once?: true;
    }[];
    /** Что носитель может делать, пока эффект держится: «Огненный клинок», «Поцелуй вампира». Сложность и бонус — от наложившего. */
    acts?: Mechanic[];
    /** Что наложивший делает с носителем, пока эффект держится: «Ведьмин снаряд», «Раскалённый металл». Цель у таких приказов одна — носитель. */
    drives?: Mechanic[];
    /** PHB RU, с. 61. На большем расстоянии от источника действие приостанавливается, срок идёт. */ within?: number;
    /** Столько приказов идут за одну цену, а в ход наложения столько же без цены: «Сотворение пламени», PHB RU, с. 280, метеоры, XGE RU, с. 154. */ again?: number;
    /** Кончается, когда наложивший потратил действие на что-то кроме приказа ему: «Ведьмин снаряд», PHB RU, с. 213. */ sole?: true;
    /** Временные хиты держатся вместе с ним: «Псевдожизнь», PHB RU, с. 269. Кончилось — пропали. */ lends?: true;
    /** Кого нельзя привести в это состояние, на того не действует: «Внушение», PHB RU, с. 215. */ needs?: Condition;
    /** С каждым долгим отдыхом его прибавки и штрафы на 1 ближе к нулю, у нуля кончается: «Оживление», PHB RU, с. 249. */ wanes?: true;
    escape?: {
        cost: Cost[];
        label?: string; /** Нет — вырывается без броска: «Преобразование камня», XGE RU, с. 161. */
        check?: Check;
    };
    /** Счётчик: «три провала — окаменел», яд на три хода. */
    count?: {
        fails?: number;
        successes?: number;
        then: Effect[];
        onSuccess?: Effect[];
    };
    /** PHB RU, с. 250. После полного срока концентрации состояние остаётся до снятия. */
    persists?: true;
    /** Базовое состояние обязательно для всех сопутствующих частей. */
    requires?: Condition;
    /** Падение отдельно от состояния. Успешный повтор не поднимает на ноги. */
    knocksDown?: true;
    onEnd?: Effect[];
    /** Что снимает досрочно: урон, встряска действием, собственная атака («Невидимость»). */
    endsOn?: ("hurt" | "shaken" | "attacks" | "casts" | /** Наложил заклинание, которое коснулось врага: «Убежище», PHB RU, с. 284. */ "harms" | "unconscious" | /** Принял «Дикий облик». */ "shaped" | /** Союзник наложившего напал на носителя или наложил на него заклинание. */ "allies" | /** Наложивший или его союзник нанёс носителю урон. */ "wronged")[];
    /** У наложившего оно одно: новое снимает прежнее с другой цели. «Проницательный бой», XGE RU, с. 51. */ single?: true;
    /** У наложившего их не больше стольких, считая по key до двоеточия: лишнее, самое старое, пропадает. «Магический мастеровой», TCE RU, с. 11. */ most?: number;
    /** После падения цели до нуля хозяин может выбрать следующую без новой ячейки. */
    transfer?: {
        cost: "bonus";
        reach: number;
    };
    /** Один свободный прыжок телепортом на столько футов в видимую клетку, прыжок снимает эффект. С rolls у apply это футы за каждую единицу кости: «Психическая телепортация», TCE RU, с. 65. */ hop?: number;
    /** Прыжок стоит столько футов своего движения: «Древесный путь», PHB RU, с. 223. */ strides?: number;
    /** Футы прыжка считают от любой цели этого действия, а не от себя: «Удар стального ветра», XGE RU, с. 168. Места целей стол пишет в chosen.beside. */ beside?: true;
    /** Эффект знают только носитель и мастер. Само состояние по-прежнему видно на фигуре. */
    personal?: true;
    /** PHB RU, с. 278. Разрешение прекратить настройку одной вещи. */ unbind?: "curse";
    hide?: "gm";
    /** Стол отмечает в wounded, что носитель ранил кого-то, кроме наложившего. */ watches?: true;
    /** От магии, хоть и не от заклинания: повторный спасбросок «Сопротивление магии» бросает с преимуществом. */ magical?: true;
}
export interface ActiveEffect extends Imposed {
    uid: string;
    on: string;
    from?: string;
    since: Stamp;
    /** Правило, которое наложило эффект: по нему действует immuneTo. */ rule?: string;
    /** Что делает, готовыми знаками: их посчитал движок. */ signs?: import("./influence.js").Sign[];
    /** Против носителя. */ foul?: true; /** Носителя сейчас нет на карте. */
    away?: true;
    /** См. watches. */ wounded?: true;
    /** Сколько провалов и успехов уже насчитано для count. */ counted?: {
        fails: number;
        successes: number;
    };
    /** Клинок наложения метнули тогда-то, и в руку он ещё не вернулся. */ tossed?: {
        round: number;
        turn: string;
    };
    /** Приказы «раз в день», которые уже отданы: «Целебное касание», TCE RU, с. 111. */ done?: string[];
    /** Сколько приказов без цены осталось в этот ход, см. again. */ owed?: {
        round: number;
        turn: string;
        n: number;
    };
    /** Круг ячейки, для умений уровень источника. Из одинаковых key действует больший, при равенстве тот, что кончится позже. */
    power: number;
    /** Ход, в который кость «раз в ход» уже брошена. */ used?: {
        round: number;
        turn: string;
    };
    chosen?: Record<string, string>;
    concentration?: string;
    zone?: string;
    /** TCE RU, с. 37. Номер заклинания, ожидающего первого броска. */ firstBond?: string;
    /** Одна прибавка на место и действие от того же наложения. PHB RU, с. 102. */
    firstDamage?: DamageBonus & {
        key: string;
    };
    /** У концентрации после падения цели. Сохраняются выбор и сила наложения, сведения о прежней цели не нужны. */
    mark?: {
        transfer: NonNullable<Imposed["transfer"]>;
        blocked?: number;
        chosen?: Record<string, string>;
        hide?: "gm";
    };
}
export interface Placed {
    /** Прежний спутник этого хозяина уступает свою клетку при смене формы. */
    changesForm?: string;
    /** TCE RU, с. 24. Взрывается в конце хода, когда появилась. */
    burst?: {
        beside: {
            reach: number;
            feet: number;
        };
        feet: number;
        hazard: Hazard;
    };
    kind: "thing" | "zone" | "wall";
    name: string;
    art: string;
    cells: {
        size: Size;
    } | {
        shape: Shape | {
            choose: string;
        };
        size: number; /** Свой размер у другой формы: кольцо «Огненной стены» 20 футов в диаметре. */
        sizes?: Partial<Record<Shape, number>>;
        variable?: true;
        min?: number; /** Внутренний куб такого размера в выбранной области. */
        inner?: number;
        width?: number;
        height?: number;
    };
    /** Место, о котором узнают, только глядя в его клетку. TCE RU, с. 37. */
    onlyVisible?: true;
    /** Предмет с известным объёмом: бестелесное существо может оказаться внутри. */
    material?: true;
    occupies: boolean;
    follows?: "source";
    move?: {
        cost: Cost[];
        feet: number; /** Только пока хозяин не дальше стольких футов от места: «Рассвет», XGE RU, с. 163. */
        within?: number;
        /** Футы считают от хозяина, а не от прежнего места: «Земляная хватка Максимилиана», XGE RU, с. 150. */ by?: "owner"; /** Столько скоростей хозяина вместо feet, считает стол: «Фальшивый двойник», PHB RU, с. 286. */
        paces?: number;
    };
    /** Что место делает по приказу хозяина. У предмета с move приказ идёт вместе с переносом, одной ценой. Без move каждый приказ сам
     *  по себе и платит своим cost; без цены — раз в свой ход: «Призыв молнии», «Сфера бури», «Гнев природы». Дистанцию меряют от места.
     *  Приказ без последствий, у которого область от себя, поворачивает само место: «Порыв ветра».
     *  Приказ, чей исход — место, превращает это место в названное, приказы остаются: «Власть над ветрами», XGE RU, с. 147.
     *  У предмета с move приказ со своей ценой отдают без переноса: «Земляная хватка Максимилиана». */ orders?: Mechanic[];
    /** Приказ, который место исполняет само в начале хода хозяина по ближайшему врагу: «Верный пёс», PHB RU, с. 213. */ hunts?: string;
    /** Свой обзор места вдобавок к обычному либо чувства хозяина перенесены сюда. PHB RU, с. 236, 286. */
    eyes?: {
        darkvision: number;
    } | {
        instead: true;
    };
    /** Тянется за хозяином, как только он дальше стольких футов: «Тензеров парящий диск», PHB RU, с. 283. */ trails?: number;
    /** Светит вокруг себя, футы от края: «Пылающий шар», PHB RU, с. 269. */ glow?: {
        bright: number;
        dim: number;
    };
    /** Кого держит, того везёт с собой. Прочие предметы при переносе и новом приказе отпускают: «Водяная сфера», XGE RU, с. 148. */ carries?: true;
    /** Висит над тем, кто наложил: стены между ним и целью не мешают, стоять под ним можно. «Призыв молнии», PHB RU, с. 265. */ above?: true;
    /** PHB RU, с. 215. Может встать на занятую клетку, исчезает вдали от хозяина, отменяется отдельным действием. */
    /** Стоит, пока на хозяине держится его же наложение с этим key: «Сумеречное святилище», «Споры». */ during?: string;
    /** Хозяину взгляд сквозь неё не закрыт: «Глаза тьмы», XGE RU, с. 58. */ clear?: "source" | /** И тем, кого место не трогает. */ "exempt";
    shares?: true; /** У области — любое число: хозяин вышел, и она кончилась. «Леомундова хижина», PHB RU, с. 235. */
    tether?: number;
    dismiss?: Cost[];
    ac?: number;
    hp?: Amount;
    budget?: number;
    passGear?: true;
    exempt?: "chosen" | /** Все, кто внутри при наложении: «Леомундова хижина», PHB RU, с. 235. */ "inside";
    /** Сколько существ помещается и какого размера: «Леомундова хижина». */ room?: {
        count: number;
        maxSize: Size;
    };
    /** Без телепортации: внутрь либо через границу в обе стороны. Со stops — только для таких. «Запрет», «Кабинет Морденкайнена», PHB RU, с. 226, 232. */ anchors?: "in" | "both";
    /** PHB RU, с. 216, 280. Прибавка к Сл замков. Иллюзия скрывает отдельную закрытую дверь. */
    lockBonus?: number;
    veilDoor?: true;
    /** Стен внутри нет: «Создание прохода», PHB RU, с. 278. */ opens?: true;
    /** Стоит вокруг существа и ходит вместе с ним: «Отилюков упругий шар», PHB RU, с. 251. */ wraps?: true;
    /** Непрозрачен край, а внутри видно: «Кабинет Морденкайнена», PHB RU, с. 232. */ veil?: true;
    /** PHB RU, с. 226, 275. Два места того же заклинания не могут пересекаться. */ separate?: true;
    /** Тех, кого не пускает stops, держит внутри, а не снаружи: «Магический круг», PHB RU, с. 236. */ keeps?: true;
    /** TCE RU, с. 73, 75. Защита предмета и отдых внутри него. */
    proof?: DamageType[];
    respite?: {
        minutes: number;
        healing: number;
    };
    /** Какой урон бьёт по предмету вдвое: «Ледяная стена», PHB RU, с. 234. */ weak?: DamageType[];
    /** Стена из отдельных кусков такого размера, хиты у каждого свои: «Ледяная стена». */ panels?: {
        count: number;
        size: number;
    };
    /** Сколько раз сработает: «Град стрел». */ charges?: number;
    /** Само отходит от хозяина или убывает в начале его хода: «Облако смерти», PHB RU, с. 244, «Цунами». */ drift?: {
        feet: number;
        shrinks?: number;
    };
    /** Кого касается. Нет — всех, кроме exempt. «Страж веры» бьёт только враждебных хозяину, «Бесследное передвижение» помогает ему и своим. "any" — и самого хозяина, хотя место ходит с ним: «Защитный ветер», XGE RU, с. 150. */ who?: "enemy" | "ally" | "any";
    /** Рассеивает чужой свет или тьму заклинаний не выше этого круга, если области пересеклись: «Дневной свет», «Тьма», PHB RU, с. 222 и 284. */ quells?: {
        light: "dark" | "lit";
        upTo: number;
    };
    /** Новое наложение того же правила тем же хозяином убирает прежнее: «Божественное оружие», PHB RU, с. 212. card — только эта карточка. */ replaces?: true | "card";
    /** Замаскирована: кто не видел наложения, о ней не знает. «Шипы», PHB RU, с. 288. */ disguised?: true;
    /** Опора и возгорание клеток. Правило 7.8, PHB RU, с. 255. */
    support?: {
        depth: number;
        fall: "turnStart";
    };
    burn?: {
        until: Until[];
        turnStart: Hazard;
    };
    /** Через сколько минут после уничтожения отдельных клеток заполнить их вновь. PHB RU, с. 280. */
    reform?: number;
    /** XGE RU, с. 147. Направление, в котором дует сильный ветер. */
    flow?: Point;
    inside?: Reach;
    near?: Reach & {
        feet: number; /** Только с одной стороны стены: к хозяину, от него, внутрь кольца, наружу. «Огненная стена», PHB RU, с. 246. */
        side?: "chosen" | "owner" | "away" | "in" | "out";
    };
    /** Рассекла место существа — вытесняет: своих к хозяину, чужих на другую сторону. PHB RU, с. 232, 234, 276. */ clears?: true;
    /** Что получает тот, до кого удар или заклинание летит сквозь место: укрытие «Стены клинков», «Водяная стена». PHB RU, с. 280, XGE RU, с. 147. */ behind?: Mod[];
    /** Стрелы и болты сквозь него не долетают: «Стена ветров», PHB RU, с. 280. */ deflects?: true;
    /** Приказ укорачивает стену на столько футов, попал он или нет. Длины не осталось — место кончается: «Стена света», XGE RU, с. 166. */ frays?: number;
    /** Что остаётся на месте сломанного куска, пока держится стена: морозный воздух «Ледяной стены», PHB RU, с. 234. */ ruins?: Placed;
    /** Второй такой же встаёт не дальше near футов от хозяина. Кто вошёл в один, выходит из другого: «Магические врата», PHB RU, с. 236. */
    gate?: {
        near: number;
    };
    /** Односторонний переход на шаге внутрь, футы. PHB RU, с. 269. */ passage?: number;
    blocks?: ("move" | "sight" | "attack" | "ethereal")[];
    until: Until[];
    /** Кому закрыт проход, когда blocks — move. Нет — всем. Кто уже внутри, выходит свободно. Наехал на такого сам хозяин — место исчезает: «Преграда жизни», PHB RU, с. 263. */ stops?: Filter;
}
/** step — за каждую пройденную клетку зоны, своим движением или чужой силой: лава, газ, ток, «Шипы».
 *  enter — первый вход за ход, когда так написано в заклинании. Вместе step и enter не ставятся.
 *  Наезд зоны на существо не считается ни шагом, ни входом, для этого appear. */
export interface Reach {
    /** PHB RU, с. 275. Свет и тьма сравниваются по кругу ячейки. */ bySlot?: true;
    /** PHB RU, с. 275. Дополнительное действие, пока не спасся и не вышел из области. */
    extra?: {
        key: string;
        mods: Mod[];
        states?: Condition[];
        energy?: "resist" | "weak";
    };
    appear?: Hazard; /** Место наехало по приказу: раз за ход. «Водяная сфера», XGE RU, с. 148. */
    swept?: Hazard;
    step?: Hazard;
    enter?: Hazard;
    turnStart?: Hazard;
    turnEnd?: Hazard;
    while?: Mod[];
    terrain?: "difficult"; /** Сколько футов стоит фут пути внутри, если дороже трудной местности: 4 — «Рост растений», PHB RU, с. 274. */
    price?: number;
    sight?: "blocked" | "dim";
    /** Свет внутри: «Дневной свет», «Тьма». */ light?: "bright" | "dim" | "dark";
    /** Состояния, пока внутри: «Защитный ветер», XGE RU, с. 150. */ states?: Condition[];
}
export interface Hazard {
    check?: Check;
    outcome: Outcome;
    /** PHB RU, с. 252. Оплачено при создании. У старого места без записи остаётся прежний исход. */
    store?: true;
    paid?: {
        act: Mechanic;
        level: number;
        dc?: number;
        chosen?: Record<string, string>;
    };
    /** Случившееся нельзя увидеть на поле. Мастер указывает, кто выполнил условие. PHB RU, с. 252. */ manual?: true;
    /** Выбор среди всех внутри, независимо от стороны постоянной ауры. XGE RU, с. 26. */
    recipients?: "inside";
    /** Только в свой ход: «входящие в неё в свой ход», «Паутина», PHB RU, с. 255. */ ownTurn?: true;
    /** Снова вошёл в том же ходу — снова проверка. На шагах внутри молчит. SRD 5.1, Grease, Web. */ everyEntry?: true;
    /** enter считает и переход внутри области, если он первый за ход: «Страж веры», PHB RU, с. 280. */ within?: true;
    /** Только таких: концентрацию проверяют у того, кто концентрируется. */ only?: Filter;
    /** Только тех, кто в области целиком: «Зловонное облако», PHB RU, с. 228. */ whole?: true;
    /** Второй бросок в тот же миг: «Метель», PHB RU, с. 238. */ also?: Hazard;
    /** Кого это место уже держит, спасброска не проходит, а получает вот что: «Эвардовы чёрные щупальца», PHB RU, с. 289. */ held?: Effect[];
}
/** Предмет, зона или стена, которые сейчас стоят на поле. */
export interface OnField {
    /** Часть большой области. У каждой части своя цель для рассеивания. PHB RU, с. 280, XGE RU, с. 163. */
    section?: {
        area: string;
        order: string;
        layer?: string;
        exclusive?: string;
        guards?: string[];
        door?: string;
    };
    uid: string;
    what: Placed;
    /** Хозяин. Нет — поставил мастер. */ from?: string;
    /** Mechanic.id. Зоны одного вида узнаются по нему, а без него по имени. */ rule?: string;
    since: Stamp;
    power: number;
    chosen?: Record<string, string>;
    concentration?: string;
    /** TCE RU, с. 37. Номер заклинания, ожидающего первого броска. */ firstBond?: string;
    /** Одна прибавка на место и действие от того же наложения. PHB RU, с. 102. */
    firstDamage?: DamageBonus & {
        key: string;
    };
    /** Сложность, если её не взять у хозяина. */ dc?: number;
    /** Левая верхняя клетка предмета, у зоны — точка, от которой она поставлена. */ at: Point;
    /** Точка выхода на этой карте. У самого входа её не видно. */ exit?: Point;
    /** Клетки зоны или стены. У ауры (follows) поля нет: их считает fieldCells от хозяина. */ cells?: Point[];
    /** Первоначальная область, до смены эффекта. Клетки в cells не меняются. */
    cube?: {
        size: number;
        angle: number;
    };
    /** Клетки near со стороны, выбранной у стены. */ side?: Point[];
    /** Опора потеряна. Когда опадёт, указано в what.support. */
    loose?: true;
    burning?: {
        at: Point;
        since: Stamp;
    }[];
    missing?: {
        at: Point;
        round: number;
    }[];
    hp?: number; /** Куски стены и хиты каждого, см. Placed.panels. */
    pieces?: {
        cells: Point[];
        hp: number;
    }[]; /** Сколько урона ещё нанесёт до исчезновения. */
    budget?: number;
    /** Вокруг кого стоит, см. Placed.wraps. */ on?: string;
    /** PHB RU, с. 235. Оружие дальнего боя, бывшее внутри при наложении. */
    shots?: Record<string, string[]>;
    /** Защищает место только от этих существ. Имена призванных хранит мастер. */ repels?: string[];
    exempt?: string[]; /** Кто знает о замаскированной зоне. */
    known?: string[];
    /** Тайный знак мастера скрыт и от героя, за которого он наложен. */ secret?: true;
    /** Приказы без цены, уже отданные в этот ход. turn — «раунд:чей ход». */ ordered?: {
        turn: string;
        acts: string[];
    };
    /** Кто уже вошёл в этот ход. turn — «раунд:чей ход». */ entered?: {
        turn: string;
        who: string[];
    };
}
export interface Creature {
    id: string;
    name: string;
    type: CreatureType;
    size: Size;
    ac: number;
    hp: {
        dice: Dice;
        own?: number;
    };
    scores: Record<Ability, number>;
    saves: Partial<Record<Ability, number>>;
    skills: Partial<Record<Skill, number>>;
    speeds: Partial<Record<"walk" | "fly" | "swim" | "climb" | "burrow", number>>;
    senses: Partial<Record<"darkvision" | "blindsight" | "truesight" | "tremorsense", number>>;
    passive: number;
    /** Готовой строкой: «Общий, Драконий». */ languages?: string;
    cr: string;
    mastery: number;
    mods: Mod[];
    acts: Mechanic[];
    /** Защиты от урона с условием. Без условия — Mod { damage, how }. Кто спрашивает, получает и те и другие: guardOf в creature.ts. */ wards?: Ward[];
    /** Особенности карточки по порядку. */ traits?: Trait[];
    /** Заклинания: характеристика и напечатанные сложность и бонус. Чего книга не называет, того здесь нет. */ magic?: {
        ability: Ability;
        dc?: number;
        attack?: number;
    };
    /** Варианты мультиатаки: у каждого список «действие × сколько раз». */
    multi?: {
        id: string;
        n: number;
    }[][];
    /** Облики перевёртыша. Числа самой записи — первого облика. Меняет облик мастер. */ forms?: Form[];
    slots?: number[];
    legendary?: number;
    legendaryResist?: number;
    lair?: Mechanic[];
    /** Сделано из неорганического: камень, металл, лёд («Дребезги», PHB RU). Не указано — неизвестно, см. inorganicOf. */ inorganic?: boolean;
    /** Истощение не берёт. Оно не Condition, а ступени, поэтому стоит отдельно от conditionImmune. */ exhaustionImmune?: true;
    onZero: "dies" | "falls" | {
        waitTurn: true;
    } | {
        form: string;
    };
    /** Слова мастеру о проваленном спасброске после попадания вместо общих. */
    hitRuling?: string;
    /** Ключ рисунка своего моба. У существ книги рисунок подбирает тот, кто показывает. */ art?: string;
    /** Прибавка к инициативе, если она не от Ловкости: initiativeOf в creature.ts. */ initiative?: number;
    /** Что мастер поставил сам, а не вывел по правилам: «hp», «mastery», «passive», «initiative», «saves.dex», «skills.stealth».
     *  У атаки и сложности отметка стоит в самом числе: Bonus.own. Игрокам не уходит. */ own?: string[];
}
/** from: от чего защищает или уязвимо. nonmagical — оружие без магии, magical — только магическое, spells — всё, что пришло с заклинанием.
 *  except — материал, который защиту пробивает. ask — условие, которого стол не видит: вместо ответа вопрос мастеру. */
export interface Ward {
    how: "resist" | "immune" | "weak";
    damage: DamageType[] | "all";
    from: "nonmagical" | "magical" | "spells";
    except?: "silver" | "adamantine";
    ask?: string;
}
/** Особенность существа. Всё, что из неё берёт стол, лежит в полях, остальное решает мастер по тексту: whole в creature.ts. */
export interface Trait {
    id: string;
    name: string;
    /** Преимущество на спасброски: от заклинаний или от любой магии. */ saves?: "spells" | "magic";
    /** Атаки оружием считаются магическими. */ weapons?: "magical";
    /** Спасбросок Ловкости за половину урона: успех — ничего, провал — половина. */ evasion?: true;
    /** Уходит из чужой досягаемости без удара вслед. */ flyby?: true;
    /** Проходит сквозь предметы и существ как через трудную местность. */ incorporeal?: true;
    /** Урон в конце хода внутри предмета. */ inObject?: {
        type: DamageType;
        amount: number;
    } | {
        type: DamageType;
        eject: {
            die: number;
            per: number;
        };
    };
    /** Наименьшая ширина щели в дюймах без протискивания. */ gapInches?: number;
    /** Замечает спрятавшегося слухом или нюхом. */ keen?: true;
    /** Реакция возвращается с началом каждого хода, а не только своего: «Быстрая реакция» марилит. */ reacts?: "everyTurn";
    /** Встаёт в чужую клетку, и к нему встают: рой. */ shares?: true;
    /** Действия этой же записи, в которых особенность и лежит: «Ловкий побег», «Регенерация». */ acts?: string[];
    /** Уже учтена в числах записи: в уроне атак, в mods, в заклинаниях. */ counted?: true;
    /** Сделана только часть: остальное за мастером. */ partly?: true;
    /** Когда стол не решает сам, а спрашивает мастера. */ asks?: Doubt[];
    /** Слова карточки. У существа книги их держит стол, у своего моба они с ним. */ text?: string;
}
/** save — перед спасброском, cast — на цель действует заклинание, damage — цель получает урон, down — урон опустил бы её до 0. */
export type Doubt = {
    text: string;
} & ({
    at: "save";
}
/** Заклинание до такого круга включительно либо такой прицел. */
 | {
    at: "cast";
    upTo?: number;
    aim?: ("line" | "ranged" | "darts")[];
} | {
    at: "damage";
    type?: DamageType;
}
/** Не спрашивать при критическом попадании и при таком уроне: «Стойкость нежити». */
 | {
    at: "down";
    unless?: {
        crit?: true;
        type?: DamageType[];
    };
});
/** Чем облик отличается от записи: только названное. acts — что в нём доступно, пусто — ничего. */
export interface Form {
    id: string;
    name: string;
    size?: Size;
    ac?: number;
    speeds?: Creature["speeds"];
    senses?: Creature["senses"];
    acts: string[];
}
/** Хиты существа и всё, что решает его судьбу на нуле. */
export interface Body {
    current: number;
    max: number;
    temp: number;
    saves?: Death;
    dead?: true;
    /** Не указано — как у героя: падает и спасается от смерти. */ onZero?: Creature["onZero"];
    /** Другой облик со своими хитами. Лишний урон уходит в свои, если overflow не запрещён. */ form?: {
        current: number;
        max: number;
        overflow?: false;
    };
    /** Каким уроном задело с начала прошлого хода существа: огонь и кислота не дают троллю восстановиться. */ took?: DamageType[];
}
/** Что попадание меняет, кроме хитов и отметок смерти: погиб, хиты другого облика, чем задело. */
export type BodyMarks = Pick<Body, "dead" | "form" | "took">;
/** Что существо сделало за свой ход. */
export interface TurnState {
    start: Point; /** Футы. */
    moved: number;
    dash?: number;
    /** Остаток мультиатаки. */ left?: {
        id: string;
        n: number;
    }[]; /** Остаток атак одного действия. */
    attacks?: number;
}
/** Всё, что правилам нужно знать о герое, мобе или призванном. */
export interface Actor extends Space {
    id: string;
    name: string;
    side: Side;
    size: Size;
    type?: CreatureType;
    cr?: string;
    level: number;
    mastery: number;
    body: Body;
    ac: number;
    metalArmor?: boolean;
    speeds: {
        walk: number;
    } & Partial<Record<"fly" | "swim" | "climb" | "burrow", number>>;
    scores: Record<Ability, number>; /** Готовые бонусы. */
    saves: Record<Ability, number>;
    skills: Partial<Record<Skill, number>>;
    /** Заклинания: сложность, бонус атаки, модификатор и сама характеристика. */ magic?: {
        dc: number;
        attack: number;
        mod: number;
        ability: Ability;
    };
    /** Бонус атаки оружием, если запись его не называет. */ attack?: number; /** Атак за действие. */
    attacks?: number;
    senses?: Senses;
    mods?: {
        mod: Mod;
        label: string;
    }[];
    acts: Mechanic[];
    multi?: {
        id: string;
        n: number;
    }[][];
    legendary?: number;
    purse: Purse;
    turn?: TurnState; /** Футы над землёй. */
    up?: number;
    /** Кто призвал. */ master?: string; /** Концентрация, на которой держится. */
    concentration?: string;
    until?: Until[];
    since?: Stamp;
    /** Прежние поля, пока существо в другом облике. */ own?: Partial<Actor>;
}
/** Призванные, которые ещё идут: «Дети ночи». */
export interface Coming {
    round: number;
    turn: string;
    creature: string;
    count: number;
    master: string;
    near: Point;
    order: "own" | "shared";
    until?: Until[];
    concentration?: string;
}
export interface Stage {
    board: Board;
    walls: Wall[];
    actors: Actor[];
    order: string[];
    turn: string;
    round: number; /** Счётчик событий, только растёт. */
    n: number;
    effects: ActiveEffect[];
    field: OnField[];
    coming?: Coming[];
    alternating?: boolean;
}
/** source — чья это кость, если не самого действия, by — номер наложения, которое её дало. При преимуществе и помехе
 *  в первой группе лежат две к20. min и reroll действуют на выпавшую грань: «Надёжный талант», «Везучий». */
export interface PlanDie {
    d: number;
    negative?: true;
    min?: number;
    reroll?: number[];
    source?: string;
    by?: string;
}
export interface RollPart {
    label: string;
    source?: string;
    value: number;
}
export interface RollPlan {
    kind: RollKind;
    label: string;
    mode: "normal" | "advantage" | "disadvantage";
    groups: PlanGroup[];
    crit?: true;
    critFrom: number;
    /** Игрок сам сменил режим броска. */ byHand?: true; /** При преимуществе меньшая к20 бросается ещё раз: «Эльфийская точность», XGE RU, с. 75. */
    thrice?: true;
}
/** parts — из чего сложилась прибавка flat. */
export interface PlanGroup {
    label: string;
    type?: DamageType;
    flat: number;
    dice: PlanDie[];
    parts?: RollPart[];
}
export type RollInput = {
    by: "table" | "hand";
    faces: number[];
} | {
    by: "hand";
    sums: number[];
}
/** natural обязателен, если к к20 добавлены другие кости: иначе 1 и 20 не узнать. 0 значит «ни то ни другое». */
 | {
    by: "self";
    totals: number[];
    natural?: number;
};
export interface RollResult {
    total: number;
    groups: number[];
    faces?: number[];
    natural?: number;
    parts: RollPart[];
    /** Какие из faces не считаются: отброшенная к20 и переброшенная грань. */ dropped?: number[];
    by: "table" | "hand" | "self";
    modeByHand?: true;
}
/** Бросок вместе с тем, кто бросал и чем кончилось. */
export interface Rolled {
    who: string;
    title: string;
    plan: RollPlan;
    result: RollResult;
    target?: string; /** КД или сложность. Игроку не уходит. */
    against?: number;
    outcome?: "hit" | "miss" | "crit" | "success" | "fail";
}
export interface Dealt {
    on: string;
    amounts: {
        type: string;
        raw: number;
        amount: number;
    }[];
    total: number;
}
export interface GameEvent {
    id: string;
    at: Stamp;
    actor?: string;
    byGm?: true;
    cause: string;
    title: string;
    rolls: Rolled[];
    dealt: Dealt[];
    notes?: string[];
    changes: Change[];
    secret?: true;
    undoes?: string;
}
/** Отметки спасбросков от смерти. stable — стабилен: счёт пуст, больше не бросает. */
export interface Death {
    ok: number;
    fail: number;
    stable?: boolean;
}
/** Хиты отменяются разницей from и to, остальное — возвратом, если это не менял кто-то позже. */
export type Change = {
    hp: string;
    from: number;
    to: number;
} | {
    temp: string;
    from: number;
    to: number;
} | {
    hpMax: string;
    from: number;
    to: number;
} | {
    effectOn: ActiveEffect;
} | {
    effectOff: ActiveEffect;
} | {
    spent: string;
    cost: Cost; /** Mechanic.id: чей счётчик, если цена его не называет: perDay и recharge. */
    rule?: string; /** Ячейка договора, а не обычная того же круга. */
    pact?: true;
    /** Наложенное заклинание: попадает в Purse.cast и уходит оттуда, когда возвращают цену. */ cast?: {
        economy: string;
        level: number;
    };
} | {
    place: string;
    was?: OnField;
    now?: OnField;
} | {
    move: string;
    from: Cell;
    to: Cell;
    feet?: number;
} | {
    death: string;
    was?: Death;
    now?: Death;
} | {
    marks: string;
    was: BodyMarks;
    now: BodyMarks;
} | {
    body: string;
    from: Cell;
} | {
    scene: "terrain" | "door" | "fog" | "cover" | "light" | "relief";
    from: unknown;
    to: unknown;
} | {
    order: string[];
    was: string[];
    round: number;
    wasRound: number;
    turn: string;
    wasTurn: string;
} | {
    given: string;
    xp?: number;
    gp?: number;
    items?: string[];
} | {
    knowledge: string;
    from: string[];
    to: string[];
} | {
    hiddenFrom: string;
    from: string[];
    to: string[];
} | {
    actor: string;
    was?: Partial<Actor>;
    now?: Partial<Actor>;
} | {
    coming: Coming[];
    was: Coming[];
};
