export interface TurnLabels {
  panel: (name: string) => string;
  openCard: string;
  economy: string;
  /** Names of the three signs when they are pressed: the sign alone does not tell what a press does. */
  spend: (name: string) => string;
  giveBack: (name: string, reaction: boolean) => string;
  move: (left: number, max: number, mode?: string) => string;
  fixMove: string;
  stand: string;
  prone: string;

  acts: string;
  basics: string;
  secret: string;
  /** Under the eye. */
  secretWord: (secret: boolean) => string;
  secretOn: string;
  secretOff: string;
  next: string;
  nextKey: string;
  again: string;

  asPlayer: string;
  giveTurnBack: string;
  remote: string;
  offline: string;
  takeOver: string;
  takeOverHint: string;
  deathSave: string;
  deathSaveHint: string;
  skip: string;
  skipWord: string;
  skipHint: string;
  stocks: string;

  legendary: string;
  legendaryOf: (name: string) => string;
  pass: string;
  passHint: string;
  onHit: string;
  /** What the table leaves to the game master, beside the hand. */
  manual: string;
  about: (name: string) => string;

  settings: (tool: string) => string;
  waves: string;
  wave: (name: string, round?: number) => string;
  callWave: string;
  waveSelf: (round: number) => string;
  round: (round: number) => string;
  rest: (count: number) => string;
  end: string;
  over: string;
  partyOver: string;
  stay: string;
}
export const turnRussian: TurnLabels = {
  panel: name => "Ход. " + name,
  openCard: "Открыть карточку",
  economy: "Запас хода",
  spend: name => name + ". Потратить",
  giveBack: (name, reaction) => name + ", " + (reaction ? "потрачена" : "потрачено") + ". Вернуть",
  move: (left, max, mode) => "Движение: " + left + " из " + max + " фт" + (mode ? ", " + mode : ""),
  fixMove: "Исправить движение",
  stand: "Встать",
  prone: "Лежит",

  acts: "Действия",
  basics: "Основные действия",
  secret: "Тайные броски",
  secretWord: secret => secret ? "Тайно" : "Открыто",
  secretOn: "Броски видите только вы",
  secretOff: "Броски видны на ТВ",
  next: "Следующий ход",
  nextKey: "Пробел",
  again: "Нажмите ещё раз",

  asPlayer: "За игрока",
  giveTurnBack: "Вернуть игроку",
  remote: "Игрок ходит с телефона",
  offline: "Нет связи",
  takeOver: "Ходить за игрока",
  takeOverHint: "Открыть действия героя до конца хода",
  deathSave: "Спасбросок от смерти",
  deathSaveHint: "Спасбросок от смерти за игрока",
  skip: "Пропустить ход за игрока",
  skipWord: "Пропустить",
  skipHint: "Пропустить ход за игрока",
  stocks: "Запасы",

  legendary: "Легендарные действия",
  legendaryOf: name => "Легендарные действия. " + name,
  pass: "Пропустить",
  passHint: "Не тратить, бой идёт дальше",
  onHit: "При попадании",
  manual: "Вручную",
  about: name => "Подробности. " + name,

  settings: tool => tool + ". Настройки",
  waves: "Подкрепления",
  wave: (name, round) => "Подкрепление. " + name + (round === undefined ? "" : ", раунд " + round),
  callWave: "Вызвать подкрепление",
  waveSelf: round => "Придёт само на раунде " + round + ". Вызвать сейчас",
  round: round => "Раунд " + round,
  rest: count => "+" + count,
  end: "Закончить бой",
  over: "Врагов не осталось",
  partyOver: "Группа повержена",
  stay: "Остаться",
};
