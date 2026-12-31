// Tests of one area of src/table without touching dist, which other work may be using.
//
//   node tools/table-test.mjs queue   builds node_modules/.table-queue, runs test/table-queue.test.mjs
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, ".."), area = process.argv[2] ?? "";
const file = `test/table-${area}.test.mjs`, folder = "node_modules/.table-" + area;
if (!/^[a-z]+$/.test(area) || !existsSync(join(root, file))) {
  console.error("Нет тестов области: " + file);
  process.exit(1);
}

function run(args, env) {
  const { status, error } = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (error) throw error;
  if (status) process.exit(status);
}

// A module removed from src must not survive in the copy.
rmSync(join(root, folder), { recursive: true, force: true });
run(["tools/build.mjs", "--out", folder]);
run(["--import", "./test/core.mjs", "--test", file], { UI_DIST: join(root, folder) });
