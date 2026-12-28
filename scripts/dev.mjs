import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const args = process.argv
  .slice(2)
  .filter((a) => a !== "--strictPort")
  .map((a) => (a === "--host" ? "--hostname" : a));
const dev = spawn(
  process.execPath,
  [createRequire(import.meta.url).resolve("next/dist/bin/next"), "dev", "--webpack", ...args],
  { stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => dev.kill(signal));
dev.on("exit", (c) => (process.exitCode = c || 0));
