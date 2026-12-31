import { planD20, resolveRoll } from "../plan.js";
import { personalWorld, type Previous } from "./heroPrevious.js";
import { resolve } from "./battle.js";
import type { Book } from "./book.js";
import { applyChanges } from "./changes.js";
import { cards } from "./forecast.js";
import { canJoin, heroActor, heroAfter, type HeroNumbers } from "./hero.js";
import { initiativePlan } from "./initiative.js";
import { Run } from "./runtime.js";
import { actor, type Answers, type Command, type Notice, type Question, type State, type World } from "./world.js";

export interface Personal extends Previous {
  state?: State;
  pending?: { command: Command; answers: Answers };
  notices?: Notice[];
}

const self = "self", other = "other";

/** У стола — свой мир. На личном листе нет чужой карточки и нет брошенных за неё костей. */
export function personal<P extends HeroNumbers>(book: Book, profile: P, character: unknown, previous: Personal = {}, feet = 5) {
  const hero = heroActor(book, self, profile, { character });
  const world: World = personalWorld(book, hero, previous);
  const unit = world.state.actors[self]!;
  const target = world.state.actors[other];
  if (target) target.position = { x: unit.position.x + Math.max(1, Math.ceil(feet / 5)), y: unit.position.y };
  const now = world.state.clock, playing = !!previous.state && !!now.current;
  const available = canJoin(profile);
  const options = !playing || !available ? [] : Object.values(world.state.actors).flatMap(a =>
    a.id === self || a.controller === self || a.summonedBy === self ? cards(world, a.id) : []);
  const command = (type: "start" | "stop" | "next"): Command => ({ type, actor: playing ? now.current : self });
  function play(cmd: Command, answers: Answers = {}) {
    if (!available) return { kind: "invalid", reason: "Уровни 1–12" } as const;
    let request = cmd;
    if (cmd.type === "start") {
      if (playing) return { kind: "invalid", reason: "Бой уже идёт" } as const;
      const { bonus, mode } = initiativePlan(new Run(world, {}, true), self);
      const plan = planD20({ kind: "initiative", bonus, mode, label: "Инициатива" });
      const q: Question = { key: "initiative", who: self, title: plan.label, kind: "roll", purpose: "check",
        count: mode === "normal" ? 1 : 2, sides: 20, plan };
      const input = answers[q.key];
      if (input === undefined) return { kind: "ask", questions: [q] } as const;
      if (typeof input !== "object" || !("by" in input)) return { kind: "invalid", reason: "Нужен бросок инициативы" } as const;
      const result = resolveRoll(plan, input);
      if (!result.ok) return { kind: "invalid", reason: "Проверьте инициативу" } as const;
      const { total, faces } = result.result;
      request = { ...cmd, rolls: { [self]: { bonus, mode, total, ...(faces?.length && { faces: [...faces] }) } } };
      const { initiative: _initiative, ...otherAnswers } = answers;
      answers = otherAnswers;
    }
    const input = request.type === "start"
      ? { ...world, state: { ...world.state, clock: { ...world.state.clock, order: Object.keys(world.state.actors) } } }
      : world;
    const result = resolve(input, request, answers);
    if (result.kind !== "done") return result;
    const state = applyChanges(input.state, result.changes);
    if (cmd.type === "start") {
      state.actors[other] = actor(other, { name: "Чужая цель", external: true, npc: true, known: [],
        position: { x: Math.max(1, Math.ceil(feet / 5)), y: 0 } });
      state.clock.order.push(other);
    }
    if (cmd.type === "stop") {
      delete state.actors[other];
      state.clock.order = [];
      state.active = state.active.filter(a => a.source !== other && a.bearer !== other);
    }
    const current = state.actors[self]!;
    const after = heroAfter(profile, current, state.active);
    const carry: Personal = { state, notices: result.notices };
    return { kind: "done", carry, after, current } as const;
  }
  return { available, world, options, playing, command, play, self, other };
}
