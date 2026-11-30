// Plan P 測試站（多人、端對端加密）。跟 Peiya 自己那份共用同一份程式（public/、functions/、lib/），
// 但用 planp/wrangler.toml（另一個資料庫、MODE=multi）。
// wrangler 會用 git 專案最上層的 wrangler.toml，所以先把程式複製到 repo 外面的暫存資料夾再從那裡跑。
//   本機測試站：node planp/dev.mjs          （.claude/launch.json 的 planp，http://localhost:8789）
//   部署：      node planp/dev.mjs deploy
//   正式資料庫建表：node planp/dev.mjs migrate
import { execFileSync, spawn } from "node:child_process";
import { cpSync, rmSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "..");
const site = join(tmpdir(), "planp-site"), state = join(here, ".wrangler", "state");
const cmd = process.argv[2] || "dev";
if (cmd !== "sync") rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
for (const d of ["public", "functions", "lib"]) cpSync(join(root, d), join(site, d), { recursive: true });
cpSync(join(here, "migrations"), join(site, "migrations"), { recursive: true });
cpSync(join(here, "wrangler.toml"), join(site, "wrangler.toml"));
if (cmd === "dev" && existsSync(join(here, ".dev.vars"))) cpSync(join(here, ".dev.vars"), join(site, ".dev.vars"));
const W = join(root, "node_modules/wrangler/bin/wrangler.js");
const run = args => execFileSync(process.execPath, [W, ...args], { cwd: site, stdio: "inherit" });
if (cmd === "dev") {
  run(["d1", "migrations", "apply", "planp", "--local", "--persist-to", state]);
  spawn(process.execPath, [W, "pages", "dev", "--port", "8789", "--ip", "127.0.0.1", "--persist-to", state], { cwd: site, stdio: "inherit" });
} else if (cmd === "sync") {
  // 只更新暫存資料夾裡的程式（本機測試站開著時，改完前端用這個）
} else if (cmd === "deploy") run(["pages", "deploy", "--project-name", "planp", "--branch", "main", "--commit-dirty=true"]);
else if (cmd === "migrate") run(["d1", "migrations", "apply", "planp", "--remote"]);
