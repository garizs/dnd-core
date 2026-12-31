// Every word the components say on their own. This is the only file of the package with
// Russian text: names of dice, damage types, slots and economy come from Core.
// A host with another language or its own wording passes a complete set to UiRoot.
import { createContext, useContext } from "react";
import { damageName } from "@garizs/dnd-core/damageTypes";
import { ECONOMY_RU, type Economy } from "@garizs/dnd-core/notation";
import { slotName, type SlotRef } from "@garizs/dnd-core/slots";
import type { RollMode } from "./model.js";
import type { DiceMode, Side } from "./play.js";

export interface UiLabels {
  // Common
  cancel: string;
  close: string;
  hide: string;
  choose: string;
  chosen: string;
  understood: string;
  details: string;
  less: string;
  more: string;
  free: string;
  unlimited: string;
  active: string;
  descriptionOf: (title: string) => string;
  openDescription: string;
  rollDescription: string;
  breakdownOf: (title: string) => string;
  chooseMore: (count: number) => string;

  // Dice and checks
  die: (sides: number) => string;
  dice: (count: number, sides: number) => string;
  rolling: (sides: number) => string;
  face: (sides: number, value: string) => string;
  dropped: string;
  criticalHit: string;
  miss: string;
  naturalOne: string;
  total: string;
  save: string;
  difficulty: string;
  difficultyShort: string;
  nextD20: string;
  mode: { normal: string; advantage: string; disadvantage: string };
  modeShort: { normal: string; advantage: string; disadvantage: string };
  inspired: string;
  foretold: (face: number) => string;
  byHand: string;
  quickRoll: string;
  formula: string;
  formulaExample: string;
  roll: string;
  spentMark: string;
  chosenMark: string;
  dieAt: (position: number, sides: number, value: number) => string;
  rerollDice: string;
  rollParts: string;
  resultIs: (total: number, effect?: string) => string;
  pairRolled: (first: number, second: number, dropped: number) => string;
  hitBy: (reason: string) => string;

  // Damage and effects
  damage: (type: string) => string;
  /** Short names for a narrow row. A missing one is shown in full. */
  damageShort: Readonly<Record<string, string>>;
  healing: string;
  temporary: string;
  heroDamage: string;
  damageOf: (name: string) => string;
  ordinaryHit: string;
  /** Printed range of a touch spell: the row shows a hand instead of an arrow. */
  touch: string;

  // Payment
  economy: Readonly<Record<Economy, string>>;
  bonusAction: string;
  spentAction: string;
  spentReaction: string;
  slot: (slot: SlotRef, compact?: boolean) => string;
  slotBank: (name: string, ordinary: boolean, left: number, max: number) => string;
  slotCell: (name: string, position: number) => string;
  slotFull: string;
  slots: string;
  notCreated: string;
  noSlots: string;
  slotChanged: string;
  chooseSlot: string;

  // Combat
  hitsOf: (current: number, max: number, temp: number) => string;
  hitsAbout: (percent: number) => string;
  armorClass: string;
  unknown: string;
  armorUnknown: string;
  hitsUnknown: string;
  feetLeft: (feet: number) => string;
  usesLeft: (left: number, max: number) => string;
  blockedBy: (name: string, reason: string) => string;
  applyNamed: (name: string) => string;
  moreActions: string;
  actionPages: string;
  endTurn: string;
  upcast: string;
  rollModeNext: string;
  secretRoll: string;
  /** One word under a die of the choice. */
  rollWord: Readonly<Record<RollMode | "secret", string>>;
  chosenOf: (n: number, of?: number) => string;
  byPlayer: string;
  breaksConcentration: (name: string) => string;
  side: Readonly<Record<Side, string>>;
  figure: Readonly<Record<"down" | "stable" | "dead" | "prone" | "hidden" | "active" | "target" | "far" | "spared" | "harmed" | "chaser", string>>;
  outcome: Readonly<Record<"hit" | "crit" | "miss" | "ok" | "fail", string>>;
  enemyRoll: string;
  coverIs: (bonus: number) => string;
  cellsOf: (name: string, count: number) => string;
  waitOthers: string;
  ownDice: (label: string) => string;
  justNow: string;
  pairBest: string;
  pairWorst: string;
  critDice: string;
  byTable: string;
  enterSum: string;
  enterFaces: string;
  sumOfDice: string;
  ownTotal: string;
  erase: string;
  faceOn: (sides: number) => string;
  dieEmpty: (sides: number) => string;
  rerollDie: (sides: number) => string;
  naturalWas: (face: number) => string;
  naturalOther: string;
  rangeOnDice: (dice: string, from: number, to: number) => string;
  rangeOwn: (from: number, to: number) => string;
  done: string;
  doneWith: (total: number) => string;
  enterAll: string;
  diceModes: string;
  diceMode: Readonly<Record<DiceMode, string>>;
  diceModeAbout: Readonly<Record<DiceMode, string>>;
  studyOf: (name: string) => string;
  learnBy: string;
  studyPart: Readonly<Record<"conditions" | "defence" | "stats" | "acts" | "traits", string>>;
  defenceHow: Readonly<Record<"immune" | "resist" | "weak", string>>;
  noDefence: string;
  noActs: string;
  noTraits: string;
  speed: string;
  deathCount: (ok: number, fail: number) => string;
  awaitsTurn: string;
  stableOut: string;
  effectsOnMe: string;
  effectsNamed: (names: string) => string;
  noEffects: string;
  fromWhom: (name: string) => string;
  endConcentration: string;
  pickSkill: string;
  hitPoints: string;
  danger: string;
  turnPrice: string;
  recentForms: string;
  otherForms: string;
  formMoves: Readonly<Record<"fly" | "swim" | "climb", string>>;
  heroSheet: string;
  /** The same button for whoever hears it: beside a map «Лист» alone does not say what it does. */
  openHeroSheet: string;
  things: string;
  check: string;
  gmAsks: string;
  later: string;
  sneak: string;
  pickPlace: string;
  afterHit: string;
  /** The answer is of no use against this very blow. */
  hitsAnyway: string;
  prepareSet: (name: string) => string;
  openSet: (name: string) => string;
  editSet: (name: string) => string;
  overLimit: (count: number) => string;
  lostSpells: (count: number) => string;

  // Equipment
  inBackpack: string;
  inHand: string;
  inBothHands: string;
  inOffHand: string;
  offHandNow: string;
  proficient: string;
  notProficient: string;
  keepInOffHand: string;
  afterFirstWeapon: string;
  offHandAttack: string;
  holdInBothHands: string;
  ammunition: string;
  refillAmmunition: string;
  manualAction: string;
  attuned: string;
  attune: string;

  // Lists and pages
  prepared: (title: string) => string;
  pick: (title: string) => string;
  unpick: (title: string) => string;
  alreadyPaid: (title: string) => string;
  magicOf: (source: string) => string;
  proficiency: Readonly<Record<"none" | "half" | "prof" | "expert", string>>;
  tabs: string;
}

export const russian: UiLabels = {
  cancel: "Отмена",
  close: "Закрыть",
  hide: "Скрыть",
  choose: "Выбрать",
  chosen: "Выбрано",
  understood: "Понятно",
  details: "Подробности",
  less: "Меньше",
  more: "Больше",
  free: "Без затрат",
  unlimited: "Без ограничений",
  active: "действует",
  descriptionOf: title => "Описание. " + title,
  openDescription: "Открыть описание",
  rollDescription: "Описание броска",
  breakdownOf: title => "Разбор · " + title,
  chooseMore: count => "Выбрать ещё " + count,

  die: sides => "к" + sides,
  dice: (count, sides) => (count === 1 ? "" : count) + "к" + sides,
  rolling: sides => "Бросок к" + sides,
  face: (sides, value) => "к" + sides + ": " + value,
  dropped: "Не учитывается",
  criticalHit: "Критическое попадание",
  miss: "Промах",
  naturalOne: "Промах",
  total: "Итого",
  save: "Спасбросок",
  difficulty: "Сложность",
  difficultyShort: "Сл",
  nextD20: "Следующий к20",
  mode: { normal: "Обычно", advantage: "С преимуществом", disadvantage: "С помехой" },
  modeShort: { normal: "к20 обычно", advantage: "Преимущество", disadvantage: "Помеха" },
  inspired: "к20 · От мастера",
  foretold: face => "Знамение · " + face,
  byHand: "к20 вручную",
  quickRoll: "Быстрый бросок",
  formula: "Формула броска",
  formulaExample: "2к6 + 3",
  roll: "Бросить",
  spentMark: "потрачено",
  chosenMark: "выбрано",
  dieAt: (position, sides, value) => "Кость " + position + " · к" + sides + " · грань " + value,
  rerollDice: "Кости для переброса",
  rollParts: "Разбор броска",
  resultIs: (total, effect) => "Итог " + total + (effect ? " · " + effect : ""),
  pairRolled: (first, second, dropped) => "Выпало " + first + " и " + second + ", отброшено " + dropped,
  hitBy: reason => reason + " · попадание",

  damage: damageName,
  damageShort: {
    piercing: "кол.", bludgeoning: "дроб.", slashing: "руб.", psychic: "псих.",
    necrotic: "некрот.", radiant: "излуч.", lightning: "электр.", force: "сил.",
  },
  healing: "Лечение",
  temporary: "Временные хиты",
  heroDamage: "Урон героя",
  damageOf: name => "Урон · " + name,
  ordinaryHit: "Обычное попадание",
  touch: "Касание",

  economy: ECONOMY_RU,
  bonusAction: "Бонусное действие",
  spentAction: "потрачено",
  spentReaction: "потрачена",
  slot: slotName,
  slotBank: (name, ordinary, left, max) => (ordinary ? "Ячейки " : "") + name + " " + left + "/" + max,
  slotCell: (name, position) => name + " · ячейка " + position,
  slotFull: "Эта ячейка полна",
  slots: "Ячейка",
  notCreated: "Не создана",
  noSlots: "Свободных ячеек нет.",
  slotChanged: "Остаток изменился. Выберите ячейку снова.",
  chooseSlot: "Выберите источник ячейки.",

  hitsOf: (current, max, temp) => current + " из " + max + " хитов" + (temp > 0 ? ", временных " + temp : ""),
  hitsAbout: percent => "Хиты: около " + percent + "%",
  armorClass: "КД",
  unknown: "Неизвестно",
  armorUnknown: "КД неизвестен",
  hitsUnknown: "Хиты неизвестны",
  feetLeft: feet => "Осталось " + feet + " футов движения",
  usesLeft: (left, max) => "осталось " + left + " из " + max,
  blockedBy: (name, reason) => name + ", " + reason,
  applyNamed: name => "Применить. " + name,
  moreActions: "Другие действия страницы",
  actionPages: "Страницы действий",
  endTurn: "Конец хода",
  upcast: "Ячейка выше",
  rollModeNext: "Режим броска",
  secretRoll: "Видит только ГМ",
  rollWord: { normal: "обычный", advantage: "преимущество", disadvantage: "помеха", secret: "тайный" },
  chosenOf: (n, of) => of === undefined ? String(n) : n + " из " + of,
  byPlayer: "вручную",
  breaksConcentration: name => "Прервёт: " + name,
  side: { party: "Свои", enemy: "Враг", neutral: "Нейтральный" },
  figure: {
    down: "Без сознания", stable: "Стабилен", dead: "Погиб", prone: "Лежит", hidden: "Скрыт", active: "Сейчас ходит",
    target: "Цель", far: "Далеко", spared: "Не пострадает", harmed: "Заденет своего", chaser: "Ударит вслед",
  },
  outcome: { hit: "Попал", crit: "Крит", miss: "Мимо", ok: "Устоял", fail: "Не устоял" },
  enemyRoll: "Бросок врага",
  coverIs: bonus => "Укрытие +" + bonus,
  cellsOf: (name, count) => name + " × " + count,
  waitOthers: "Ждём остальных",
  ownDice: label => "Свои кубики. " + label,
  justNow: "Только что",
  pairBest: "Преимущество",
  pairWorst: "Помеха",
  critDice: "Крит",
  byTable: "Кинет стол",
  enterSum: "Ввести сумму костей",
  enterFaces: "Вводить каждую кость",
  sumOfDice: "Сумма костей",
  ownTotal: "Итог",
  erase: "Стереть",
  faceOn: sides => "Что выпало на к" + sides,
  dieEmpty: sides => "к" + sides + ", не введено",
  rerollDie: sides => "Ещё раз к" + sides,
  naturalWas: face => "к20: " + face,
  naturalOther: "Другое",
  rangeOnDice: (_dice, from, to) => "От " + from + " до " + to,
  rangeOwn: (from, to) => "От " + from + " до " + to,
  done: "Готово",
  doneWith: total => "Готово, " + total,
  enterAll: "Введи все кости",
  diceModes: "Кубики",
  diceMode: { table: "Кидает стол", hand: "Кидаю сам", self: "Считаю сам" },
  diceModeAbout: {
    table: "Бросает и считает", hand: "Кости мои, счёт стола",
    self: "Стол сравнит и применит",
  },
  studyOf: name => "Осмотр. " + name,
  learnBy: "Узнать броском",
  studyPart: { conditions: "Состояния", defence: "Защита", stats: "Характеристики", acts: "Действия", traits: "Особенности" },
  defenceHow: { immune: "иммунитет", resist: "сопротивление", weak: "уязвимость" },
  noDefence: "Обычная",
  noActs: "Действий нет",
  noTraits: "Ничего особенного",
  speed: "Скорость",
  deathCount: (ok, fail) => "Успехи " + ok + ", провалы " + fail,
  awaitsTurn: "Ждёшь своего хода",
  stableOut: "Стабилен",
  effectsOnMe: "Что на мне",
  effectsNamed: names => "Эффекты на мне: " + names,
  noEffects: "Ничего не действует",
  fromWhom: name => name,
  endConcentration: "Прервать",
  pickSkill: "Что проверяем?",
  hitPoints: "Хиты",
  danger: "ПО",
  turnPrice: "Чем платить",
  recentForms: "Недавние",
  otherForms: "Остальные",
  formMoves: { fly: "Полёт", swim: "Плавание", climb: "Лазание" },
  heroSheet: "Лист",
  openHeroSheet: "Открыть лист",
  things: "Вещи",
  check: "Проверка",
  gmAsks: "ГМ просит проверку",
  later: "Позже",
  sneak: "Спрятаться",
  pickPlace: "Где встанешь?",
  afterHit: "Попал",
  hitsAnyway: "Всё равно попадёт",
  prepareSet: name => "Подготовить набор. " + name,
  openSet: name => "Открыть набор. " + name,
  editSet: name => "Изменить набор. " + name,
  overLimit: count => "Лишних: " + count,
  lostSpells: count => "Недоступно: " + count,

  inBackpack: "В рюкзаке",
  inHand: "В руке",
  inBothHands: "В двух руках",
  inOffHand: "Во второй руке",
  offHandNow: "Вторая рука в этой атаке",
  proficient: "Есть владение",
  notProficient: "Нет владения",
  keepInOffHand: "Закрепить во второй руке",
  afterFirstWeapon: "После первой",
  offHandAttack: "Вторая рука",
  holdInBothHands: "Держать двумя руками",
  ammunition: "Боеприпас",
  refillAmmunition: "Пополните запас для выстрела",
  manualAction: "Действие · Вручную",
  attuned: "Настроен",
  attune: "Настроить",

  prepared: title => "Подготовка · " + title,
  pick: title => "Выбрать: " + title,
  unpick: title => "Убрать: " + title,
  alreadyPaid: title => title + " · уже оплачено",
  magicOf: source => "Магия · " + source,
  proficiency: { none: "Без владения", half: "Половина", prof: "Владение", expert: "Компетентность" },
  tabs: "Вкладки персонажа",
};

export const LabelsContext = createContext<UiLabels>(russian);
export const useLabels = () => useContext(LabelsContext);
