// Проверка записей: импорты, типы, сверка костей, футов, сроков, прибавок, механик, бросков и цены с текстом умения и разбором.
// node dnd-core/tools/skills/check.mjs [файл вроде heroes/monk, папка вроде mobs или имя умения] [--said] [--ok] [--raw] [--read-only]
// --said показывает все say, tell и learn; --ok — погашенные замечания с причинами; --raw — проверить, не глядя на погашенные.
// Замечание неверно — причина пишется в explained.json: { "имяУмения": "почему" }.
import "./loader.mjs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
/** Поле или событие, которого движок не читает: умение описано, а действует не всё. Закрытое — в silent.json с причиной. */
async function muted() {
  const { all, reads, reasons, silent } = await import("./fields.mjs"), known = reasons(), found = silent(await all(), reads());
  return [...[...found].filter(([key]) => !known[key]).map(([key, who]) => `Движок не читает ${key}: ${[...who].slice(0, 6).join(", ")}. Нужна механика, слово мастеру (tell) или строка в silent.json с причиной`),
    ...Object.keys(known).filter(key => !found.has(key)).map(key => `Движок уже читает ${key}: уберите строку из silent.json`)];
}
// При импорте из обхода не запускаем ни CLI, ни запись импортов.
async function main() {
const { records, explained, undone, src, here, root, analysed } = await import("./lib.mjs");
if (!analysed) { console.log("Нет разбора run/mechanics. Сверка идёт только в рабочем репозитории."); process.exit(1); }
const flags = new Set(process.argv.slice(2).filter(a => a.startsWith("--"))), only = process.argv.slice(2).find(a => !a.startsWith("--"));
const run = (...args) => spawnSync(process.execPath, args, { encoding: "utf8", cwd: root + "dnd-core" });
const want = records.filter(r => !only || r.file.includes(only) || r.name === only);
if (only && !want.length) {
  console.error("Нет такой записи или группы умений: " + only);
  process.exit(1);
}
const selectedFiles = [...new Set(want.map(r => r.file))];
const file = only && selectedFiles.length === 1 ? selectedFiles[0] : undefined;
if (!flags.has("--read-only")) {
for (const target of only ? selectedFiles : [undefined]) {
  const im = run(here + "imports.mjs", ...(target ? [target] : []));
  if (im.stdout.trim() || im.stderr.trim()) console.log((im.stdout + im.stderr).trim());
  if (im.status !== 0) process.exit(1);
}
const ts = run("node_modules/typescript/bin/tsc", "-p", "tsconfig.json", "--noEmit"), all = (ts.stdout + ts.stderr).trim().split("\n").filter(Boolean), errs = file ? all.filter(e => e.includes(file + ".ts") || e.includes("/kit/")) : all;
if (all.length > errs.length) console.log(`В чужих файлах ошибок типов ${all.length - errs.length}: там сейчас пишут`);
if (errs.length || ts.status && !all.length) { console.log("ТИПЫ: " + errs.length + "\n" + errs.slice(0, 40).map(e => e.slice(0, 330)).join("\n")); process.exit(1); }
}
let problems = 0, left = 0, doneN = 0; const said = [], ids = new Map(), mods = new Map(), used = new Set();
for (const file of new Set(want.map(r => r.file))) mods.set(file, await import(new URL("file://" + src + file + ".ts").href));
for (const r of want) {
  const v = mods.get(r.file)[r.name]; if (!v) { problems++; console.log(`${r.name}: записи нет в ${r.file}`); continue; }
  const id = v.kind + v.id; if (ids.has(id)) { problems++; console.log(`${r.name}: номер ${v.id} уже у ${ids.get(id)}`); } ids.set(id, r.name);
  if (undone(r, v)) { left++; continue; } doneN++;
  if (r.maker === "sheetOnly" || r.maker === "spellCard" || r.maker === "mobText") continue;
  if (r.maker === "card") { if (v.use !== "card") { problems++; console.log(r.name + ": должна быть card"); } continue; }
  const f = facts(v), out = [...f.bad, ...(r.who ? perCreature(r, v) : numbers(r.text, f, r))];
  const codes = new Set(r.parts.flatMap(p => p.do).flatMap(c => c.startsWith('eff:') ? c.slice(4).split('+') : [c])), miss = [...codes].filter(c => !f.codes.has(c) && !(c === 'mark') && c !== '?'); if (miss.length) out.push('механики из разбора: ' + miss.join(', '));
  const how = [...new Set(r.parts.map(p => p.how))].filter(h => !f.how.has(h)); if (how.length) out.push('кто запускает: ' + how.join(', '));
  const chk = [...new Set(r.parts.flatMap(p => (p.check ?? '').split(',')).map(c => c.trim()).filter(Boolean))].filter(c => !f.checks.has(c) && !(c.startsWith('save') && c.split(':').length < 2)); if (chk.length) out.push('броски из разбора: ' + chk.join(', '));
  if (r.parts.some(p => p.cost) && !f.cost) out.push('цена из разбора: ' + r.parts.filter(p => p.cost).map(p => p.cost).join('; '));
  for (const s of f.said) said.push(r.name + ' — ' + s);
  if (out.length) { used.add(r.name); if (explained[r.name] && !flags.has("--raw")) continue; problems++; console.log(`${r.name} (${r.title}): ${out.join(' | ')}`); }
}
const extra = only ? [] : Object.keys(explained).filter(n => !used.has(n)); if (extra.length) console.log("Погашено зря, замечаний уже нет: " + extra.join(", "));
const quiet = only ? [] : await muted(); for (const line of quiet) console.log(line); problems += quiet.length;
console.log(`\nГотово ${doneN}, осталось ${left}, вопросов ${problems}, погашено ${[...used].filter(n => explained[n]).length}, слов людям (say, tell, learn) ${said.length}`);
if (flags.has("--said")) console.log(said.join("\n")); if (flags.has("--ok")) console.log(Object.entries(explained).filter(([n]) => want.some(r => r.name === n)).map(x => x.join(": ")).join("\n"));
if (problems) process.exitCode = 1;
}

const step = { damage: 'dmg', kill: 'dmg', heal: 'heal', end: 'end', move: 'move', place: 'place', shift: 'place', summon: 'summon', order: 'summon', dismiss: 'summon', form: 'form', roll: 'roll', harm: 'harm', stop: 'stop', gain: 'res', lose: 'res', again: 'again', spell: 'cast', item: 'item', table: 'table' };
const modc = { num: 'num', acBase: 'num', expert: 'num', proficient: 'num', adv: 'adv', autoFail: 'adv', autoSucceed: 'adv', guard: 'guard', immune: 'guard', soak: 'guard', evade: 'guard', keepsHp: 'guard', share: 'guard', healMax: 'guard', attacksHalf: 'guard', speed: 'way', ignore: 'way', difficult: 'way', jump: 'way', fall: 'way', crawl: 'way', ghost: 'way', waterWalk: 'way', ceiling: 'way', lifted: 'way', away: 'way',
  breathing: 'guard', sense: 'sense', lightTimes: 'sense', light: 'sense', dark: 'sense', obscured: 'sense', unseen: 'sense', revealed: 'sense', located: 'sense', hideIn: 'sense', silence: 'sense', through: 'sense', sightUpTo: 'sense', weapon: 'weapon', attacks: 'weapon', extraReaction: 'weapon', control: 'ctrl', ban: 'ban', only: 'ban', must: 'ban', oneOf: 'ban', tune: 'tune' };
function facts(rec) {
  const f = { codes: new Set(), how: new Set(), checks: new Set(), dice: new Set(), nums: new Set(), said: [], bad: [], cost: 0, parts: 0 }, seen = new Set();
  const num = v => { if (typeof v === 'number') f.nums.add(Math.abs(v)); };
  const walk = (v, key, inCond) => {
    if (v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean') return; if (typeof v === 'number') return num(v);
    if (Array.isArray(v)) return v.forEach(x => walk(x, key, inCond));
    if (typeof v !== 'object') return;
    if (['skill', 'spell'].includes(v.kind) && v !== rec) return;
    if (['effect', 'zone', 'being', 'form', 'choice'].includes(v.kind)) { if (inCond || seen.has(v)) return; seen.add(v); if (v.kind === 'effect') { if (v.sort === 'state') { f.codes.add('state'); return; } if (!v.mods.length) f.codes.add('mark'); for (const w of [...v.with, ...v.also ?? []]) if (w.sort === 'state') f.codes.add('state'); } }
    if (v.kind === 'pool') { walk(v.max, 'max'); walk(v.die, 'die'); return; }
    if (v.if && typeof v.if === 'string') { if (v.if === 'say') f.said.push('say: ' + v.text); Object.entries(v).forEach(([k, x]) => walk(x, k, true)); return; }
    if (v.how && v.name && (v.how.kind === 'how' || v.how.kind === 'long')) { f.parts++; part(v, key); }
    if (v.do === 'shift') f.codes.add('move');
    if (v.do && typeof v.do === 'string') { if (v.do === 'tell') f.said.push('tell: ' + v.text); else if (v.do === 'learn') f.said.push('learn: ' + v.what); if (step[v.do]) f.codes.add(step[v.do]); if (v.do === 'end') { for (const [k, x] of Object.entries(v)) if (k !== 'what') walk(x, k, inCond); return; } if (v.do === 'heal' && v.temp) f.codes.add('heal'); }
    if (v.m) { if (v.m === 'aura') f.codes.add('aura'); if (modc[v.m]) f.codes.add(modc[v.m]); if (v.m === 'tune') { walk(v.to, 'to', false); walk(v.if, 'if', true); return; } }
    if (v.check && typeof v.check === 'string') { if (v.check === 'attack') f.checks.add('attack'); else if (v.check === 'save') for (const a of [v.ability].flat()) f.checks.add('save:' + a.id); else f.checks.add(v.check === 'ability' ? 'check' : v.check); }
    if (v.c) f.cost++;
    if (v.n === 'dice') { if (typeof v.sides === 'number') f.dice.add((typeof v.count === 'number' ? v.count : '?') + 'к' + v.sides); }
    if (v.n === 'byLevel') { Object.values(v.steps).forEach(x => walk(x, 'step', inCond)); return; }
    if (v.edge && v.skip !== undefined) f.nums.add(1);
    Object.entries(v).forEach(([k, x]) => k === 'edges' ? walk(x, k, true) || x.forEach?.(e => e.if.forEach(c => c.if === 'say' && f.said.push('say: ' + c.text))) : walk(x, k, inCond || k === 'needs' || k === 'if' || k === 'ends'));
  };
  const part = (p, where) => {
    f.how.add(p.how.kind === 'long' ? 'long' : p.how.id); const evs = [p.on ?? []].flat(), id = p.how.id;
    if (id === 'always') { if (!p.mods?.length) f.bad.push(`«${p.name}»: always без mods`); } else if (!p.do?.length && !p.orElse?.length && !p.choose && !(typeof p.audible === 'number' && Number.isFinite(p.audible) && p.audible > 0)) f.bad.push(`«${p.name}»: ничего не делает`);
    if (id === 'auto' && !evs.length) f.bad.push(`«${p.name}»: само, а момента on нет`); if (id === 'react' && !evs.length) f.bad.push(`«${p.name}»: реакция без момента on`);
    const needsAt = (p.check && (p.check.check === 'save' || p.check.check === 'attack' || p.check.check === 'contest')) || p.do?.some(s => ['damage'].includes(s.do) && !s.to); if (!p.at && needsAt) f.bad.push(`«${p.name}»: бросок или урон, а цели at нет`);
  };
  f.touch = JSON.stringify(rec).includes('"touch"'); walk(rec, ''); return f;
}

/** Числа, которые есть в тексте, а в записи нет. */
const numbers = (text, f, r) => {
  const t = text.replace(/[\u00a0\u202f]/g, " "), out = [], all = (re, n = 1) => [...new Set([...t.matchAll(re)].flatMap(m => m.slice(1, 1 + n)).filter(Boolean).map(Number))];
  const dice = [...new Set([...t.matchAll(/(\d*)к(\d+)/g)].map(x => (x[1] || 1) + "к" + x[2]))].filter(d => !f.dice.has(d) && !f.dice.has("?к" + d.split("к")[1]) && !(r.file.endsWith("level0") && +d.split("к")[0] === 4) && d !== "1к20" && d !== "1к100"); if (dice.length) out.push("кости из текста: " + dice.join(", "));
  const feet = all(/(\d+)(?:\/(\d+))?[\s-]*(?:фут|фт)/g, 2).filter(n => !f.nums.has(n) && !(n === 5 && f.touch)); if (feet.length) out.push("футы из текста: " + feet.join(", "));
  const time = all(/(\d+)\s*(?:минут|час|раунд|дн|ден)/g).filter(n => !f.nums.has(n)); if (time.length) out.push("сроки из текста: " + time.join(", "));
  const plus = all(/[+−-](\d+)(?!\d|\s*(?:фут|фт|к|уров))/g).filter(n => n < 20 && !f.nums.has(n)); if (plus.length) out.push("прибавки из текста: " + plus.join(", "));
  const hit = all(/\+(\d+) к попаданию/g).filter(n => !f.nums.has(n)); if (hit.length) out.push("бонус попадания: " + hit.join(", "));
  const dc = all(/Сл\.?\s*(?:высвобождения\s*)?(\d+)/g).filter(n => !f.nums.has(n)); if (dc.length) out.push("сложность: " + dc.join(", ")); return out;
};
/** У моба числа свои у каждого существа, поэтому и сверка по одному. */
const perCreature = (r, v) => { const by = new Map(); for (const [id, text] of r.texts) { const mine = v.variants.filter(x => x.of.some(c => c.id === id)); for (const o of numbers(text.split("\n")[0], facts({ kind: "skill", variants: mine }), r)) (by.get(o) ?? by.set(o, []).get(o)).push(id); } return [...by].map(([o, l]) => `${o} (${l.join(", ")})`); };
export { facts, numbers, perCreature };
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
