// Кто кого видит: стены, свет, густой туман, невидимость и особые чувства. Туман войны и маски карты остаются на сервере.
// PHB RU, с. 183, 185, 195.
import { cellsOf, gap, hits } from "./grid.js";
import { lineOfSight } from "./walls.js";
/** "clear" — хорошо, "dim" — слабо заслонён, false — не видит. Большую фигуру видно по лучшей из её клеток.
 *  Чувство вибрации выдаёт место, но зрением не считается. PHB RU, с. 183, 185. */
export function sight(viewer, seen, { walls, board, alternating, light, heavy }) {
    if (viewer.id === seen.id)
        return "clear";
    const { darkvision, blindsight, truesight } = viewer.senses ?? {};
    const feet = gap(viewer, seen, alternating);
    // Чувства нет — не помогает и в общей клетке, где расстояние 0.
    const within = (radius) => !!radius && feet <= radius;
    const targets = cellsOf(seen);
    const lines = cellsOf(viewer).flatMap(from => targets.filter(to => lineOfSight(walls, from, to)).map(to => [from, to]));
    if (!lines.length)
        return false;
    if (within(blindsight))
        return "clear";
    if (viewer.blinded)
        return false;
    // Хватает одной линии мимо тумана: фигура частично в нём видна. Линия включает клетки обоих, поэтому соседа в тумане
    // не видно. Углы пространств заменены клетками, как у стен. Истинное зрение туман не пробивает. PHB RU, с. 183; DMG RU, с. 251.
    const visible = heavy?.size ? lines.filter(line => !hits(line[0], line[1], ({ x, y }) => heavy.has(y * board.cols + x))) : lines;
    if (!visible.length)
        return false;
    if (within(truesight))
        return "clear";
    if (seen.invisible)
        return false;
    // Тёмное зрение поднимает свет на ступень: тьму до тусклого, тусклый до яркого.
    const level = Math.max(...visible.map(([, to]) => light?.(to) ?? 2)) + (within(darkvision) ? 1 : 0);
    return level >= 2 ? "clear" : level ? "dim" : false;
}
export const sees = (viewer, seen, field) => sight(viewer, seen, field) !== false;
