import env from "@next/env";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readdirSync, statSync, createReadStream } from "node:fs";
env.loadEnvConfig(process.cwd());
if (process.env.NEXT_PUBLIC_CLERK_ENABLED === "true") {
  const next = spawn(
    process.execPath,
    [
      createRequire(import.meta.url).resolve("next/dist/bin/next"),
      "start",
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => next.kill(signal));
  next.on("exit", (code) => (process.exitCode = code || 0));
} else {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css",
    ".js": "text/javascript",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
  };
  const paths = new Map();
  function collect(root, url) {
    for (const e of readdirSync(root, { withFileTypes: true })) {
      const file = path.join(root, e.name),
        key = url + "/" + e.name;
      if (e.isDirectory()) collect(file, key);
      if (e.isFile()) paths.set(key, file);
    }
  }
  collect("out", "");
  const flag = process.argv.indexOf("-p"),
    port = Number((flag !== -1 ? process.argv[flag + 1] : process.env.PORT) || 3000);
  createServer((req, res) => {
    const route = req.url.split("?")[0];
    const file = paths.get(route === "/" ? "/index.html" : route);
    if (!file) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Content-Length": statSync(file).size,
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  }).listen(port, () => console.log("Pagemark on port", port));
}
