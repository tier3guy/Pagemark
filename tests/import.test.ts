import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bookQuestions,
  byMode,
  yearOf,
  byYear,
  testPool,
  schedule,
  challenge,
  Q,
  T,
  begin,
  mock,
  schema,
  clean,
  grade,
} from "../src/lib/engine";
test("Every scored book item resolves to four choices, its source and a gradeable answer", () => {
  let last = -1,
    chunk: Record<string, any> = {};
  assert.equal(bookQuestions.length, 21525);
  assert.equal(bookQuestions.filter((q) => q.ocr).length, 3025);
  assert.equal(new Set(bookQuestions.map((q) => q.id)).size, bookQuestions.length);
  for (const q of bookQuestions) {
    if (q.part !== last) {
      last = q.part!;
      chunk = JSON.parse(readFileSync("public/qbank/" + last + ".json", "utf-8"));
    }
    const item = chunk[q.id];
    assert.ok(T[q.tid] && item?.locations?.length && item.answer, q.id);
    assert.equal(Object.keys(item.options).length, 4);
    assert.ok(!item.visual || item.image, q.id);
    assert.ok(item.visual || item.text, q.id);
    assert.equal(item.options[q.key], item.answer);
    assert.ok(grade(q, q.key));
  }
});
test("Full mocks draw 25 per subject without OCR entries or repeated IDs", () => {
  const ids = schedule(testPool(mock, [], new Set()), mock);
  assert.equal(ids.length, 100);
  assert.equal(new Set(ids).size, 100);
  for (const sid of ["QA", "GI", "EN", "GA"])
    assert.equal(ids.filter((id) => Q[id].sid === sid).length, 25);
  for (const id of ids) assert.ok(!Q[id].ocr && Object.keys(Q[id].options!).length === 4);
  assert.ok(schema.parse({ ...clean, active: begin(ids, "test", mock) }));
  assert.deepEqual(challenge("2026-12-28"), challenge("2026-12-28"));
});
test("Year selections exclude missing dates and other exams, ordered by real dates", () => {
  assert.deepEqual(byYear(true), ["2025", "2024", "2023", "2022", "2021", "2020", "2019"]);
  for (const y of byYear(true)) {
    const c = { ...byMode("year"), year: y, sort: "new" as const };
    const bank = testPool(c, [], new Set());
    assert.ok(bank.length && bank.every((q) => q.cgl && yearOf(q) === y));
    const ids = schedule(bank, c);
    assert.ok(ids.every((id, i) => !i || Q[id].stamp! <= Q[ids[i - 1]].stamp!));
  }
});
test("Chapter, year, bookmark and unseen filters compose", () => {
  const t = Q["MA-17-0072"];
  const c = { ...byMode("topics"), selected: [t.tid], year: "2025", savedOnly: true };
  assert.deepEqual(testPool(c, [], new Set(), [t.id, "RE-01-0001"]), [t]);
  assert.deepEqual(testPool({ ...c, unseen: true }, [], new Set([t.id]), [t.id]), []);
});
