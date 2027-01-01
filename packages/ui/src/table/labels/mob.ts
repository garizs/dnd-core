import type { RevealPart } from "../StatBlock.js";

export interface MobLabels {
  // Library
  tile: (name: string, cr: string, ac: number, hp: number) => string;
  ac: string;
  hits: string;
  challenge: string;
  own: string;
  /** Whom the creature was made from. */
  from: (name: string) => string;
  live: string;
  nowhere: string;
  duplicate: string;
  derive: string;
  /** Name of a button that acts on one named thing. */
  about: (what: string, name: string) => string;
  type: string;
  anyType: string;
  upTo: string;
  notAbove: (cr: string) => string;
  places: string;
  openPlace: (name: string) => string;
  stalePlace: string;

  // Card
  part: Readonly<Record<RevealPart, string>>;
  reveal: (part: string, on: boolean) => string;
  /** The usual states are seen by everybody, so this eye has to say what it opens. */
  revealConditions: (on: boolean) => string;
  words: string;
  /** What is written is repeated whole, a narrow field cuts it. */
  wordsHint: (value: string) => string;
  /** The words have been left in the field, and the table has not taken them yet. */
  wordsKept: string;
  card: (name: string) => string;
  speed: string;
  feet: (feet: number) => string;
  score: (name: string, score: string | undefined, save: string) => string;
  details: string;
  senses: string;
  skills: string;
  languages: string;
  how: Readonly<Record<"immune" | "resist" | "weak", string>>;
  groups: Readonly<Record<"reaction" | "legendary" | "lair", string>>;
  byBook: (count: number) => string;
  note: string;
  editMob: string;
  size: string;

  // Body
  body: string;
  name: string;
  portrait: string;
  drawing: string;
  picture: string;
  dropPicture: string;
  color: string;
  dice: string;
  kind: string;
  saves: (ability: string, trained: boolean) => string;
  addSpeed: string;
  addSense: string;
  addSkill: string;
  /** The doubled mastery of a skill. */
  twice: string;
  /** Numbers that follow from the rules and may be replaced. */
  numbers: string;
  addNumber: string;
  /** Pictures the game master has put aside before. */
  photos: string;
  remove: (name: string) => string;
  guards: string;
  sturdy: string;
  traits: string;
  /** Next to a number entered by the game master: what the rules say and the way back. */
  byRule: (value: string) => string;

  // Actions
  acts: string;
  addAct: string;
  fullTray: (max: number) => string;
  strikes: (act: string, count: number) => string;
  multiattack: string;
  act: (name: string) => string;
  actName: string;
  noAct: string;
  copyAct: string;
  removeAct: string;
  lastAct: string;
  price: string;
  limit: Readonly<Record<"none" | "recharge" | "day" | "slot", string>>;
  /** Of a spell: which slots it takes. */
  slot: string;
  circle: (circle: number) => string;
  legendary: string;
  legendaryPrice: string;
  rechargeFrom: string;
  perDay: string;
  aim: string;
  shape: Readonly<Record<"one" | "self" | "cone" | "line" | "sphere" | "cube" | "cylinder", string>>;
  reach: string;
  /** The second distance of a shot. */
  long: string;
  width: string;
  targets: string;
  area: string;
  check: string;
  checks: Readonly<Record<"attack" | "save" | "auto", string>>;
  attackMode: string;
  modes: Readonly<Record<"melee" | "ranged", string>>;
  attackBonus: string;
  difficulty: string;
  versus: string;
  ownAbility: string;
  half: string;
  damage: string;
  /** Position of a part of the damage, from one. */
  damagePart: (position: number) => string;
  diceCount: string;
  die: (name: string) => string;
  plus: string;
  addAbility: string;
  damageType: string;
  /** The type is asked when it is thrown. */
  anyDamage: string;
  removeDamage: string;
  addDamage: string;
  fullDamage: (most: number) => string;
  mean: string;
  status: string;
  resist: string;
  noResist: string;
  term: string;
  manual: string;
  /** What the act has besides the parts one can change here. */
  rest: string;
  byHand: string;

  // Trial and danger
  trial: string;
  sum: (amount: number, type?: string) => string;
  challengeOf: (cr: string, defence: string, offence: string) => string;
  why: string;
}

export const mobRussian: MobLabels = {
  tile: (name, cr, ac, hp) => name + ". Опасность " + cr + ", КД " + ac + ", хиты " + hp,
  ac: "КД",
  hits: "Хиты",
  challenge: "Опасность",
  own: "Свой моб",
  from: name => "На основе: " + name,
  live: "идёт бой",
  nowhere: "Ещё не расставлен",
  duplicate: "Дублировать",
  derive: "Создать на основе",
  about: (what, name) => what + ". " + name,
  type: "Тип существа",
  anyType: "Любой тип",
  upTo: "Опасность",
  notAbove: cr => "не выше " + cr,
  places: "В каких сценах",
  openPlace: name => "Открыть сцену " + name,
  stalePlace: "Там прежняя версия. Обновить",

  part: {
    name: "Имя", portrait: "Портрет", ac: "КД", hp: "Хиты числом", wound: "Насколько ранен",
    defence: "Защита", stats: "Характеристики", acts: "Действия", traits: "Особенности", conditions: "Состояния",
  },
  reveal: (part, on) => part + (on ? ". Игроки видят" : ". Скрыто от игроков"),
  revealConditions: on => "Истощение, груз и ваши слова, только у этой фигуры. " + (on ? "Игроки видят" : "Скрыто от игроков") + ". Обычные состояния, например «Отравлен», игроки видят всегда",
  words: "Ваши слова о состоянии",
  wordsHint: value => (value ? "«" + value + "». " : "") + "Удары и заклинания вручную",
  wordsKept: "Ещё не записано",
  card: name => "Карточка. " + name,
  speed: "Скорость",
  feet: feet => feet + " фт",
  score: (name, score, save) => name + (score ? " " + score : "") + ", спасбросок " + save,
  details: "Чувства и навыки",
  senses: "Чувства",
  skills: "Навыки",
  languages: "Языки",
  how: { immune: "иммунитет", resist: "сопротивление", weak: "уязвимость" },
  groups: { reaction: "Реакции", legendary: "Легендарные действия", lair: "Логово" },
  byBook: count => "По тексту книги решает ГМ: " + count,
  note: "Заметка",
  editMob: "Изменить моба",
  size: "Размер",

  body: "Тело",
  name: "Имя",
  portrait: "Портрет",
  drawing: "Рисунок",
  picture: "Своя картинка",
  dropPicture: "Убрать картинку",
  color: "Цвет",
  dice: "Кости хитов",
  kind: "Тип",
  saves: (ability, trained) => "Спасбросок " + ability + (trained ? ", с мастерством" : ", без мастерства"),
  addSpeed: "Другая скорость",
  addSense: "Добавить чувство",
  addSkill: "Добавить навык",
  twice: "Удвоенное мастерство",
  numbers: "Другие числа",
  addNumber: "Поставить своё число",
  photos: "Мои портреты",
  remove: name => "Убрать: " + name,
  guards: "Защита от урона",
  sturdy: "Иммунитет к состояниям",
  traits: "Особенности",
  byRule: value => "По правилам " + value + ". Вернуть",

  acts: "Панель действий",
  addAct: "Добавить действие",
  fullTray: max => "Больше " + max + " действий не помещается",
  strikes: (act, count) => act + ", ударов в мультиатаке: " + count,
  multiattack: "Мультиатака",
  act: name => "Действие " + name,
  actName: "Название действия",
  noAct: "Добавьте действие",
  copyAct: "Дублировать действие",
  removeAct: "Удалить действие",
  lastAct: "Это последнее действие",
  price: "Цена и запас",
  limit: { none: "Сколько угодно", recharge: "Перезарядка на к6", day: "Несколько раз в день", slot: "За ячейку" },
  slot: "Круг ячейки",
  circle: circle => circle + " круг",
  legendary: "Легендарное действие",
  legendaryPrice: "Сколько легендарных действий стоит",
  rechargeFrom: "Перезарядка от",
  perDay: "Раз в день",
  aim: "Куда",
  shape: { one: "Одна цель", self: "На себя", cone: "Конус", line: "Линия", sphere: "Сфера", cube: "Куб", cylinder: "Цилиндр" },
  reach: "Дальность",
  long: "Дальняя, с помехой",
  width: "Ширина",
  targets: "Целей",
  area: "Размер области",
  check: "Проверка",
  checks: { attack: "Бросок атаки", save: "Спасбросок цели", auto: "Без проверки" },
  attackMode: "Вид атаки",
  modes: { melee: "Рукопашная", ranged: "Дальнобойная" },
  attackBonus: "Бонус атаки",
  difficulty: "Сложность",
  versus: "Характеристика спасброска цели",
  ownAbility: "Своя характеристика",
  half: "Половина при успехе",
  damage: "Урон",
  damagePart: position => "Урон, часть " + position,
  diceCount: "Число костей",
  die: name => "Кость " + name + ". Сменить",
  plus: "Прибавка",
  addAbility: "Прибавить характеристику",
  damageType: "Тип урона",
  anyDamage: "Тип спросят при броске",
  removeDamage: "Убрать часть урона",
  addDamage: "Добавить урон",
  fullDamage: most => "Больше " + most + " частей не помещается",
  mean: "В среднем",
  status: "Последствие",
  resist: "Спасбросок от последствия",
  noResist: "Без спасброска",
  term: "Срок",
  manual: "Вручную",
  rest: "Ещё в этом действии",
  byHand: "Это решает ГМ",

  trial: "Бросить для пробы",
  sum: (amount, type) => (type ? type.slice(0, 1).toUpperCase() + type.slice(1) + ": " : "") + amount,
  challengeOf: (cr, defence, offence) => "Опасность " + cr + ". Защита " + defence + ", атака " + offence,
  why: "Откуда такая опасность",
};
