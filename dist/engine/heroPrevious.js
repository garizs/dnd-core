import { arena } from "./arena.js";
import { clone } from "./changes.js";
import { importEffects } from "./migrate.js";
/** На домашнем листе используется один устойчивый идентификатор при копировании героя.
 * Импорт наложений старого файла нужен только до первой команды в новой системе. */
export function personalWorld(book, hero, old) {
    const world = arena(book, [hero]);
    const id = hero.id;
    world.state.clock.current = "";
    if (old?.state?.actors[id]) {
        world.state = clone(old.state);
        const stored = world.state.actors[id];
        const changed = world.state.active.some(a => a.kind === "form" && a.bearer === id);
        if (!changed) {
            const slots = { ...hero.slots };
            for (const [level, n] of Object.entries(stored.slots)) {
                if (n > (stored.slotMax[level] ?? 0))
                    slots[level] = n;
            }
            // Хиты и собственность доступны для поправок между командами. Положение,
            // потраченные действия и состояние наложений берём из результата Core.
            Object.assign(stored, hero, { slots, turn: stored.turn, position: stored.position,
                initiative: stored.initiative, stock: { ...stored.stock, ...hero.stock } });
        }
    }
    else if (old?.effects?.length) {
        const effects = old.effects.filter(e => !e.on.startsWith("other:")).map(e => ({ ...e, on: id, from: id }));
        world.state = importEffects(book, world.state, { round: old.round ?? 0, effects }).state;
    }
    if (!world.state.clock.current)
        world.state.clock.order = [];
    return world;
}
