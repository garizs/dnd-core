import test from "node:test";
import assert from "node:assert/strict";
import { monster } from "../dist/engine/library.js";
import { book, at, game, play } from "./engine-trial.js";

test("Невыполненное условие автоматического события оставляет ход без расхода", () => {
  const unit = monster(book.creatures.get("creature:medusa"), "m", "red", at(0));
  const w = game(unit);
  w.map.lighting = () => "bright";
  const result = play(w, { type: "start", actor: "m" }, ["no"]);
  assert.equal(result.path[0].who, "m");
  assert.equal(w.state.clock.current, "m");
  assert.equal(w.state.actors.m.turn.action, 1);
  assert.equal(w.state.active.length, 0);
});
