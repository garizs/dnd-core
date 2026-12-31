// Показывает умения, которые ещё не записаны: полный текст и разбор частей. Это тексты книг: читать в терминале, в репозиторий не сохранять.
// node dnd-core/tools/skills/work.mjs                       сколько осталось в каждом файле
// node dnd-core/tools/skills/work.mjs heroes/monk 20        следующие 20 умений файла
// node dnd-core/tools/skills/work.mjs имяУмения             одно умение, даже готовое
import "./loader.mjs";
import { records, undone, src } from "./lib.mjs";
import { numbersOf, textOf } from "./mobtext.mjs";
import { creatures as raw } from "../../dist/data/creatures.js";
const [what, many = "20", from = "0"] = process.argv.slice(2), mods = new Map(), q = JSON.stringify;
const load = async f => mods.get(f) ?? mods.set(f, await import(new URL("file://" + src + f + ".ts").href)).get(f);
const left = async f => { const m = await load(f); return records.filter(r => r.file === f && undone(r, m[r.name])); };
const creatures = new Map((Array.isArray(raw) ? raw : Object.values(raw)).map(c => [c.id, c])), camel = s => s.replace(/-(\w)/g, (_, c) => c.toUpperCase()), b = id => "bestiary." + camel(id);
const group = (list, key) => list.reduce((m, x) => { const k = key(x); (m.get(k) ?? m.set(k, []).get(k)).push(x); return m; }, new Map());
const program = a => { const { id, name, source, art, when, tags, ...x } = a; return q({ ...x, ...(when?.kind === "event" ? { when } : {}) }).slice(0, 1500); };
const mob = (r, m) => {
  const have = new Set((m[r.name]?.variants ?? []).filter(v => v.parts.length).flatMap(v => v.of.map(c => c.id))), rest = r.who.filter(id => !have.has(id)), skel = s => s.replace(/\d+к\d+|[\d+()−–-]/g, "").replace(/(дробящ|колющ|рубящ)\S+/g, "Ф").replace(/\s+/g, " ").trim().slice(0, 400);
  const show = rest.length ? rest : r.who, texts = [...group(r.texts.filter(([id]) => show.includes(id)), ([id, t]) => skel(t.replaceAll(creatures.get(id).name, ""))).values()].slice(0, 10).map(l => `${creatures.get(l[0][0]).name}: ${l[0][1]}`);
  const nums = [...group(r.texts.filter(([id]) => show.includes(id)), ([, t]) => numbersOf(t).join(", ") || "без чисел")].map(([k, l]) => `ЧИСЛА ТЕКСТА ${l.map(x => b(x[0])).join(", ")}: ${k}`);
  const acts = show.flatMap(id => { const c = creatures.get(id), t = (c.traits ?? []).find(t => r.titles.includes(t.name)); return r.file === "mobs/acts" ? c.acts.filter(a => !a.spell && r.titles.includes(a.name)).map(a => [id, a]) : (t?.acts ?? []).map(x => c.acts.find(a => a.id === x || a.id.startsWith(x + ":"))).filter(Boolean).map(a => [id, a]); });
  return [...(r.titles.length > 1 ? ["Переводы одного умения: " + r.titles.join(" / ")] : []), ...texts, ...nums, ...[...group(acts, x => program(x[1]))].map(([k, l]) => `ПРОГРАММА ${l.map(x => b(x[0])).join(", ")}: ${k}`), ...(have.size ? [`УЖЕ ОПИСАНЫ: ${[...have].map(b).join(", ")}`] : [])];
};
const block = (r, m) => { const rows = r.rows ?? [{ where: "", parts: r.parts, note: r.note }];
  return [`### ${r.name} | ${r.title}${r.where ? " | " + r.where : ""}${r.maker === "card" ? " | ВНЕ БОЯ: card" : ""}`, ...(r.who ? mob(r, m) : [r.text]), ...rows.map(x => `РАЗБОР${rows.length > 1 ? " (" + x.where + ")" : ""} ${x.parts.map(p => q(p)).join(" ")}${x.note ? "\nЗАМЕТКА " + x.note : ""}`)].join("\n"); };
const files = [...new Set(records.map(r => r.file))];
if (!what) { let n = 0; for (const f of files) { const l = await left(f); n += l.length; if (l.length) console.log(f, l.length); } console.log("Осталось", n); }
else if (files.includes(what)) { const m = await load(what); console.log((await left(what)).slice(+from, +from + +many).map(r => block(r, m)).join("\n\n")); }
else for (const r of records.filter(r => r.name === what)) console.log(block(r, await load(r.file)));
