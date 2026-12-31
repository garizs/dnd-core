// Укрытие: линии от угла атакующего к углам клетки цели. PHB RU, с. 196; DMG RU, с. 251.
import type { Ability, RollPart } from "../mechanic.js";
import { cellsOf, type Point, type Space } from "./grid.js";
import { blocks, type Wall } from "./walls.js";

/** Нет, половина, три четверти. Полного здесь нет: можно ли выбрать цель, решает lineOfSight. */
export type Cover = 0 | 2 | 5;
export interface Barrier extends Space {
  id?: string;
  /** Что даёт. По умолчанию 2, как существо. */
  cover?: 2 | 5;
}
export interface CoverQuery {
  walls: readonly Wall[];
  /** Пространство атакующего либо исходная точка области, пересечение сетки. */
  from: Space | { point: Point };
  to: Space;
  /** Существа и предметы на поле, кроме атакующего и цели. */
  between?: readonly Barrier[];
}

/** Углы сдвинуты внутрь: стена на границе клетки пересекается честно, а ряд вдоль стены укрытия не даёт. */
const inset = 0.01;
/** Препятствие меньше своей клетки с каждой стороны: линия по его краю свободна. */
const margin = 0.05;
/** Погрешность в клетках. */
const tolerance = 1e-9;

function corners({ x, y, width }: Space): Point[] {
  const left = x + inset, right = x + width - inset, top = y + inset, bottom = y + width - inset;
  return [{ x: left, y: top }, { x: right, y: top }, { x: left, y: bottom }, { x: right, y: bottom }];
}

/** Стены, которые задевают прямоугольник вокруг точек. На карте их до 60 000. */
function wallsWithin(walls: readonly Wall[], points: readonly Point[]): Wall[] {
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  return walls.filter(w => blocks(w, true)
    && Math.max(w.from.x, w.to.x) >= left && Math.min(w.from.x, w.to.x) <= right
    && Math.max(w.from.y, w.to.y) >= top && Math.min(w.from.y, w.to.y) <= bottom);
}

/** Закрыта ли линия стенами. Кончик стены и стена вдоль линии её не закрывают, но если в этом месте сходятся стены
 *  по обе стороны, линия закрыта: иначе видно сквозь столб по диагонали. Концы самой линии не в счёт. */
function crossed(walls: readonly Wall[], a: Point, b: Point): boolean {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (!length) return false;
  const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
  const touches: { start: number; end: number; side: number }[] = [];
  const inside = (start: number, end = start) => end > tolerance && start < length - tolerance;
  for (const { from, to } of walls) {
    // Расстояние концов стены от линии, знак — сторона.
    const s0 = (from.x - a.x) * dy - (from.y - a.y) * dx, s1 = (to.x - a.x) * dy - (to.y - a.y) * dx;
    if (Math.min(s0, s1) > tolerance || Math.max(s0, s1) < -tolerance) continue;
    // Место концов вдоль линии.
    const t0 = (from.x - a.x) * dx + (from.y - a.y) * dy, t1 = (to.x - a.x) * dx + (to.y - a.y) * dy;
    const on0 = Math.abs(s0) <= tolerance, on1 = Math.abs(s1) <= tolerance;
    if (on0 && on1) {
      const start = Math.min(t0, t1), end = Math.max(t0, t1);
      if (inside(start, end)) touches.push({ start, end, side: 0 });
    } else if (on0 || on1) {
      const t = on0 ? t0 : t1;
      if (inside(t)) touches.push({ start: t, end: t, side: Math.sign(on0 ? s1 : s0) });
    } else if (inside(t0 + (t1 - t0) * s0 / (s0 - s1))) return true;
  }
  touches.sort((p, q) => p.start - q.start);
  let end = -Infinity, sides = new Set<number>();
  for (const touch of touches) {
    if (touch.start > end + tolerance) sides = new Set();
    end = Math.max(end, touch.end);
    if (touch.side) sides.add(touch.side);
    if (sides.size === 2) return true;
  }
  return false;
}

/** Проходит ли линия через уменьшенный квадрат препятствия. */
function passes({ x, y, width }: Barrier, a: Point, b: Point): boolean {
  let start = 0, end = 1;
  for (const [near, delta] of [[x - a.x, b.x - a.x], [y - a.y, b.y - a.y]] as const) {
    const first = near + margin, last = near + width - margin;
    if (!delta) {
      if (first >= 0 || last <= 0) return false;
      continue;
    }
    start = Math.max(start, Math.min(first / delta, last / delta));
    end = Math.min(end, Math.max(first / delta, last / delta));
  }
  return end - start > tolerance;
}

/** Угол и клетку цели выбирает атакующий, поэтому берётся лучшая для него пара. Закрыты 1–2 линии — половина, 3–4 — три четверти.
 *  Существо — пример половины, поэтому три четверти дают только стены и предметы с cover: 5. PHB RU, с. 196; DMG RU, с. 251. */
export function coverOf({ walls, from, to, between = [] }: CoverQuery): Cover {
  const sources = "point" in from ? [from.point] : corners(from);
  const near = wallsWithin(walls, [...sources, ...corners(to)]);
  const solid = between.filter(o => o.cover === 5), soft = between.filter(o => o.cover !== 5);
  const cells = cellsOf(to).map(cell => corners({ ...cell, width: 1 }));
  let best: Cover = 5;
  for (const a of sources) for (const cell of cells) {
    let hard = 0, closed = 0;
    for (const b of cell) {
      if (crossed(near, a, b) || solid.some(o => passes(o, a, b))) hard++;
      else if (!soft.some(o => passes(o, a, b))) continue;
      closed++;
    }
    if (!closed) return 0;
    if (hard < 3) best = 2;
  }
  return best;
}

/** Степени не складываются, действует сильнейшая. PHB RU, с. 196. */
export const strongestCover = (...list: readonly Cover[]): Cover => list.reduce<Cover>((best, cover) => cover > best ? cover : best, 0);
/** Слагаемое к КД или спасброску. Укрытия нет — пустой список. PHB RU, с. 196. */
export const coverParts = (cover: Cover): RollPart[] => cover ? [{ label: cover === 2 ? "Укрытие ½" : "Укрытие ¾", value: cover }] : [];
/** Помогает ли укрытие: КД против атаки и спасбросок Ловкости, если заклинание его не отменяет. PHB RU, с. 196. */
export const coverHelps = (roll: "attack" | { save: Ability }, ignoresCover = false): boolean =>
  !ignoresCover && (roll === "attack" || roll.save === "dex");
