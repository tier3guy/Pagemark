import test from "node:test";
import assert from "node:assert/strict";
import {
  Q,
  T,
  S,
  clean,
  begin,
  questions,
  day,
  daily,
  topics,
  sample,
  schema,
  empty,
  initial,
  order,
  refs,
  pool,
  summary,
  progress,
  remaining,
  grade,
  status,
  playable,
} from "../src/lib/engine";
test("every imported key grades correctly and maps back to an attributed topic", () => {
  assert.equal(
    questions.length,
    process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true" ? 1038 : 1072,
  );
  assert.equal(topics.length, 334);
  assert.equal(Object.keys(refs).length, 646);
  assert.equal(new Set(playable.flatMap((t) => t.ids)).size, questions.length);
  for (const q of questions) {
    assert.ok(T[q.tid].ids.includes(q.id));
    assert.ok(S[q.sid] && refs[q.rid] && q.explanation);
    assert.equal(grade(q, q.key), true, q.text);
    assert.equal(status(q), "skipped");
    if (q.options) assert.equal(q.options[q.key], q.answer);
  }
});
test("default round covers every core subject without replacement", () => {
  const src = pool(initial, [], new Set());
  assert.equal(src.length, 988);
  const ids = sample(src, 100);
  assert.equal(new Set(ids).size, 100);
  assert.equal(new Set(ids.slice(0, 4).map((k) => Q[k].sid)).size, 4);
  assert.equal(new Set(sample(questions, order.length).map((k) => Q[k].sid)).size, order.length);
});
test("topic selection, exclusion, format and difficulty filters", () => {
  const t = playable.find((t) => t.ids.length === 1)!;
  const limited = pool({ ...initial, selected: [t.id] }, [], new Set());
  assert.deepEqual(sample(limited, 10), t.ids);
  assert.deepEqual(pool({ ...initial, selected: [t.id], unseen: true }, [], new Set(t.ids)), []);
  const mixed = pool(
    { ...initial, mode: "mix", format: "Choice", level: "Moderate" },
    [],
    new Set(),
  );
  assert.ok(mixed.length && mixed.every((q) => q.level === "Moderate" && q.options));
  assert.deepEqual(
    pool({ ...initial, mode: "errors" }, t.ids, new Set()).map((q) => q.id),
    t.ids,
  );
});
test("daily set is stable for the local day and rotates", () => {
  assert.deepEqual(daily(day(Date.now())), daily(day(Date.now())));
  assert.notDeepEqual(daily("2026-12-25"), daily("2026-12-26"));
  assert.equal(daily("2026-12-25").length, 10);
});
test("equivalent fractions, grouped decimals and units", () => {
  const number = (answer: string) => ({
    ...questions.find((q) => q.type === "numerical")!,
    answer,
  });
  assert.ok(grade(number("-(1/4)"), "−0.25"));
  assert.ok(grade(number("1/3"), "2 / 6"));
  assert.ok(grade(number("45%"), "45"));
  assert.ok(grade(number("14 sq. ft"), "14"));
  assert.ok(grade(number("$2,500.00"), "2500"));
  assert.equal(grade(number("14 cm"), "14 kg"), false);
  assert.equal(grade(number("1"), "1/0"), false);
  assert.equal(grade(number("4"), "2 + 2"), false);
});
test("a timed round survives serialization with its original deadline", () => {
  const s = begin(daily("2026-12-25"), "Test", { ...initial, timed: true, minutes: 2 });
  const stored = schema.parse(JSON.parse(JSON.stringify({ ...clean, active: s })));
  assert.equal(remaining(stored.active!, s.started + 62500), 58);
  assert.equal(remaining(s, s.started + 120001), 0);
});
test("negative marking, flags, skipped items, and retry resolution", () => {
  const [a, b, c] = questions;
  const s = begin([a.id, b.id, c.id], "Test", { ...initial, penalty: true });
  s.answers[a.id] = { ...empty, text: a.key };
  s.answers[b.id] = { ...empty, text: "wrong", flag: true };
  assert.equal(summary(s).score, 1.5);
  assert.equal(summary(s).accuracy, 50);
  assert.deepEqual(summary(s).flagged, [b.id]);
  assert.deepEqual(summary(s).skipped, [c.id]);
  assert.deepEqual(progress([s]).missed, [b.id]);
  const retry = begin([b.id], "Revision", initial);
  retry.answers[b.id] = { ...empty, text: b.key };
  assert.deepEqual(progress([retry, s]).missed, []);
});
test("self-marking works only for a nonempty short answer", () => {
  const short = questions.find((q) => q.type === "short_answer")!;
  assert.equal(status(short, { ...empty, text: "another valid form", manual: true }), "correct");
  assert.equal(status(short, { ...empty, manual: true }), "skipped");
  assert.equal(status(questions[0], { ...empty, text: "wrong", manual: true }), "incorrect");
});
