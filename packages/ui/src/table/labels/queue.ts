export interface QueueLabels {
  /** The queue of turns. */
  queue: string;
  empty: string;
  /** The same row between the fights, and nobody is on the map. */
  nobody: string;
  round: (round: number) => string;
  hits: (current: number, max: number, temp: number) => string;
  armor: (value: number) => string;
  now: string;
  spent: string;
  hidden: string;
  surprised: string;
  concentration: (name: string) => string;
  /** null: nobody has rolled yet. */
  initiative: (value: number | null) => string;
  enter: (name: string, value: number | null) => string;
  whole: string;
  lairCount: string;
  master: string;
  place: (name: string, place: number, of: number) => string;
  more: (count: number) => string;

  journal: string;
  unfold: string;
  fold: string;
  filter: string;
  all: string;
  fight: string;
  older: string;
  loading: string;
  nothing: string;
  fresh: (count: number) => string;
  undo: string;
  undoOf: (title: string) => string;
  undone: string;
  kept: (what: string) => string;
  chase: string;
  secret: string;
  dice: string;
  waiting: string;
  pending: (what: string) => string;
  /** null: the threshold did not come. */
  total: (total: number, need: number | null) => string;
  need: (need: number) => string;
  mark: Readonly<Record<"hit" | "crit" | "miss" | "ok" | "fail", string>>;
  blocked: (name: string) => string;
  damage: (amount: number, type: string) => string;
  heal: (amount: number) => string;
  temp: (amount: number) => string;
  absorbed: (amount: number) => string;
  fix: (target: string) => string;
}

export const queueRussian: QueueLabels = {
  queue: "Очередь хода",
  empty: "В очереди никого",
  nobody: "На сцене пока никого",
  round: round => "Раунд " + round,
  hits: (current, max, temp) => current + " из " + max + (temp ? ", временные " + temp : ""),
  armor: value => "КД " + value,
  now: "ходит",
  spent: "реакция потрачена",
  hidden: "скрыта",
  surprised: "застигнута врасплох",
  concentration: name => "концентрация: " + name,
  initiative: value => value === null ? "инициативы нет" : "инициатива " + value,
  enter: (name, value) => name + ": " + (value === null ? "инициативы нет" : "инициатива " + value) + ". Вписать число",
  whole: "Нужно целое число",
  lairCount: "на счёте 20",
  master: "Ход мастера",
  place: (name, place, of) => name + ": место " + place + " из " + of,
  more: count => "Ещё в очереди: " + count,

  journal: "Журнал",
  unfold: "Раскрыть журнал",
  fold: "Свернуть журнал",
  filter: "Что показать",
  all: "Всё",
  fight: "Только бой",
  older: "Показать раньше",
  loading: "Загружаем",
  nothing: "Пока ничего",
  fresh: count => "Новое: " + count,
  undo: "Отменить",
  undoOf: title => "Отменить. " + title,
  undone: "отменено",
  kept: what => "Не вернулось: " + what,
  chase: "Удар вслед",
  secret: "Тайно, видите только вы",
  dice: "Кости урона",
  waiting: "Ждём ответа",
  pending: what => "Вручную: " + what,
  total: (total, need) => "итог " + total + (need === null ? "" : " против " + need),
  need: need => "порог " + need,
  mark: { hit: "Попал", crit: "Крит", miss: "Мимо", ok: "Устоял", fail: "Не устоял" },
  blocked: name => "отбито: " + name,
  damage: (amount, type) => "урон " + amount + (type && ", " + type),
  heal: amount => "лечение " + amount,
  temp: amount => "временные хиты " + amount,
  absorbed: amount => "поглощено временными хитами " + amount,
  fix: target => target + ". Поправить хиты",
};