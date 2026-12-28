import { join, dirname } from "node:path";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { Profile } from "../lib/engine";
let connection: DatabaseSync | undefined;
function database() {
  if (connection) return connection;
  const path =
    process.env.PAGEMARK_SQLITE_PATH || join(process.cwd(), ".local", "progress.sqlite");
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS profiles (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL)",
  );
  connection = db;
  return db;
}

export function readProgress(user: string) {
  return database().prepare("SELECT data,revision FROM profiles WHERE owner=?").get(user);
}
export function writeProgress(owner: string, revision: number, data: Profile) {
  const db = database(),
    body = JSON.stringify(data);
  const result =
    revision === 0
      ? db
          .prepare("INSERT OR IGNORE INTO profiles(owner,revision,data) VALUES(?,1,?)")
          .run(owner, body)
      : db
          .prepare("UPDATE profiles SET revision=revision+1,data=? WHERE owner=? AND revision=?")
          .run(body, owner, revision);
  return result;
}
