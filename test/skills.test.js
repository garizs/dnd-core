// Записи умений по новой схеме (src/skills) загружаются, каждая из списка на месте, номера не повторяются, ссылки не пустые.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../dist/skills/", import.meta.url), records = JSON.parse(readFileSync(new URL("../tools/skills/records.json", import.meta.url), "utf8"));
const files = ["heroes", "spells", "mobs"].flatMap(d => readdirSync(new URL(d + "/", root)).filter(f => f.endsWith(".js")).map(f => d + "/" + f.slice(0, -3)));
const mods = new Map(await Promise.all(files.map(async f => [f, await import(new URL(f + ".js", root).href)])));

test("каждая запись из списка есть в своём файле", () => {
  assert.deepEqual(records.filter(r => !mods.get(r.file)?.[r.name]).map(r => r.file + " " + r.name), []);
});
test("номера не повторяются", () => {
  const seen = new Map(), twice = []; for (const r of records) { const v = mods.get(r.file)[r.name], k = v.kind + ":" + v.id; if (seen.has(k)) twice.push(`${k}: ${seen.get(k)} и ${r.name}`); seen.set(k, r.name); } assert.deepEqual(twice, []);
});
test("в записях нет пустых ссылок", () => {
  // Умение, прочитанное раньше, чем его файл загрузился, было бы undefined и молча пропало бы.
  const bad = [], seen = new Set(), walk = (x, at) => { if (x === undefined) return bad.push(at); if (!x || typeof x !== "object" || seen.has(x)) return; seen.add(x); for (const [k, v] of Object.entries(x)) walk(v, at + "." + k); };
  for (const [f, m] of mods) for (const [n, v] of Object.entries(m)) walk(v, f + " " + n); assert.deepEqual(bad.slice(0, 20), []);
});
test("у моба каждая строка чисел знает своё существо, и существо не описано дважды без причины", () => {
  const bad = []; for (const r of records.filter(r => r.maker === "mobSkill" || r.maker === "mobText")) {
    const value = mods.get(r.file)[r.name];
    for (const v of value.variants) for (const c of v.of) if (!c || !r.who.includes(c.id)) bad.push(r.name + " " + c?.id);
    if (r.maker === "mobText") {
      assert.equal(value.use, "text", r.name);
      assert.deepEqual(Array.from(new Set(value.variants.flatMap(v => v.of.map(c => c.id)))).sort(), [...r.who].sort(), r.name);
    }
  } assert.deepEqual(bad, []);
});
test("у эффектов, мест, запасов, обликов и выбора номера не повторяются: по ним бой найдёт запись в сохранении", () => {
  const stored = new Set(["effect", "zone", "pool", "being", "form", "choice", "skill", "spell", "item"]), seen = new Set(), by = new Map(), twice = [], walk = x => { if (!x || typeof x !== "object" || seen.has(x)) return; seen.add(x);
    if (stored.has(x.kind)) { const k = x.kind + ":" + x.id; if (by.has(k)) twice.push(`${k} «${by.get(k)}» и «${x.name}»`); by.set(k, x.name); } for (const v of Object.values(x)) walk(v); };
  for (const m of mods.values()) for (const v of Object.values(m)) walk(v); assert.deepEqual(twice, []);
});
