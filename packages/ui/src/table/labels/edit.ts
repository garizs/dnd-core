export interface EditLabels {
  quick: string;
  exact: {
    open: string; max: string; current: string; temp: string; save: string;
    clear: string; clearAsk: string;
  };
  amount: string;
  keypad: string;
  erase: string;
  damage: string;
  half: string;
  /** At zero hit points a critical hit counts as two failed death saves. */
  crit: string;
  heal: string;
  temp: string;
  /** Under the button of the temporary points. */
  tempWord: string;
  noAmount: string;
  fall(feet: number): string;
  /** Printed names of the keys, for hints. */
  keys: { damage: string; heal: string; visible: string };
  open: string;
  body: string;
  remove: string;
  removeAsk: string;
  flags: string;
  /** What the button means now: a switch between two orders is named by the one that works. */
  flag: Readonly<Record<"visible" | "health" | "reaction" | "auto" | "inspired" | "defeated", (on: boolean) => string>>;
  side: string;
  sides: Readonly<Record<"party" | "enemy" | "neutral", string>>;
  saves: string;
  save: (name: string) => string;
  askPlayer: string;

  types: string;
  noType: string;
  guards: Readonly<Record<"immune" | "resist" | "weak", string>>;

  conditions: string;
  level: (name: string, level: number) => string;
  levels: string;
  noLevel: string;
  source: string;
  term: string;
  notSet: string;

  muster: string;
  place: (name: string) => string;
  placing: (name: string) => string;
  placed: string;
  notPlaced: string;
  initiative: (total: number) => string;
  ready: string;
  roll: string;
  rollFor: (name: string) => string;
  write: string;
  writeFor: (name: string) => string;
  start: string;
  waiting: (count: number) => string;
  force: string;
  forceAsk: string;
  cancelMuster: string;
  cancelAsk: string;

  ask: string;
  askWhom: string;
  dc: string;
  noDc: string;
  secret: string;
  nobody: string;

  decisions: string;
  targets: string;
  waited: (seconds: number) => string;
  about: (title: string) => string;
  /** The face before the owner of the decision. */
  causedBy: (name: string) => string;
  manual: string;
}

export const editRussian: EditLabels = {
  quick: "Быстрые правки",
  exact: {
    open: "Вписать хиты точно", max: "Максимум", current: "Текущие", temp: "Временные", save: "Сохранить",
    clear: "Отключить учёт хитов", clearAsk: "Нажмите ещё раз: хиты сотрутся",
  },
  amount: "Число",
  keypad: "Цифры",
  erase: "Стереть цифру",
  damage: "Урон",
  half: "Половина урона",
  crit: "Крит: два провала",
  heal: "Лечение",
  temp: "Временные хиты",
  tempWord: "Врем.",
  noAmount: "Сначала число",
  fall: feet => feet ? `Упал с ${feet} фт` : "Упал с высоты",
  keys: { damage: "Enter", heal: "Shift + Enter", visible: "H" },
  open: "Карточка",
  body: "Убрать тело",
  remove: "Снять с карты",
  removeAsk: "Нажмите ещё раз, чтобы снять с карты",
  flags: "Отметки",
  flag: {
    visible: () => "Видна игрокам", health: () => "Хиты видны игрокам", reaction: () => "Реакция",
    auto: on => on ? "Вслед: бьёт сам" : "Вслед: спросить игрока", inspired: () => "Вдохновение", defeated: () => "Повержен",
  },
  side: "Сторона",
  sides: { party: "Свои", enemy: "Враги", neutral: "Нейтральные" },
  saves: "Спасброски",
  save: name => "Спасбросок " + name,
  askPlayer: "Попросить у игрока",

  types: "Тип урона",
  noType: "без типа",
  guards: { immune: "иммунитет", resist: "сопротивление", weak: "уязвимость" },

  conditions: "Состояния",
  level: (name, level) => name + ", ступень " + level,
  levels: "Ступень",
  noLevel: "Нет",
  source: "Источник",
  term: "Срок",
  notSet: "Не указан",

  muster: "Расстановка",
  place: name => "Поставить за игрока. " + name,
  placing: name => name + " выбирает место. Нажмите, чтобы поставить самому",
  placed: "Место выбрано",
  notPlaced: "Выбирает место",
  initiative: total => "Инициатива " + total,
  ready: "Готов",
  roll: "Бросить за игрока",
  rollFor: name => "Бросить инициативу за игрока. " + name,
  write: "Вписать число",
  writeFor: name => "Вписать инициативу. " + name,
  start: "Начать бой",
  waiting: count => "Ждём: " + count,
  force: "Начать без ожидания",
  forceAsk: "Нажмите ещё раз, чтобы не ждать остальных",
  cancelMuster: "Отменить сбор",
  cancelAsk: "Нажмите ещё раз, чтобы отменить сбор",

  ask: "Попросить проверку",
  askWhom: "Кого просим",
  dc: "Сложность",
  noDc: "Без Сл",
  secret: "Тайно",
  nobody: "Никто не выбран",

  decisions: "Ждут решения",
  targets: "Цели",
  waited: seconds => seconds < 60 ? seconds + " с" : seconds < 3600 ? Math.floor(seconds / 60) + " мин" : Math.floor(seconds / 3600) + " ч",
  about: title => "Подробности. " + title,
  causedBy: name => "От кого: " + name,
  manual: "Вручную",
};
