import { cellsOf, contains, coord, distance, feetPerCell, fits, gap, inBounds, overlaps, samePoint, sizeRank, tinyCapacity, } from "./grid.js";
import { compileRelief, spansRelief } from "./relief.js";
import { blockedStep } from "./walls.js";
export function counterflow(flows, cols) {
    if (!flows.length)
        return;
    const currents = flows.map(({ x, y, cells }) => ({ x, y, area: new Set(cells.map(c => c.y * cols + c.x)) }));
    return (from, to, width) => {
        for (const { x, y, area } of currents) {
            if ((to.x - from.x) * x + (to.y - from.y) * y >= 0)
                continue;
            for (let j = to.y; j < to.y + width; j++)
                for (let i = to.x; i < to.x + width; i++)
                    if (area.has(j * cols + i))
                        return true;
        }
        return false;
    };
}
export const hostileSides = (a, b) => a !== b && a !== "neutral" && b !== "neutral";
/** Двоичная куча. Порядок при равенстве целиком задаёт compare. */
function priorityQueue(compare) {
    const heap = [];
    function push(item) {
        let i = heap.length;
        while (i > 0) {
            const parent = Math.floor((i - 1) / 2);
            if (compare(heap[parent], item) <= 0)
                break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = item;
    }
    function pop() {
        const first = heap[0];
        const last = heap.pop();
        if (!heap.length)
            return first;
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let child = 2 * i + 1;
            if (child + 1 < heap.length && compare(heap[child + 1], heap[child]) < 0)
                child++;
            if (compare(last, heap[child]) <= 0)
                break;
            heap[i] = heap[child];
            i = child;
        }
        heap[i] = last;
        return first;
    }
    return { push, pop, peek: () => heap[0] };
}
/** Фигура не стоит поперёк стены, даже если внутренняя диагональ лишь касается её кончика. PHB RU, с. 192. */
export function spansWall(body, board, blocked, relief) {
    if (relief && spansRelief(relief, body, body.width))
        return true;
    if (body.width === 1 || !blocked)
        return false;
    const right = body.x + body.width - 1, bottom = body.y + body.width - 1;
    for (let y = body.y; y <= bottom; y++)
        for (let x = body.x; x <= right; x++) {
            if (blocked[y * board.cols + x] === "0")
                continue;
            const from = { x, y };
            if (x < right && blockedStep(blocked, board, from, { x: x + 1, y }))
                return true;
            if (y === bottom)
                continue;
            if (blockedStep(blocked, board, from, { x, y: y + 1 }))
                return true;
            if (x < right && blockedStep(blocked, board, from, { x: x + 1, y: y + 1 }))
                return true;
            if (x > body.x && blockedStep(blocked, board, from, { x: x - 1, y: y + 1 }))
                return true;
        }
    return false;
}
/** Все положения идущего, в которых он задевает квадрат width × width. Поиску остаётся одно обращение на шаг. */
function coveringAnchors(board, side, x, y, width, visit) {
    const left = Math.max(0, x - side + 1), right = Math.min(board.cols - side + 1, x + width);
    const top = Math.max(0, y - side + 1), bottom = Math.min(board.rows - side + 1, y + width);
    for (let j = top; j < bottom; j++)
        for (let i = left; i < right; i++)
            visit(j * board.cols + i);
}
/** Все клетки фигуры сдвигаются на один вектор, поэтому их запреты складываются. Обратный шаг смотрит тот же бит. */
function sweptSteps(board, side, blocked) {
    if (side === 1 || !blocked)
        return blocked;
    const size = board.cols * board.rows;
    if (blocked.length !== size || /[^a-f\d]/i.test(blocked))
        return "f".repeat(size);
    const steps = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
        if (blocked[i] === "0")
            continue;
        const bits = Number.parseInt(blocked[i], 16);
        coveringAnchors(board, side, i % board.cols, Math.floor(i / board.cols), 1, k => { steps[k] |= bits; });
    }
    return Array.from(steps, n => n.toString(16)).join("");
}
/** Занятость, стены, рельеф и местность для места width × width. */
function compileBody({ mover, others, board, ground, passage, open, free, checked = true, allowStep }, width) {
    const { cols, rows } = board;
    const walls = checked ? ground?.blocked : undefined;
    const difficult = checked ? ground?.difficult : undefined, dear = checked && ground?.dear?.size ? ground.dear : undefined;
    const painted = checked && !passage?.airborne ? ground?.painted : undefined;
    const roughAt = (key) => difficult?.has(key) || painted?.has(key);
    const blocked = sweptSteps(board, width, walls);
    const throughWalls = passage?.incorporeal && walls?.length === cols * rows && !/[^a-f\d]/i.test(walls);
    const transition = compileRelief(ground?.relief, board, width);
    /** Чужое место мешает идти и стоит дороже. */
    const counted = checked && !free;
    const occupied = new Map();
    for (const other of others) {
        if (other.id === mover.id || !!other.hidden !== !!mover.hidden)
            continue;
        // PHB RU, с. 191: через врага проходит тот, кто на две категории больше или меньше. Тело не пускает никого — решение владельца.
        const body = !!other.corpse, together = !body && !!(mover.shares || other.shares), forbidden = !passage?.incorporeal && !body && !together && !other.open && hostileSides(mover.side, other.side) && Math.abs(sizeRank(mover.size) - sizeRank(other.size)) < 2;
        const share = !other.corpse && mover.size === "tiny" && other.size === "tiny";
        coveringAnchors(board, width, other.x, other.y, other.width, key => {
            const slot = occupied.get(key) ?? { forbidden: false, bodies: [], full: false, count: 0, live: false };
            if (!together)
                slot.count++;
            slot.forbidden ||= forbidden;
            if (body)
                slot.bodies.push(other);
            else
                slot.live = true;
            slot.full ||= !together && (!share || slot.count >= tinyCapacity);
            occupied.set(key, slot);
        });
    }
    // Одной трудной клетки под фигурой достаточно, сколько бы их ни было. PHB RU, с. 190.
    const clear = 1, rough = 2, barrier = 3;
    const cache = width > 1 && (open || difficult || painted || blocked) ? new Uint8Array(cols * rows) : undefined;
    function terrain(x, y, key) {
        if (transition?.blocked(key))
            return barrier;
        if (width === 1)
            return open && !open.has(key) ? barrier : roughAt(key) ? rough : clear;
        if (!cache)
            return clear;
        if (cache[key])
            return cache[key];
        if (blocked && blocked[key] !== "0" && spansWall({ x, y, width }, board, walls))
            return cache[key] = barrier;
        let result = clear;
        for (let j = y; j < y + width; j++)
            for (let i = x; i < x + width; i++) {
                const k = j * cols + i;
                if (open && !open.has(k))
                    return cache[key] = barrier;
                if (roughAt(k))
                    result = rough;
            }
        return cache[key] = result;
    }
    const index = ({ x, y }) => y * cols + x;
    /** Погиб под идущим: пока не сошёл, это тело его не держит. Обратно на него уже не ступить. */
    const under = (from, bodies) => bodies.every(one => overlaps({ x: from.x, y: from.y, width }, one));
    const canEnter = (at) => fits({ x: at.x, y: at.y, width }, board) && terrain(at.x, at.y, index(at)) !== barrier;
    const full = (at) => inBounds(at, board) && !!occupied.get(index(at))?.full;
    return {
        canEnter, full,
        canStop: (at) => canEnter(at) && !full(at),
        /** Место свободно от стен и чужих фигур. */
        vacant: (at) => canEnter(at) && !(counted ? occupied.has(index(at)) : checked && !!occupied.get(index(at))?.bodies.length),
        /** Сколько футов добавить к цене фута на этом шаге. Шага нет — undefined. */
        surcharge(from, to) {
            const { x, y } = to;
            if (x < 0 || x + width > cols || y < 0 || y + width > rows)
                return;
            const key = y * cols + x;
            const surface = terrain(x, y, key);
            if (surface === barrier)
                return;
            const slot = checked ? occupied.get(key) : undefined, other = counted && slot?.live ? slot : undefined;
            if (other?.forbidden || slot?.bodies.length && !under(from, slot.bodies))
                return;
            // TCE RU, с. 112. За пересечение физической стены платят как за трудную клетку.
            // Отдельные запреты на шаг (в том числе магические стены) действуют по-прежнему.
            const wall = blocked !== undefined && blockedStep(blocked, board, from, to);
            if (wall && !throughWalls)
                return;
            const edge = transition?.step(from, to);
            if (edge === "blocked")
                return;
            if (checked && allowStep && !allowStep(from, to))
                return;
            // Чужое место, трудная клетка и крутой край вместе считаются один раз. PHB RU, с. 190–191.
            let extra = wall || other || surface === rough || edge === "difficult" ? 1 : 0;
            if (dear)
                for (let j = y; j < y + width; j++)
                    for (let i = x; i < x + width; i++)
                        extra = Math.max(extra, dear.get(j * cols + i) ?? 0);
            return checked && ground?.against?.(from, to, width) ? extra + 1 : extra;
        },
    };
}
// Слой 0 — обычное положение. Остальные узкие: на сколько узкий квадрат сдвинут внутри обычного. Расправляется существо
// с тем же сдвигом, с которым сжалось. Иначе пара «сжался и расправился» переносила бы его на клетку бесплатно.
const folds = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }];
/** Левая верхняя клетка обычного места. */
const bodyOf = (at, layer) => ({ x: at.x - folds[layer].x, y: at.y - folds[layer].y });
const foldOf = (body, layer) => ({ x: body.x + folds[layer].x, y: body.y + folds[layer].y, squeezed: true });
const adjacent = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
/** Одно звено на шаг. Доске нужны концы и цены, цепочку разворачивают только для показа и проверки одного пути. */
class Route {
    at;
    layer;
    cost;
    penalty;
    diagonals;
    steps;
    order;
    /** Узкий квадрат, без которого соседние клетки разошлись бы на две. */
    via;
    #previous;
    constructor(at, layer, cost, penalty, diagonals, steps, order, previous, via) {
        this.at = at;
        this.layer = layer;
        this.cost = cost;
        this.penalty = penalty;
        this.diagonals = diagonals;
        this.steps = steps;
        this.order = order;
        this.#previous = previous;
        if (via)
            this.via = via;
    }
    get previous() { return this.#previous; }
    get cells() {
        const cells = [];
        for (let step = this; step; step = step.#previous) {
            const next = cells.at(-1);
            // Сжался или расправился, не сходя с клетки: клетка одна. Начало пути остаётся каким было.
            if (!next || !samePoint(next, step.at))
                cells.push(step.at);
            else if (!step.#previous && cells.length > 1)
                cells[cells.length - 1] = step.at;
            if (step.via)
                cells.push(step.via);
        }
        return cells.reverse();
    }
}
export function planPaths(input) {
    const { mover, board, open, rate = 1, alternating = false } = input;
    const { cols, rows } = board;
    const size = cols * rows;
    const waypoints = input.waypoints?.map(({ x, y }) => ({ x, y })) ?? [];
    const whole = compileBody(input, mover.width);
    // PHB RU, с. 192: место для существа на категорию меньше.
    const slim = input.squeeze && mover.width > 1 ? compileBody(input, mover.width - 1) : undefined;
    const layers = slim ? folds.length : 1;
    const narrow = Array.from({ length: layers - 1 }, (_, i) => i + 1);
    const prior = input.odd ? 1 : 0;
    const parity = (diagonals) => (prior + diagonals) % 2;
    // При равной цене меньше penalty, затем меньше диагоналей, затем позже поставленный в очередь. С чередованием одна
    // диагональ за 10 футов лучше двух шагов по 5.
    function rank(cost, penalty, steps, diagonals, other) {
        return cost - other.cost || penalty - other.penalty || (alternating ? steps - other.steps : 0) || diagonals - other.diagonals;
    }
    const compare = (a, b) => rank(a.cost, a.penalty, a.steps, a.diagonals, b) || b.order - a.order;
    // До точки маршрута — A* с ценой по пустой доске. Чётность входит в оценку, чтобы за шаг она падала не больше его цены.
    // После последней точки порядок Дейкстры: такой поиск можно продолжить с любого места.
    function frontier(point) {
        if (!point)
            return priorityQueue(compare);
        const { x, y } = point;
        function estimate(route) {
            const body = bodyOf(route.at, route.layer);
            const dx = Math.abs(x - body.x), dy = Math.abs(y - body.y);
            const extra = alternating ? Math.floor((Math.min(dx, dy) + parity(route.diagonals)) / 2) : 0;
            return route.cost + (Math.max(dx, dy) + extra) * feetPerCell * rate;
        }
        return priorityQueue((a, b) => estimate(a) - estimate(b) || compare(a, b));
    }
    // С чередованием цена продолжения зависит от чётности, поэтому на клетку два лучших пути.
    const parities = alternating ? [0, 1] : [0];
    const state = (layer, at, diagonals) => (layer + (alternating && diagonals % 2 ? layers : 0)) * size + at.y * cols + at.x;
    const best = new Map();
    // Для преследования нужны и равные по цене подходы к одной клетке.
    const parents = input.pursue && new Map();
    let queue = frontier(waypoints[0]);
    let order = 0;
    function enqueue(route) {
        best.set(state(route.layer, route.at, route.diagonals), route);
        queue.push(route);
    }
    const cheapest = (routes) => routes.reduce((least, r) => least && compare(r, least) >= 0 ? least : r, undefined);
    const upright = (at) => parities.map(p => best.get(state(0, at, p))).filter(r => r !== undefined);
    /** Сжаться на месте: цена 0. */
    function fold(route, layer) {
        const at = foldOf(route.at, layer);
        const still = samePoint(at, route.at);
        return new Route(at, layer, route.cost, route.penalty, route.diagonals, route.steps, route.order, still ? route.previous : route, still ? route.via : undefined);
    }
    /** Расправиться, если есть куда: цена 0. Обычное положение может всё, что и узкое, и не дороже. */
    function unfold(route) {
        const body = bodyOf(route.at, route.layer);
        return whole.vacant(body) ? new Route(body, 0, route.cost, route.penalty, route.diagonals, route.steps, order++, route) : route;
    }
    /** Лучшие узкие положения на клетке, по одному на сдвиг и чётность: пришёл узким или сжался здесь. */
    function squeezed(at) {
        const routes = [];
        for (const layer of narrow)
            for (const p of parities) {
                const body = bodyOf(at, layer);
                const wide = inBounds(body, board) ? best.get(state(0, body, p)) : undefined;
                const route = cheapest([best.get(state(layer, at, p)), wide && fold(wide, layer)].filter(r => r !== undefined));
                if (route)
                    routes.push(route);
            }
        return routes;
    }
    const valid = cellsOf({ x: mover.x, y: mover.y, width: slim && mover.squeezed ? mover.width - 1 : mover.width })
        .every(c => inBounds(c, board) && (!open || open.has(c.y * cols + c.x))) && waypoints.every(canEnter);
    if (valid && slim && mover.squeezed) {
        // С каким сдвигом существо сжалось в прошлый раз, неизвестно: годится любой.
        for (const layer of narrow)
            enqueue(unfold(new Route({ x: mover.x, y: mover.y, squeezed: true }, layer, 0, 0, 0, 0, order++)));
    }
    else if (valid)
        enqueue(new Route({ x: mover.x, y: mover.y }, 0, 0, 0, 0, 0, order++));
    function relax(from, at, layer, price, diagonal, via) {
        const cost = from.cost + price, steps = from.steps + 1, diagonals = from.diagonals + diagonal;
        const id = state(layer, at, diagonals), known = best.get(id);
        if (known && cost > known.cost)
            return;
        if (parents) {
            if (known && known.cost === cost)
                parents.get(id)?.push(from);
            else
                parents.set(id, [from]);
        }
        const penalty = from.penalty + (input.penalty?.(from.at, at) ?? 0);
        if (known && rank(cost, penalty, steps, diagonals, known) >= 0)
            return;
        enqueue(new Route(at, layer, cost, penalty, diagonals, steps, order++, from, via));
    }
    /** Продолжает поиск, пока цена меньше limit. Останавливается, когда нужные положения встретились arrivals раз.
     *  Последнее из них уже раскрыто, следующий вызов пойдёт дальше. */
    function search(limit, target, arrivals = 1) {
        for (;;) {
            const current = queue.peek();
            if (!current || current.cost >= limit)
                return;
            queue.pop();
            const { at, layer: here } = current;
            if (best.get(state(here, at, current.diagonals)) !== current)
                continue;
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    if (!dx && !dy)
                        continue;
                    const diagonal = dx && dy ? 1 : 0;
                    // DMG RU, с. 251: каждая вторая диагональ за весь ход.
                    const feet = feetPerCell * (alternating && diagonal && parity(current.diagonals) ? 2 : 1);
                    if (!here) {
                        const to = { x: at.x + dx, y: at.y + dy };
                        const extra = whole.surcharge(at, to);
                        if (extra !== undefined) {
                            relax(current, to, 0, feet * (rate + extra), diagonal);
                            continue;
                        }
                    }
                    // Узкий шаг нужен только там, где обычного нет: он не дешевле, а сжаться можно и после.
                    if (slim)
                        for (const layer of here ? [here] : narrow) {
                            const from = here ? at : foldOf(at, layer);
                            const to = { x: from.x + dx, y: from.y + dy, squeezed: true };
                            const extra = slim.surcharge(from, to);
                            if (extra === undefined)
                                continue;
                            const body = bodyOf(to, layer), opened = whole.vacant(body);
                            const stop = opened ? body : to;
                            relax(current, stop, opened ? 0 : layer, feet * (rate + 1 + extra), diagonal, adjacent(at, stop) ? undefined : opened ? to : from);
                        }
                }
            if (target?.(current) && --arrivals === 0)
                return;
        }
    }
    // От каждой точки маршрута поиск начинается заново с лучшего пути каждой чётности: более дорогой приход может удешевить
    // следующую диагональ. Хранятся только звенья пути, а не доска на каждую точку.
    let next = 0;
    function passWaypoints() {
        while (queue.peek() && next < waypoints.length) {
            const point = waypoints[next++];
            // Обычным положением не войти — узких приходов до восьми, и все нужны: доска перебирается целиком.
            search(Infinity, whole.canEnter(point) ? r => !r.layer && samePoint(r.at, point) : undefined, parities.length);
            let arrived = upright(point);
            if (!arrived.length)
                arrived = squeezed(point).map(unfold);
            best.clear();
            parents?.clear();
            queue = frontier(waypoints[next]);
            arrived.forEach(enqueue);
        }
    }
    function within(limit) {
        const paths = new Map();
        if (next < waypoints.length) {
            // До далёкой точки поиск не нужен: ответ заведомо пуст. Сжавшись, на каждом отрезке можно выгадать клетку.
            const route = [mover, ...waypoints];
            const least = slim ? distance(route) - feetPerCell * waypoints.length : distance(route, alternating);
            if (limit < least * rate)
                return paths;
        }
        passWaypoints();
        search(limit);
        const add = (route) => {
            if (route.cost <= limit && (route.cost > 0 || !samePoint(route.at, mover)))
                paths.set(coord(route.at), route);
        };
        for (const route of best.values()) {
            if (!route.layer && !whole.full(route.at) && route === cheapest(upright(route.at)))
                add(route);
        }
        if (slim)
            for (let y = 0; y < rows; y++)
                for (let x = 0; x < cols; x++) {
                    const at = { x, y };
                    if (!slim.canStop(at) || whole.canStop(at))
                        continue;
                    const route = cheapest(squeezed(at));
                    if (route)
                        add(route);
                }
        return paths;
    }
    /** Лучший путь известен, когда в очереди не осталось ничего дешевле. */
    function find(known, target) {
        const route = known(), first = queue.peek();
        if (route && (!first || first.cost >= route.cost))
            return route;
        search(Infinity, target);
        return known();
    }
    function to(dest) {
        const at = { x: dest.x, y: dest.y };
        passWaypoints();
        const route = whole.canStop(at) ? find(() => cheapest(upright(at)), r => !r.layer && samePoint(r.at, at)) : undefined;
        if (route || !slim?.canStop(at))
            return route;
        return find(() => cheapest(squeezed(at)), r => r.layer ? samePoint(r.at, at) : contains({ ...r.at, width: 2 }, at));
    }
    function canEnter(at) { return whole.canEnter(at) || !!slim?.canEnter(at); }
    if (input.pursue && parents) {
        const goal = input.pursue, paths = new Map();
        passWaypoints();
        const beside = (r) => !r.layer && gap({ ...r.at, width: mover.width }, goal) <= feetPerCell;
        search(Infinity, beside);
        const reached = [...best.values()].filter(beside), cost = cheapest(reached)?.cost;
        // Промежуточная точка может выбрать один из равных путей, но не разрешает обход.
        const direct = waypoints.length ? planPaths({ ...input, waypoints: [] }).within(Infinity) : undefined;
        const candidates = reached.filter(r => r.cost === cost && (!direct || direct.get(coord(r.at))?.cost === cost));
        const marked = new Set();
        for (const route of candidates) {
            const id = state(route.layer, route.at, route.diagonals);
            if (marked.has(id))
                continue;
            marked.add(id);
            const key = coord(route.at);
            if (route.cost && !whole.full(route.at) && (paths.get(key)?.cost ?? Infinity) > route.cost)
                paths.set(key, route);
            for (const parent of parents.get(id) ?? [])
                candidates.push(parent);
        }
        return { valid, canEnter, full: whole.full, to: at => paths.get(coord(at)),
            within: limit => new Map([...paths].filter(([, path]) => path.cost <= limit)) };
    }
    // Узкое место лежит внутри обычного, поэтому занято реже.
    return { valid, within, to, canEnter, full: (slim ?? whole).full };
}
const middle = (v) => ({ x: 2 * v.x + v.width, y: 2 * v.y + v.width });
/** От середины до середины по большей оси, в половинах клетки. */
const between = (a, b) => { const p = middle(a), q = middle(b); return Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)); };
/** Грань к4: север, юг, восток, запад. «Нашествие», XGE RU, с. 156. */
export const compass = [[0, -1], [0, 1], [1, 0], [-1, 0]];
/** Проскочил бы наискось между двумя закрытыми клетками: стена стоит и по диагонали. */
export const slips = (closed, { cols }, from, to) => from.x !== to.x && from.y !== to.y && closed.has(from.y * cols + to.x) && closed.has(to.y * cols + from.x);
/** Прямая толчка (away) или притягивания: от середины from через середину me. Клетки после начальной, по 5 футов.
 *  Останавливается перед стеной, краем доски, занятой клеткой и closed. from при притягивании тоже занята. */
export function pushPath({ me, from, feet, away, board, blocked, busy, closed }) {
    const a = middle(from), b = middle(me), sign = away ? 1 : -1;
    const dx = sign * (b.x - a.x), dy = sign * (b.y - a.y), long = between(from, me), taken = away ? busy : [...busy, from], path = [];
    const part = (d, i) => Math.sign(d) * Math.round(Math.abs(d) * i / long);
    for (let i = 1, at = me; long && i <= feet / feetPerCell; i++) {
        const to = { x: me.x + part(dx, i), y: me.y + part(dy, i), width: me.width }, cells = cellsOf(to);
        if (!fits(to, board) || taken.some(o => overlaps(to, o)) || cells.some(c => closed?.has(c.y * board.cols + c.x)) || closed && cellsOf(at).some((c, j) => slips(closed, board, c, cells[j])) || cellsOf(at).some((c, j) => blockedStep(blocked, board, c, cells[j])))
            break;
        path.push({ x: to.x, y: to.y });
        at = to;
    }
    return path;
}
/** Кого из сдвинутых разом двигать раньше: у кого передний край дальше по ходу. Толкают с дальнего, притягивают с ближнего,
 *  иначе следующий на той же прямой упрётся в того, кто ещё не ушёл. Путь каждого считают после того, как встал предыдущий. */
export function pushOrder(list, spaceOf, from, away) {
    const front = (one) => { const at = spaceOf(one); return (away ? 1 : -1) * between(from, at) + at.width; };
    return [...list].sort((a, b) => front(b) - front(a));
}
