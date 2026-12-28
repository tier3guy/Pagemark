import test from "node:test";
import assert from "node:assert/strict";
import { clean } from "../src/lib/engine";
import { readProgress, writeProgress } from "../src/server/database";
test("SQLite isolates account rows and rejects stale writes", () => {
  process.env.PAGEMARK_SQLITE_PATH = ":memory:";
  assert.equal(writeProgress("one", 0, clean).changes, 1);
  assert.equal(readProgress("one")?.revision, 1);
  assert.equal(readProgress("two"), undefined);
  assert.equal(writeProgress("one", 0, clean).changes, 0);
  assert.equal(writeProgress("one", 1, { ...clean, large: true }).changes, 1);
  assert.equal(writeProgress("one", 1, clean).changes, 0);
  assert.equal(JSON.parse(String(readProgress("one")!.data)).large, true);
});
