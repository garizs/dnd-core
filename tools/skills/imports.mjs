// С именем файла дописывает его строки import, без имени только ищет имена с двумя хозяевами: каждое имя ищет сначала в словаре, потом в остальных файлах умений. Обычно его зовёт check.mjs. node tools/skills/imports.mjs [файл] — с именем правит только его, чтобы не мешать тем, кто пишет рядом
import "./loader.mjs";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../src/skills/", import.meta.url));
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []);
const files = walk(root), text = f => readFileSync(f, "utf8"), kit = join(root, "kit/");
const names = src => [...src.matchAll(/^(?:\/\*\*.*?\*\/ )?export (?:const|function|interface|type) (\w+)/gm)].map(m => m[1]);
const built = await import(new URL("../../src/skills/kit/index.ts", import.meta.url).href), kitFiles = files.filter(f => f.startsWith(kit) && !f.endsWith("index.ts"));
const kitTypes = new Set(kitFiles.flatMap(f => [...text(f).matchAll(/export (?:interface|type) (\w+)/g)].map(m => m[1])).filter(n => !(n in built))), kitNames = new Set([...Object.keys(built), ...kitTypes]);
const own = new Map(files.filter(f => !f.startsWith(kit) && !f.endsWith("index.ts")).map(f => [f, names(text(f))])), where = new Map(); let twice = 0;
for (const [f, list] of own) for (const n of list) { if (kitNames.has(n)) { twice++; console.log("имя занято словарём:", n, relative(root, f)); } if (where.has(n)) { twice++; console.log("два хозяина у имени", n, relative(root, f), relative(root, where.get(n))); } where.set(n, f); }
const bare = src => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/.*$/gm, " ").replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\.\.\./g, " ");
const only = process.argv[2]; for (const f of own.keys()) {
  if (relative(root, f) !== only + ".ts") continue;
  const src = text(f).replace(/^import [^;]*;\n/gm, ""), body = bare(src), local = new Set([...body.matchAll(/\b(?:const|function|type|interface) (\w+)/g)].map(m => m[1])), destruct = [...body.matchAll(/\bconst \{([^}]*)\}/g)].flatMap(m => m[1].split(",").map(s => s.trim().split(/\s*:\s*/).pop()));
  destruct.forEach(n => local.add(n)); for (const m of body.matchAll(/\b(?:const|let) (\w+) =[^,;]*?(?=,)((?:, \w+ = )[^;]*)/g)) for (const x of m[2].matchAll(/, (\w+) = /g)) local.add(x[1]);
  const used = new Set([...body.matchAll(/(?<![.\w])([A-Za-z_]\w*)(?!\w|\s*:(?!:))/g)].map(m => m[1])), fromKit = [], other = new Map();
  for (const n of used) { if (local.has(n)) continue; if (kitNames.has(n)) fromKit.push(n); else if (where.has(n) && where.get(n) !== f) (other.get(where.get(n)) ?? other.set(where.get(n), []).get(where.get(n))).push(n); }
  const rel = t => { const r = relative(dirname(f), t).replace(/\\/g, "/").replace(/\.ts$/, ".js"); return r.startsWith(".") ? r : "./" + r; };
  const lines = [...(fromKit.length ? [`import { ${fromKit.sort().map(n => kitTypes.has(n) ? "type " + n : n).join(", ")} } from ${JSON.stringify(rel(join(kit, "index.ts")))};`] : []), ...[...other].map(([t, l]) => `import { ${l.sort().join(", ")} } from ${JSON.stringify(rel(t))};`)];
  const [first, ...rest] = src.split("\n"), next = (first.startsWith("//") ? [first, ...lines, ...rest] : [...lines, first, ...rest]).join("\n");
  if (next !== text(f)) writeFileSync(f, next);
}
if (twice) process.exit(1);
