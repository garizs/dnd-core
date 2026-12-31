// Everything the package adds to the compiled TypeScript: one style sheet per kind of
// page, the fonts and the drawings.
//
//   node tools/build.mjs            the whole package
//   node tools/build.mjs --no-art   without drawings: enough for types and tests
//   node tools/build.mjs --out dir  code and style sheets in a folder of their own, dist stays as it is
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { packArt } from "./art.mjs";

const root = resolve(import.meta.dirname, "..");
const out = join(root, "dist"), art = join(out, "art");
const read = path => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
const modules = createRequire(join(root, "package.json"));

/** The same tokens for a part of a page: ":root[…] {" becomes ":root[…] [data-ui] {". */
export function scoped(tokens) {
  return tokens.replace(/^:root(.*?) \{$/gm, (_, theme) => theme ? `:root${theme} [data-ui] {` : "[data-ui] {");
}

/** A page that stands on a dark picture is dark in a light sheet too. Inside [data-tone="dark"] everything in
 * which the themes differ, and whatever counts from it, gets the value of the dark one back. */
export function darkInLight(tokens) {
  const block = theme => {
    const body = tokens.replace(/\/\*[^]*?\*\//g, "").split(`:root${theme} {`)[1]?.split("}")[0];
    if (!body) throw Error(`В tokens.css нет блока :root${theme}`);
    return Array.from(body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g), ([, name, value]) => [name, value.trim()]);
  };
  const themes = ['[data-theme="dark"]', '[data-theme="dark"]:not([data-tinted])'];
  const differ = new Set([...themes, '[data-theme="light"]'].flatMap(block).map(([name]) => name));
  const rows = [...new Map(["", ...themes].flatMap(block))].filter(([name, value]) => differ.has(name) || value.includes("var("));
  return `:root[data-theme="light"] :is([data-tone="dark"], [data-tone="dark"] [data-ui]) {\n  ${rows.map(row => row.join(": ")).join("; ")};\n}\n`;
}

// Screens of the game master, the preparation and the television. Phones never load them.
const tableParts = ["root", "base", "queue", "turn", "edit", "prep", "mob", "tv"];

/** Text of the style sheets as they are written to dist, and the font rules on their own. */
export function styleSheets() {
  // Components first and base rules last, in the order the sheet has always loaded them.
  const parts = ["button", "fields", "art", "cost", "dice", "stat-score", "rows", "sheet", "damage-type", "mechanics", "status-group",
    "roll", "feature-tile", "row-choice", "geometry", "disclosure", "outcomes", "item-controls", "damage-preview",
    "face", "arc", "field", "dice-entry", "aim", "study", "moments", "play-battle", "play-upright"];
  const files = names => names.map(name => name + ".css");
  const check = (folder, known) => {
    for (const file of readdirSync(join(root, folder))) if (!known.includes(file)) throw Error(`Нет в списке сборки: ${folder}/${file}`);
  };
  check("src/styles", [...files([...parts, "fonts", "tokens", "base"]), "table"]);
  check("src/styles/table", files(tableParts));
  const css = name => `/* ${name} */\n` + read(`src/styles/${name}.css`).trim() + "\n";

  const components = parts.map(css).join("\n"), rules = css("base"), fonts = css("fonts"), tokens = css("tokens");
  if (/^:root[^{]*,/m.test(tokens)) throw Error("В tokens.css у каждого блока один селектор :root");
  const tone = darkInLight(tokens);
  return {
    components, fonts,
    base: [fonts, tokens, tone, rules].join("\n"),
    styles: [fonts, scoped(tokens), tone, components, rules].join("\n"),
    table: tableParts.map(name => css("table/" + name)).join("\n"),
  };
}

function compile(folder, strict) {
  const tsc = join(dirname(modules.resolve("typescript/package.json")), "bin/tsc");
  try {
    execFileSync(process.execPath, [tsc, "-p", "tsconfig.json", "--outDir", folder], { cwd: root, stdio: "inherit" });
  } catch (error) {
    // A separate copy is built while other areas are still being written: their errors are shown, not fatal.
    if (strict || error.status == null) throw error;
    console.log("Есть ошибки типов, собрано как есть");
  }
}

async function build() {
  const { values } = parseArgs({ options: { out: { type: "string" }, "no-art": { type: "boolean" } } });
  const folder = values.out ? resolve(values.out) : out;
  mkdirSync(folder, { recursive: true });
  // Drawings are large and never change under their names, so they survive a rebuild.
  if (!values.out) for (const name of readdirSync(out)) if (name !== "art") rmSync(join(out, name), { recursive: true });
  compile(folder, !values.out);

  const { components, base, styles, fonts, table } = styleSheets();
  writeFileSync(join(folder, "components.css"), components);
  writeFileSync(join(folder, "base.css"), base);
  writeFileSync(join(folder, "styles.css"), styles);
  writeFileSync(join(folder, "table.css"), table);
  if (values.out) return;

  mkdirSync(join(out, "fonts"));
  for (const [, family, file] of fonts.matchAll(/url\("\.\/fonts\/((\w+)-[\w-]+\.woff2)"\)/g).map(m => [m[0], m[2], m[1]])) {
    const from = dirname(modules.resolve(`@fontsource-variable/${family}/package.json`));
    cpSync(join(from, "files", file), join(out, "fonts", file));
    cpSync(join(from, "LICENSE"), join(out, "fonts", family + "-LICENSE.txt"));
  }

  if (values["no-art"]) { if (!existsSync(art)) console.log("Собрано без рисунков"); }
  else console.log("Рисунков", await packArt(art));
}

if (import.meta.main) await build();
