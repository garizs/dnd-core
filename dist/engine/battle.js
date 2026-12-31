import { enroll } from "./initiative.js";
import { onReady } from "./ready.js";
import { disturbances } from "./disturbance.js";
import { changes } from "./changes.js";
import { dropFocus, sustain } from "./life.js";
import { walk } from "./motion.js";
import { never } from "./world.js";
import { Invalid, Pause, Run, requireThat } from "./runtime.js";
import { next, rest, startBattle, stopBattle } from "./turns.js";
import { banned } from "./sources.js";
import { manual } from "./turns-manual.js";
import { begin } from "./use.js";
function execute(r, cmd) {
    const id = cmd.actor, u = r.actor(id);
    requireThat(!u.detached, "Нет участника");
    requireThat(u.npc || u.level <= 12, "На столе доступны уровни 1–12");
    switch (cmd.type) {
        case "use":
        case "attack":
            begin(r, cmd);
            break;
        case "move":
            requireThat(cmd.explore ? !r.state.clock.current : id === r.state.clock.current, "Не его ход");
            if (cmd.judgment) {
                requireThat(r.opportunities?.by === "gm" && !cmd.explore, "Не требуется решение мастера");
                const ids = [...new Set(cmd.judgment.exits.map(exit => exit.id))];
                // Кто врасплох, оглушён или уже потратил реакцию, вслед не бьёт: мастера о нём не спрашиваем.
                const ready = ids.filter(other => r.actor(other).turn.reaction > 0 && !banned(r, other, "reaction"));
                const choices = ready.map(other => ({ id: other, name: r.actor(other).name }));
                const guards = !choices.length ? [] : r.choose("gm", "Удар вслед", choices, { kind: "target", min: 0, max: choices.length });
                for (const guard of guards) {
                    manual(r, guard, { op: "pay", what: "reaction" });
                }
            }
            walk(r, id, cmd.to, cmd.way, cmd.explore, cmd.path, cmd.explore ? { left: Infinity, explore: true } : cmd.overrun ? { left: Infinity, debit: true } : undefined);
            break;
        case "next":
            next(r, id);
            break;
        case "enroll":
            enroll(r, cmd.rolls, cmd.scores);
            break;
        case "start":
            startBattle(r, id, cmd.existing, cmd.rolls);
            break;
        case "stop":
            stopBattle(r, id);
            break;
        case "dropFocus":
            requireThat(u.focus, "Нет концентрации");
            dropFocus(r, id);
            break;
        case "rest":
            rest(r, id, cmd.rest, cmd);
            break;
        case "manual":
            manual(r, id, cmd.change);
            break;
        default: never(cmd);
    }
}
/** Ни случайности, ни записи в исходный снимок. Всё до последнего вопроса разыгрывается заново. */
export function resolve(world, command, answers = {}) {
    const r = new Run(world, answers);
    try {
        execute(r, command);
        disturbances(r);
        sustain(r);
        onReady(r);
        // Погибший от ловушки или ответа в свой ход не должен остаться
        // ведущим в сохранении. Начало следующего хода тоже может убить.
        const c = r.state.clock;
        for (let left = c.order.length; left && c.current && c.order.includes(c.current) && r.has(c.current); left--) {
            const u = r.actor(c.current);
            if (!u.npc || !u.dead)
                break;
            if (c.order.some(id => r.has(id) && !r.actor(id).dead && !r.actor(id).object))
                next(r, c.current);
            else
                stopBattle(r, c.current);
        }
        // Снимок автора нужен ровно до конца последнего исходящего от него эффекта.
        for (const u of Object.values(r.state.actors))
            if (u.detached && !r.state.active.some(a => a.source === u.id || a.bearer === u.id)) {
                delete r.state.actors[u.id];
                r.state.clock.marks = r.state.clock.marks.filter(m => m.by !== u.id && m.to !== u.id);
            }
        // Вопросы о реакции приходят пачкой: «ответить на спасбросок любого из пяти».
        // Согласие на первую снимает остальные, и ответы на них уже ни к чему.
        // Вместе с просьбой пропадает и всё, что о ней уже успели уточнить.
        const extra = Object.keys(answers).filter(k => !r.used.has(k)), dropped = extra.filter(k => k.includes("/reaction:")).map(k => k.slice(0, k.indexOf("/reaction:") + 1));
        requireThat(extra.every(k => dropped.some(d => k.startsWith(d))), "Лишний ответ");
        r.state.clock.sequence++;
        return { kind: "done", changes: changes(world.state, r.state), notices: r.notices, ...r.reportSteps(true) };
    }
    catch (error) {
        if (error instanceof Pause)
            return { kind: "ask", questions: error.questions, notices: r.notices, snapshot: r.state, ...r.reportSteps(false) };
        if (error instanceof Invalid)
            return { kind: "invalid", reason: error.message, ...(error.code && { code: error.code }) };
        throw error;
    }
}
