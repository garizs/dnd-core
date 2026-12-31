// The drawings of the game are not in Git. The registry names them, the lock holds the hash
// of every original, and this script brings the files: from a cache on this computer first,
// then from the network. A file with another hash is never used.
//
//   node tools/art.mjs           check that every locked file can be found, download what is missing
//   node tools/art.mjs --lock    after a change of the registry: add new files to the lock, drop unused ones
//
//   DND_ART_CACHE   folder with originals downloaded earlier
//   DND_SHEET_ART   folder with the pictures made for the sheet, sheet-*.webp
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import sharp from "sharp";

const root = resolve(import.meta.dirname, ".."), core = resolve(root, "../..");
const json = path => JSON.parse(readFileSync(path, "utf8"));
const registry = name => join(root, "src/registry", name + ".json");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const extension = file => file.slice(file.lastIndexOf("."));
const cacheName = (file, hash) => "bg3-" + hash.slice(0, 24) + extension(file);
/** The address in the package. The same rule is in src/drawings.ts, a test compares them. */
export const packedName = (file, hash) => "bg3-p2-" + hash.slice(0, 24) + extension(file);

/** The main checkout behind a git worktree: a fresh one should not download everything again. */
function main(repo) {
  try { return /^gitdir: (.+)[\\/]\.git[\\/]worktrees[\\/]/.exec(readFileSync(join(repo, ".git"), "utf8"))?.[1]; }
  catch { return undefined; } // The main checkout has a folder here, not a file.
}
/** Checkouts of the sheet next to this one. */
const sheets = [core, main(core)].filter(Boolean).map(repo => resolve(repo, "../dnd-sheet"));
const own = join(root, ".art-cache");
const caches = [process.env.DND_ART_CACHE, ...sheets.map(path => join(path, ".bg3-cache"))].filter(path => path && existsSync(path));
const pictures = [process.env.DND_SHEET_ART, ...sheets.map(path => join(path, "src/assets/mobile-art"))].filter(path => path && existsSync(path));

// Pictures made for the sheet live in its public repository. The hash protects from any later change.
const isOwn = file => /^sheet-(item|beast)-[a-z0-9-]+\.webp$/.test(file);
const sheetURL = file => "https://raw.githubusercontent.com/garizs/dnd-sheet/6adf220/src/assets/mobile-art/" + file;
export function sourceURL(file) {
  if (isOwn(file)) return sheetURL(file);
  if (!/^[^/\\\x00-\x1f]+\.(png|webp)$/.test(file) || file.startsWith("sheet-")) throw Error("Неизвестный тип рисунка " + file);
  // MediaWiki uses the first two characters of the name hash as a directory.
  const hash = createHash("md5").update(file).digest("hex");
  return "https://bg3.wiki/w/images/" + hash[0] + "/" + hash.slice(0, 2) + "/" + encodeURIComponent(file);
}

async function download(file, expected) {
  let failure;
  for (let i = 0; i < 4; i++) {
    try {
      const response = await fetch(sourceURL(file), {
        signal: AbortSignal.timeout(25000), redirect: "error",
        headers: { "User-Agent": "dnd-ui/1.0 (https://github.com/garizs/dnd-core)" },
      });
      if (response.status === 429 || response.status === 503) await delay(Math.min(90000, 1000 * (Number(response.headers.get("retry-after")) || (4 << i))));
      if (!response.ok) throw Error("HTTP " + response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      const valid = file.endsWith(".png") ? bytes.toString("hex", 0, 8) === "89504e470d0a1a0a"
        : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
      if (!valid || bytes.length > 8 * 1024 * 1024) throw Error("Повреждённый рисунок");
      if (expected && digest(bytes) !== expected) throw Error("Источник изменился");
      const path = join(own, cacheName(file, digest(bytes))), temp = path + "." + process.pid + ".tmp";
      await mkdir(own, { recursive: true });
      await writeFile(temp, bytes);
      await rename(temp, path);
      return bytes;
    } catch (error) {
      failure = error;
      if (/HTTP 40[134]|Источник изменился/.test(error.message)) break;
      if (i < 3) await delay(500 * 2 ** i);
    }
  }
  throw Error(file + " — " + failure.message);
}

/** The checked original. Without a known hash only the network or the sheet can give a new file. */
export async function original(file, expected) {
  const places = isOwn(file) ? pictures.map(path => join(path, file)) : [];
  if (expected) places.push(...[own, ...caches].map(path => join(path, cacheName(file, expected))));
  for (const path of places) {
    const bytes = await readFile(path).catch(() => null);
    if (bytes && (!expected || digest(bytes) === expected)) return bytes;
  }
  return download(file, expected);
}

// The sheet was drawn with these files, so they keep their size.
const originals = new Set(json(join(import.meta.dirname, "original-size.json")));
async function prepare(file, bytes) {
  if (originals.has(file)) return bytes;
  const image = sharp(bytes), { width, height } = await image.metadata();
  // Leave small sources untouched. The largest header uses 78 CSS pixels.
  if (Math.max(width, height) <= 156) return bytes;
  const scaled = image.resize(156, 156, { fit: "inside" });
  return file.endsWith(".webp") ? scaled.webp({ lossless: true }).toBuffer() : scaled.png({ compressionLevel: 8 }).toBuffer();
}

async function each(entries, work, lanes = 4) {
  const queue = entries.values(), errors = [];
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (const entry of queue) try { await work(entry); } catch (error) { errors.push(error.message); }
  }));
  if (errors.length) throw Error("Не хватает рисунков: " + errors.length + "\n" + errors.slice(0, 20).join("\n"));
}

/** Fill the folder of the package. A file already there has the hash in its name and is left alone. */
export async function packArt(folder) {
  const lock = Object.entries(json(registry("bg3-lock"))), wanted = new Map(lock.map(([file, hash]) => [packedName(file, hash), [file, hash]]));
  await mkdir(folder, { recursive: true });
  const present = new Set(readdirSync(folder));
  for (const name of present) if (!wanted.has(name)) rmSync(join(folder, name));
  await each([...wanted].filter(([name]) => !present.has(name)), async ([name, [file, hash]]) => {
    const temp = join(folder, name + "." + process.pid + ".tmp");
    await writeFile(temp, await prepare(file, await original(file, hash)));
    await rename(temp, join(folder, name));
  });
  return wanted.size;
}

if (import.meta.main) {
  const index = json(registry("art-index")), old = json(registry("bg3-lock"));
  const files = [...new Set(Object.values(index).filter(Boolean))].sort(), found = {};
  const extra = Object.keys(old).filter(file => !files.includes(file)), added = files.filter(file => !old[file]);
  if (!process.argv.includes("--lock") && (extra.length || added.length)) {
    throw Error(`Замок отстал от реестра: новых ${added.length}, лишних ${extra.length}. Проверьте рисунки и запустите с --lock`);
  }
  await each(files, async file => { found[file] = digest(await original(file, old[file])); });
  if (process.argv.includes("--lock")) {
    await writeFile(registry("bg3-lock"), JSON.stringify(Object.fromEntries(files.map(file => [file, found[file]])), null, 2) + "\n");
  }
  console.log({ files: files.length, added, extra });
}
