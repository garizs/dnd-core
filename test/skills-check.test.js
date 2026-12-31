import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const analysis = fileURLToPath(new URL("../../run/mechanics", import.meta.url));
// Кости, футы, сроки, прибавки и цена каждой записи сверены с её текстом, а поля, которых движок не читает, названы поимённо.
test("записи умений сходятся со своими текстами", { skip: !existsSync(analysis) && "разбор умений есть только в рабочем репозитории" }, () => {
  const run = spawnSync(process.execPath, [fileURLToPath(new URL("../tools/skills/check.mjs", import.meta.url)), "--read-only"], { encoding: "utf8" });
  assert.match(run.stdout, /осталось 0, вопросов 0/, run.stdout.slice(-2000) + run.stderr.slice(-500));
});
