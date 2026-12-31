// Немые поля. Запись задаёт поле, событие, поправку или запрет, а движок их не читает: умение выглядит описанным, а часть его не действует.
// Смотрим на обращения к объявленным в словаре полям через TypeScript, а не на совпадение слова: такое же имя в другом месте не считается.
// node dnd-core/tools/skills/fields.mjs — весь список. Из check.mjs — только то, чего нет в silent.json с причиной.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { API } from "typescript/unstable/sync";
import * as ast from "typescript/unstable/ast";
const core = fileURLToPath(new URL("../../", import.meta.url)), kit = core + "src/skills/kit/";
/** По этим словам записи отличают один вид объекта от другого. */
const words = ["do", "m", "c", "if", "a", "n", "s", "check", "kind"];
/** Сведения о записи для людей и листа, не правило боя. */
const about = new Set(["source", "name", "id", "from", "gives", "words", "use"]);
const text = name => name?.text;
export function reads() {
  const api = new API({ cwd: core });
  try {
    const project = api.updateSnapshot({ openProjects: [core + "tsconfig.json"] }).getProjects()[0], { program, checker } = project;
    const fields = new Map(), used = new Set(), said = new Set(), fired = new Set(), names = [], pulls = [], loose = new Set();
    const place = (path, node) => path.toLowerCase() + ":" + node.pos;
    const label = type => ast.isParenthesizedTypeNode(type) ? label(type.type) : ast.isUnionTypeNode(type) ? type.types.flatMap(label) :
      ast.isLiteralTypeNode(type) && ast.isStringLiteral(type.literal) ? [type.literal.text] : [];
    const declare = (node, file) => {
      if (ast.isInterfaceDeclaration(node) || ast.isTypeLiteralNode(node)) {
        const own = node.members.filter(m => ast.isPropertySignatureDeclaration(m) && text(m.name));
        const tags = own.flatMap(m => words.includes(m.name.text) && m.type ? label(m.type).map(v => m.name.text + ":" + v) : []);
        // «Form extends Thing<"form">»: вид назван в предке.
        for (const h of node.heritageClauses ?? []) for (const t of h.types) for (const x of t.typeArguments ?? []) tags.push(...label(x).map(v => "kind:" + v));
        for (const m of own) fields.set(m.name.text, [...fields.get(m.name.text) ?? [], { tags, at: place(file.fileName, m) }]);
      }
      node.forEachChild(x => declare(x, file));
    };
    const strings = node => {
      if (ast.isStringLiteral(node)) fired.add(node.text);
      else if (ast.isConditionalExpression(node)) { strings(node.whenTrue); strings(node.whenFalse); }
      else if (ast.isParenthesizedExpression(node)) strings(node.expression);
    };
    const look = node => {
      if (ast.isPropertyAccessExpression(node)) names.push(node.name);
      else if (ast.isElementAccessExpression(node) && ast.isStringLiteral(node.argumentExpression)) pulls.push([node.expression, node.argumentExpression.text]);
      // «lets[how]»: ключ назван переменной, значит читают любой из них.
      else if (ast.isElementAccessExpression(node)) pulls.push([node.expression]);
      else if (ast.isBindingElement(node) && ast.isObjectBindingPattern(node.parent) && !node.dotDotDotToken) pulls.push([node.parent, text(node.propertyName ?? node.name)]);
      else if (ast.isBinaryExpression(node) && node.operatorToken.kind === ast.SyntaxKind.InKeyword && ast.isStringLiteral(node.left)) pulls.push([node.right, node.left.text]);
      if (ast.isStringLiteral(node)) said.add(node.text);
      if (ast.isCallExpression(node) && ["fire", "signal"].includes(text(node.expression))) node.arguments.forEach(strings);
      if (ast.isPropertyAssignment(node) && text(node.name) === "at") strings(node.initializer);
      node.forEachChild(look);
    };
    for (const name of program.getSourceFileNames()) {
      if (!name.startsWith(core + "src/") || name.endsWith("heroData.ts")) continue;
      const file = program.getSourceFile(name);
      if (name.startsWith(kit)) declare(file, file); else if (!name.startsWith(core + "src/skills/")) look(file);
    }
    const touch = symbol => { for (const d of symbol?.declarations ?? []) {
      if (d.path.includes("/skills/kit/")) used.add(place(d.path, d.resolve(project)));
      // Шаг нашли по сохранённому пути, нужное из него описано на месте: «as { ends?, lasts? }».
      else if (d.path.includes("/src/engine/")) for (let n = d.resolve(project); n; n = n.parent) if (ast.isAsExpression(n)) { loose.add(symbol.name); break; } else if (ast.isObjectLiteralExpression(n) || ast.isBlock(n)) break;
    } };
    checker.getSymbolAtLocation(names).forEach(touch);
    checker.getTypeAtLocation(pulls.map(p => p[0])).forEach((type, i) => { if (type) for (const t of type.getTypes?.() ?? [type]) pulls[i][1] ? touch(checker.getPropertyOfType(t, pulls[i][1])) : checker.getPropertiesOfType(t).forEach(touch); });
    return { fields, used, said, fired, loose };
  } finally { api.close(); }
}
/** Ключ → кто задаёт. Ключ «do:move.missPercent» — поле, «событие:night», «m:lifted» — слово целиком. */
export function silent(records, { fields, used, said, fired, loose }) {
  const out = new Map(), seen = new Set();
  const add = (key, owner) => out.set(key, (out.get(key) ?? new Set()).add(owner));
  const walk = (v, owner) => {
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v)) return v.forEach(x => walk(x, owner));
    const tags = words.filter(w => typeof v[w] === "string").map(w => w + ":" + v[w]);
    if (v.kind === "event" && !fired.has(v.at)) add("событие:" + v.at, owner);
    if (typeof v.m === "string" && !said.has(v.m)) add("m:" + v.m, owner);
    if (v.m === "ban") for (const w of [v.what].flat()) if (typeof w === "string" && !said.has(w)) add("ban:" + w, owner);
    for (const [key, value] of Object.entries(v)) {
      if (value === undefined || about.has(key)) continue;
      const all = !words.includes(key) && !loose.has(key) && fields.get(key);
      if (all) {
        const own = all.filter(f => f.tags.some(t => tags.includes(t))), wide = own.length ? own : all.filter(f => !f.tags.length);
        if (wide.length && !wide.some(f => used.has(f.at))) add((own.length ? own[0].tags.find(t => tags.includes(t)) + "." : "") + key, owner);
      }
      walk(value, owner);
    }
  };
  for (const { name, value } of records) walk(value, name);
  return out;
}
export async function all() {
  const out = [];
  for (const dir of ["heroes", "spells", "mobs"]) for (const f of readdirSync(core + "src/skills/" + dir)) if (f.endsWith(".ts"))
    for (const [name, value] of Object.entries(await import(new URL(`../../src/skills/${dir}/${f}`, import.meta.url).href))) if (value && typeof value === "object" && !Array.isArray(value)) out.push({ name: value.id ?? name, value });
  // Сначала сами умения: общий кусок записан на того, кто его действительно использует.
  return out.sort((a, b) => ["skill", "spell"].includes(b.value.kind) - ["skill", "spell"].includes(a.value.kind));
}
/** Список закрытого: ключ → причина. Уходит из записей или начинает действовать — строка больше не нужна. */
export const reasons = () => JSON.parse(readFileSync(new URL("silent.json", import.meta.url), "utf8"));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await import("./loader.mjs");
  for (const [key, owners] of [...silent(await all(), reads())].sort()) console.log(key, "—", [...owners].slice(0, 6).join(", ") + (owners.size > 6 ? " и ещё " + (owners.size - 6) : ""));
}
