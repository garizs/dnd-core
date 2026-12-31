// Один запуск на всю книгу или на выбранную группу.
// В stdout при --jsonl попадают только ключи и свидетельства, без снимков и текста книги.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { exercise } from "./exercise.mjs";
import { pursue } from "./pursue.mjs";
import { bindings, entries, issues, records, roots } from "./owners.mjs";
import { nodes, rows, plans } from "./paths.mjs";
import { jobs, problems, withoutParts } from "./schedule.mjs";
import { compareEntry } from "./numbers.mjs";

const here = name => new URL(name, import.meta.url), json = name => JSON.parse(readFileSync(here(name), "utf8"));
// Зерно постановки, при котором часть сработала. Находит --seek, обход повторяет её точно.
const seeds = json("seeds.json");
// Что обход не разыгрывает, и почему. Причина одна на группу. Сработавшая часть обязана уйти из списка.
const explained = new Map(json("explained.json").flatMap(g => g.keys.map(key => [key, g])));
const count = (t, k, n = 1) => { t[k] = (t[k] ?? 0) + n; };
const successful = result => !["error", "missing", "explained"].includes(result.status);
/** Постановка от цели: сначала известное зерно, затем поиск. */
function seek(job, tries) {
  const known = seeds[job.key], list = [...known === undefined ? [] : [known], ...Array.from({ length: tries }, (_, i) => i)];
  for (const seed of new Set(list)) {
    const result = pursue(job, seed);
    if (successful(result)) { seeds[job.key] = seed; return { seed, ...result }; }
  }
}
export function trial(job, variants = 3, tries = job.key in seeds ? 6 : 0) {
  const reasons = [];
  for (let variant = 0; variant < variants; ++variant) {
    try {
      const result = exercise(job, variant);
      if (successful(result)) return { key: job.key, variant, ...result };
      reasons.push(result.reason);
    } catch (e) {
      return { key: job.key, variant, status: "error", reason: String(e.message ?? e).split("\n")[0],
        stack: e.stack?.split("\n").filter(s => s.trim().startsWith("at ")).slice(0, 5) };
    }
  }
  try {
    const found = tries && seek(job, tries);
    if (found) return { key: job.key, ...found };
  } catch (e) {
    return { key: job.key, status: "error", reason: String(e.message ?? e).split("\n")[0],
      stack: e.stack?.split("\n").filter(s => s.trim().startsWith("at ")).slice(0, 5) };
  }
  const why = explained.get(job.key);
  if (why) return { key: job.key, status: "explained", reason: why.reason };
  return { key: job.key, status: "missing", reasons: [...new Set(reasons)] };
}

export function walk({ only, group, retry, variants = 3, tries, report = () => {}, progress = () => {} } = {}) {
  const failed = retry && new Set(readFileSync(retry, "utf8").trim().split("\n")
    .map(line => JSON.parse(line)).filter(t => t.key && !successful(t)).map(t => t.key));
  const chosen = [...jobs, ...withoutParts].filter(j => (!failed || failed.has(j.key)) && (!only || j.key.includes(only)) &&
    (!group || rows.get(j.plan)?.groups.includes(group)));
  assert.ok(chosen.length, "Нет заданий для такого отбора");
  const covered = new Set(), requested = new Set(), found = new Set(), seen = new Set();
  const totals = { records: records.length, entries: roots.length, parts: plans.length, jobs: chosen.length,
    status: {}, proof: { actions: 0, refusal: 0, prices: 0, terms: 0, checks: 0, rolls: {} }, facts: {}, questions: {},
    explained: {}, sources: { records: 0, explained: 0 }, gaps: [], errors: [] };
  if (!only && !group && !retry) {
    totals.gaps.push(...issues, ...problems);
    for (const e of entries) {
      const r = bindings.get(e);
      if (!r || ["mobText", "sheetOnly", "spellCard", "card"].includes(r.maker)) continue;
      const result = compareEntry(e);
      ++totals.sources.records;
      if (result.warnings.length) {
        if (result.resolved) ++totals.sources.explained;
        else totals.errors.push({ key: result.name, reason: result.warnings.join(", ") });
      }
    }
  }
  let index = 0;
  for (const job of chosen) {
    const key = job.plan ?? job.ref;
    const owner = rows.get(job.plan)?.owner.ref ?? job.ref;
    if (owner) seen.add(owner);
    requested.add(key);
    const row = trial(job, variants, tries);
    report(row);
    count(totals.status, row.status);
    if (row.status === "explained") count(totals.explained, row.reason);
    if (successful(row) && explained.has(job.key)) totals.errors.push({ key: job.key, reason: "Объяснение устарело: часть сработала" });
    if (successful(row)) {
      covered.add(key);
      if (owner) found.add(owner);
    } else if (row.status === "error") totals.errors.push(row);
    else if (row.status === "missing") totals.gaps.push(row);
    for (const key of new Set(row.facts ?? [])) count(totals.facts, key);
    for (const key of row.questions ?? []) count(totals.questions, key);
    for (const proof of row.proofs ?? []) {
      ++totals.proof.actions;
      for (const key of ["prices", "terms", "checks", "refusal"]) totals.proof[key] += proof[key];
      for (const r of proof.rolls) count(totals.proof.rolls, r.via);
    }
    progress(++index, totals);
  }
  totals.missing = [...requested].filter(k => !covered.has(k));
  totals.unreached = [...seen].filter(k => !found.has(k));
  if (!only && !group && !retry) {
    for (const root of roots) if (!seen.has(root.ref)) totals.gaps.push({ key: root.ref, reason: "Нет задания" });
    for (const key of nodes.keys()) if (!requested.has(key)) totals.gaps.push({ key, reason: "Нет обстановки" });
  }
  totals.covered = covered.size;
  totals.requested = requested.size;
  totals.reached = found.size;
  return totals;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    retry: { type: "string" }, only: { type: "string" }, group: { type: "string" }, variants: { type: "string" }, seek: { type: "string" }, jsonl: { type: "boolean" },
  } });
  const variants = Number(values.variants ?? 3);
  assert.ok(Number.isSafeInteger(variants) && variants >= 1, "Нужен положительный размер выборки");
  const tries = values.seek === undefined ? undefined : Number(values.seek);
  const totals = walk({ tries, only: values.only, retry: values.retry, group: values.group, variants,
    report: row => { if (values.jsonl) console.log(JSON.stringify(row)); },
    progress: (n, s) => { if (!(n % 500)) console.error(n + "/" + s.jobs, s.status); },
  });
  if (values.jsonl) console.log(JSON.stringify({ totals }));
  else {
    const { facts, gaps, errors, missing, unreached, ...summary } = totals;
    console.log(JSON.stringify(summary, null, 2));
    for (const gap of gaps) console.log("Пробел", gap.key ?? gap.ref, gap.reason ?? gap.reasons.join(", "));
    for (const error of errors) console.error("Ошибка", error.key, error.reason, error.stack ?? "");
    console.log("Без исполнения", missing.length, "заданий", gaps.length, "ошибок", errors.length);
  }
  if (tries) writeFileSync(here("seeds.json"), JSON.stringify(Object.fromEntries(Object.entries(seeds).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + "\n");
  if (totals.errors.length || totals.gaps.length) process.exitCode = 1;
}
