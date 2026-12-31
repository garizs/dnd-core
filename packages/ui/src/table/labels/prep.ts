export interface PrepLabels {
  // Scenes
  difficulty: (name: string, about: string) => string;
  noFoes: string;
  foes: string;
  foesMore: (count: number) => string;
  draft: string;
  live: string;
  done: string;
  shown: string;
  start: Readonly<Record<"draft" | "live" | "done", string>>;
  show: string;
  showParty: string;
  open: (name: string, state: string) => string;
  copy: string;
  remove: string;
  removeSure: string;
  earlier: string;
  later: string;
  first: string;
  last: string;
  rename: string;
  waveCount: (count: number) => string;

  // Header of the editor
  back: string;
  backHint: string;
  sceneName: string;
  /** Where the players will read it. */
  nameNote: string;
  undo: (name?: string) => string;
  nothingToUndo: string;
  redo: string;
  nothingToRedo: string;
  eyes: string;
  eyesHint: string;
  startHint: string;

  // Brush, walls, height
  mode: string;
  shape: string;
  shapes: Readonly<Record<"brush" | "rect" | "polygon", string>>;
  width: string;
  widthOf: (cells: number) => string;
  opened: string;
  instant: string;
  apply: string;
  applyHint: string;
  noChanges: string;
  dropChanges: string;
  eraser: string;
  walls: string;
  wallCount: (count: number) => string;
  tool: string;
  wallTools: Readonly<Record<"select" | "wall" | "polyline" | "door" | "window", string>>;
  wallHints: Readonly<Record<"select" | "wall" | "polyline" | "door" | "window", string>>;
  snap: string;
  segment: (name: string, place: string, closed?: boolean) => string;
  segmentKind: string;
  previous: string;
  following: string;
  noWalls: string;
  openDoor: string;
  closeDoor: string;
  secretDoor: string;
  secretHint: string;
  removeWall: string;
  finish: (points: number) => string;
  finishNeeds: (points: number) => string;
  height: string;
  heightTools: Readonly<Record<"brush" | "polygon" | "rect" | "fill" | "erase" | "sample" | "edge", string>>;
  heightHints: Readonly<Record<"brush" | "polygon" | "rect" | "fill" | "erase" | "sample" | "edge", string>>;
  feet: (feet: number) => string;
  drawnLevels: string;
  edge: string;
  edgeHint: string;
  perimeter: string;
  ways: string;
  allEdges: string;
  onTv: string;

  // Map and grid
  map: string;
  maps: string;
  ownMap: string;
  dropMap: string;
  stopLoading: string;
  grid: string;
  fit: string;
  fitDone: string;
  fitHint: string;
  auto: string;
  cell: string;
  shiftX: string;
  shiftY: string;
  feetPerCell: string;
  lines: string;
  showLines: string;
  opacity: string;
  thickness: string;
  lineColor: string;
  gridApply: string;
  gridBack: string;
  decimal: (value: number) => string;
  percent: (value: number) => string;
  frame: string;
  frameHint: string;

  // Creatures
  when: string;
  now: string;
  wave: (index: number) => string;
  waveTab: (name: string, count: number) => string;
  addWave: string;
  byButton: string;
  onRound: string;
  round: string;
  removeWave: string;
  removeWaveSure: string;
  find: string;
  findHint: string;
  nobody: string;
  moreMobs: (count: number) => string;
  place: (name: string, cr: string, own: boolean) => string;
  own: string;
  look: string;
  lookAt: (name: string) => string;
  placed: string;
  placedOf: (name: string, count: number) => string;
  hideFigure: string;
  showFigure: string;
  copyFigure: string;
  tuneFigure: string;
  waveOf: (name: string) => string;
  removeFigure: string;
}

/** 1 клетка, 3 клетки, 5 клеток. */
function counted(count: number, one: string, few: string, many: string) {
  const tens = count % 100, ones = count % 10;
  return count + " " + (tens > 10 && tens < 15 ? many : ones === 1 ? one : ones > 1 && ones < 5 ? few : many);
}
const decimal = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",").replace("-", "−");

export const prepRussian: PrepLabels = {
  difficulty: (name, about) => "Сложность: " + name + (about ? ". " + about : ""),
  noFoes: "Врагов нет",
  foes: "Враги",
  foesMore: count => "Ещё видов: " + count,
  draft: "Черновик",
  live: "Идёт бой",
  done: "Проведён",
  shown: "На экранах",
  start: { draft: "Начать", live: "Продолжить", done: "Провести ещё раз" },
  show: "Показать",
  showParty: "Показать группе",
  open: (name, state) => "Открыть сцену " + name + (state ? ". " + state : ""),
  copy: "Дублировать",
  remove: "Удалить",
  removeSure: "Удалить сцену? Нажмите ещё раз",
  earlier: "Поставить раньше",
  later: "Поставить позже",
  first: "Эта сцена уже первая",
  last: "Эта сцена уже последняя",
  rename: "Переименовать",
  waveCount: count => counted(count, "волна", "волны", "волн"),

  back: "Сцены",
  backHint: "К списку сцен",
  sceneName: "Название сцены",
  nameNote: "Название будет на ТВ",
  undo: name => "Отменить" + (name ? ": " + name : ""),
  nothingToUndo: "Правок ещё нет",
  redo: "Повторить правку",
  nothingToRedo: "Отменённых правок нет",
  eyes: "Глазами игроков",
  eyesHint: "Показать сцену так, как её увидят игроки",
  startHint: "Начать бой на этой сцене",

  mode: "Что делает кисть",
  shape: "Форма",
  shapes: { brush: "Кисть", rect: "Прямо\u00adугольник", polygon: "Контур" },
  width: "Ширина, клеток",
  widthOf: cells => "Ширина: " + counted(cells, "клетка", "клетки", "клеток"),
  opened: "Открыто",
  instant: "Сразу",
  apply: "Применить · Enter",
  applyHint: "Показать правки игрокам",
  noChanges: "Изменений нет",
  dropChanges: "Отменить правки",
  eraser: "Стереть",
  walls: "Стены и проёмы",
  wallCount: count => counted(count, "отрезок", "отрезка", "отрезков"),
  tool: "Инструмент",
  wallTools: { select: "Выбрать", wall: "Стена", polyline: "Ломаная", door: "Дверь", window: "Окно" },
  wallHints: {
    select: "Нажмите на отрезок или выберите его стрелками.",
    wall: "Укажите начало и конец стены или протяните линию.",
    polyline: "Отметьте вершины стены по порядку.",
    door: "Отметьте края проёма на стене. Для наклонной стены отключите привязку.",
    window: "Отметьте края проёма на стене. Для наклонной стены отключите привязку.",
  },
  snap: "Привязка к углам клеток",
  segment: (name, place, closed) => name + (closed === undefined ? "" : closed ? " · закрыта" : " · открыта") + ", " + place,
  segmentKind: "Вид отрезка",
  previous: "Предыдущий отрезок",
  following: "Следующий отрезок",
  noWalls: "Отрезков ещё нет",
  openDoor: "Открыть дверь",
  closeDoor: "Закрыть дверь",
  secretDoor: "Потайная",
  secretHint: "Для игроков это стена, пока вы не откроете дверь.",
  removeWall: "Удалить отрезок",
  finish: points => "Завершить · " + points,
  finishNeeds: points => "Нужно вершин: " + points,
  height: "Высота",
  heightTools: { brush: "Кисть", polygon: "Контур", rect: "Прямо\u00adугольник", fill: "Заливка", erase: "Стереть", sample: "Взять высоту с карты", edge: "Край" },
  heightHints: {
    brush: "Красьте клетки кистью. Повторный мазок по той же высоте её убирает.",
    polygon: "Отметьте вершины по порядку и замкните контур.",
    rect: "Протяните прямоугольник от угла до угла.",
    fill: "Нажмите на клетку: заполнится вся область одной высоты.",
    erase: "Проведите по клеткам, чтобы вернуть высоту 0.",
    sample: "Нажмите на клетку, чтобы взять её высоту.",
    edge: "Ведите вдоль границы высот, чтобы сменить вид края.",
  },
  feet: feet => (feet > 0 ? "+" : feet < 0 ? "−" : "") + Math.abs(feet) + " фт",
  drawnLevels: "Уже нарисованные высоты",
  edge: "Край",
  edgeHint: "Новый край получает выбранный вид. Чтобы сменить участок, ведите вдоль линии с нажатым Shift.",
  perimeter: "Весь край",
  ways: "Направление прохода",
  allEdges: "Ко всем краям",
  onTv: "Показывать высоты на ТВ",

  map: "Карта и сетка",
  maps: "Карты других сцен",
  ownMap: "Своя карта",
  dropMap: "Выберите файл или перетащите его сюда",
  stopLoading: "Отменить загрузку",
  grid: "Сетка",
  fit: "Подогнать под рисунок",
  fitDone: "Готово",
  fitHint: "Нужно, если на картинке уже нарисованы клетки, а линии стола с ними не совпали.",
  auto: "Подобрать автоматически",
  cell: "Размер клетки",
  shiftX: "Сдвиг вправо",
  shiftY: "Сдвиг вниз",
  feetPerCell: "Футов на клетку",
  lines: "Линии",
  showLines: "Показывать линии",
  opacity: "Непрозрачность",
  thickness: "Толщина",
  lineColor: "Цвет",
  gridApply: "Готово",
  gridBack: "Вернуть как было",
  decimal,
  percent: value => Math.round(value * 100) + " %",
  frame: "Накройте рамкой 3 × 3 клетки рисунка",
  frameHint: "Тяните за середину, размер меняйте за угол",

  when: "Когда появятся",
  now: "Сразу",
  wave: index => "Волна " + index,
  waveTab: (name, count) => name + ", фигур: " + count,
  addWave: "Добавить волну",
  byButton: "По кнопке",
  onRound: "На раунде",
  round: "Раунд",
  removeWave: "Удалить волну",
  removeWaveSure: "Удалить волну вместе с фигурами? Нажмите ещё раз",
  find: "Найти моба",
  findHint: "Кого поставить",
  nobody: "Никого не нашлось",
  moreMobs: count => "Ещё " + count + ", уточните поиск",
  place: (name, cr, own) => "Поставить: " + name + ", опасность " + cr + (own ? ", свой моб" : ""),
  own: "Свой моб",
  look: "Осмотреть",
  lookAt: name => "Осмотреть: " + name,
  placed: "Уже на карте",
  placedOf: (name, count) => name + ", на карте: " + count,
  hideFigure: "Скрыть от игроков",
  showFigure: "Показать игрокам",
  copyFigure: "Поставить ещё такого же",
  tuneFigure: "Настроить фигуру",
  waveOf: name => "Когда появится: " + name + ". Сменить",
  removeFigure: "Убрать",
};