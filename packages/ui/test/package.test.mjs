import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { packedName } from "../tools/art.mjs";
import { darkInLight, scoped } from "../tools/build.mjs";
import * as drawings from "../dist/drawings.js";

const root = resolve(import.meta.dirname, ".."), src = join(root, "src");
const read = path => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
const sources = readdirSync(src, { recursive: true }).map(name => name.replaceAll("\\", "/")).filter(name => /\.tsx?$/.test(name)).sort();
const table = sources.filter(name => name.startsWith("table/"));

test("компоненты не берут правила и хранилище, из Core приходят только имена", () => {
  const allowed = /^(?:\.\.?\/[\w./-]+|react|react-dom|@tabler\/icons-react|lucide-react|@garizs\/dnd-core\/(?:notation|damageTypes|slots))$/;
  for (const name of sources) {
    for (const [, words, from] of read("src/" + name).matchAll(/^(?:import|export)\s([^;]*?)\s*from\s"([^"]+)"/gm)) {
      if (/^type\b/.test(words)) assert.match(from, /^(?:\.\.?\/|react$|@garizs\/dnd-core\/)/, name + " " + from);
      else assert.match(from, allowed, name + " " + from);
    }
    assert.doesNotMatch(read("src/" + name), /import\.meta\.env|localStorage|zustand/, name);
  }
});

test("русские слова живут в labels.ts, у экранов ГМа и ТВ в table/labels", () => {
  for (const name of sources) if (!/^(?:table\/)?labels\.ts$|^table\/labels\/\w+\.ts$/.test(name)) {
    const code = read("src/" + name).replace(/\/\*[^]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
    // Rules of Russian word breaks are patterns, not captions.
    for (const [text] of code.matchAll(/"[^"\n]*"|`[^`]*`|>[^<>{}\n]+</g)) assert.doesNotMatch(text, /[А-Яа-яЁё]/, name + " " + text);
  }
});

test("экраны ГМа и ТВ собраны из кнопок, полей и окон библиотеки", () => {
  assert.ok(table.length);
  for (const name of table) {
    const code = read("src/" + name).replace(/\/\*[^]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
    for (const [, tag] of code.matchAll(/<(button|input|select|textarea|dialog)\b/g))
      assert.ok(tag === "input" && name === "table/controls.tsx", `${name} <${tag}>`);
    if (name !== "table/Sign.tsx") assert.doesNotMatch(code, /"@tabler\//, name);
  }
});

test("в условиях нет имён ресурсов, заклинаний и умений", () => {
  const ids = [...new Set(Object.keys(JSON.parse(read("src/registry/art-index.json"))).filter(key => /^(?:spell|resource|feature):/.test(key)).map(key => key.split(":")[1].split(/[#/]/)[0]))];
  assert.ok(ids.length > 1000);
  for (const name of sources) for (const [, id] of read("src/" + name).matchAll(/[!=]==\s*"([\w:-]+)"/g))
    assert.ok(!ids.includes(id) || !/-|^(?:ki|rage|ally)$/.test(id), name + " " + id);
});

test("у каждого рисунка реестра есть замок, адрес считается одинаково", () => {
  const index = JSON.parse(read("src/registry/art-index.json")), lock = JSON.parse(read("src/registry/bg3-lock.json"));
  const files = new Set(Object.values(index).filter(Boolean));
  assert.deepEqual([...files].filter(file => !lock[file]), []);
  assert.deepEqual(Object.keys(lock).filter(file => !files.has(file)), []);
  for (const [file, hash] of Object.entries(lock)) assert.equal(packedName(file, hash), drawings.packedName(file, hash));
  assert.equal(drawings.imageSource("item:dagger"), "assets/" + packedName(index["item:dagger"], lock[index["item:dagger"]]));
  drawings.setArtSource("/sheet/assets/");
  assert.match(drawings.imageSource("damage:fire"), /^\/sheet\/assets\/bg3-p2-[0-9a-f]{24}\.(png|webp)$/);
  drawings.setArtSource(name => name === "нет" ? name : undefined);
  assert.equal(drawings.imageSource("damage:fire"), undefined);
  for (const key of ["", "item:неизвестная вещь", "constructor", "https://example.com/a.png"]) assert.equal(drawings.fileForArt(key), undefined);
  // A build without drawings is fine for this test, a build that lost some of them is not.
  const packed = join(root, "dist/art");
  if (existsSync(packed)) assert.deepEqual(Object.entries(lock).map(entry => packedName(...entry)).filter(name => !existsSync(join(packed, name))), []);
});

test("стили чужой страницы не задеты, своей странице хватает одного файла", () => {
  const css = read("dist/styles.css").replace(/\/\*[^]*?\*\//g, "");
  // Bare tags may only be styled inside the library root.
  for (const [, list] of css.matchAll(/(?:^|[}{])\s*([^@{}%;]+?)\s*\{/g)) {
    if (/^(?:from|to|\d+%)/.test(list)) continue;
    for (const selector of list.split(/,(?![^(]*\))/).map(text => text.trim())) {
      assert.doesNotMatch(selector, /^(?:button|input|select|textarea|label|h[1-6]|p|b|small|svg|a|summary|details|header|footer|dialog|\*)(?:$|:|\s)/, selector);
    }
  }
  const names = text => new Set(text.match(/--[\w-]+(?=\s*:)/g));
  const tokens = read("src/styles/tokens.css"), all = names(tokens), local = names(css);
  const free = [...new Set(css.match(/var\(--[\w-]+(?=\s*\))/g).map(text => text.slice(4)))].filter(name => !all.has(name) && !local.has(name));
  // --notice-offset and similar values are set by the components themselves.
  assert.deepEqual(free, []);
  assert.match(scoped(tokens), /^\[data-ui\] \{$/m);
  assert.match(scoped(tokens), /^:root\[data-theme="dark"\] \[data-ui\] \{$/m);
  assert.doesNotMatch(scoped(tokens), /^:root[^ ]* \{$/m);
  // On a light page a dark one takes back every colour, and those counted from it.
  for (const value of ["--mobile-surface: #19222f", "--text: var(--mobile-ink)", "--bad: #ffa799", "--ui-hp: var(--mobile-action)"]) assert.ok(darkInLight(tokens).includes(value + ";"), value);
  for (const [, file] of css.matchAll(/url\("\.\/([^"]+)"\)/g)) assert.ok(existsSync(join(root, "dist", file)), file);
});

/** Rules of a style sheet, each with the conditions and rules it lies in. */
function rulesOf(css) {
  const found = [], open = [];
  let text = "";
  for (const char of css.replace(/\/\*[^]*?\*\//g, "")) {
    if (char === "{") { open.push({ head: text.trim(), own: "" }); text = ""; }
    else if (char === ";") { if (open.length) open.at(-1).own += text + ";"; text = ""; }
    else if (char === "}") {
      const { head, own } = open.pop();
      found.push({ head, own: own + text, inside: open.map(rule => rule.head) });
      text = "";
    } else text += char;
  }
  assert.equal(open.length, 0, "не закрыта скобка: " + open[0]?.head);
  return found;
}

test("table.css красит только свои классы, берёт цвета по имени и уважает «меньше движения»", () => {
  const css = read("dist/table.css"), rules = rulesOf(css);
  assert.ok(rules.length);
  const names = text => new Set(text.match(/--[\w-]+(?=\s*:)/g));
  const known = new Set([...names(read("src/styles/tokens.css")), ...names(css), "--c"]);
  for (const { head, own, inside } of rules) {
    const frames = inside.some(text => /^@(?:-webkit-)?keyframes\b/.test(text));
    // A rule nested in another one is limited by its parent.
    if (!head.startsWith("@") && !frames && inside.every(text => text.startsWith("@")))
      for (const selector of head.split(/,(?![^(]*\))/).map(text => text.trim())) {
        assert.doesNotMatch(selector, /^(?:[a-z][\w-]*|\*)(?:$|[:\s>+~])/, selector);
        assert.match(selector, /^\[data-table|^[^.]*\.tb-/, selector);
      }
    assert.doesNotMatch(own.replace(/url\(#[^)]*\)/g, ""), /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(/i, head);
    for (const [, name] of own.matchAll(/var\((--[\w-]+)\s*\)/g)) assert.ok(known.has(name), `${head}: ${name}`);
    const calm = [...inside, head].some(text => /prefers-reduced-motion\s*:\s*no-preference/.test(text));
    if (!frames && !calm) assert.doesNotMatch(own, /(?:^|;)\s*(?:-webkit-)?(?:animation|transition)(?:-[\w-]+)?\s*:/, head);
  }
});
