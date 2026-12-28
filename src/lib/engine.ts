import { z } from "zod";
import raw from "@/generated/catalog";
import data from "@/generated/bank.json";
export type Question = {
  part?: number;
  stamp?: number;
  cgl?: boolean;
  ocr?: boolean;
  duplicate?: number;
  visual?: boolean;
  image?: string;
  solution?: string;
  exam?: string;
  letters?: boolean;
  directions?: string;

  id: string;
  sid: string;
  tid: string;
  text: string;
  type: string;
  options: Record<string, string> | null;
  key: string;
  answer: string;
  explanation: string;
  level: string;
  url: string;
  rid: string;
  license: string;
  licenseUrl: string | null;
  locations: string[];
  check: string;
};
export type Topic = {
  id: string;
  sid: string;
  chapter: string;
  topic: string;
  name: string;
  note: string;
  table?: { columns: string[]; rows: (string | number)[][] };
  glossary: { term: string; definition: string; resource_id: string; source_url: string }[];
  sources: string[];
  ids: string[];
};
export type Subject = { id: string; name: string; core: boolean };
type Resource = {
  title: string;
  author: string;
  link: string;
  site: string;
  credit: string | null;
  license: string | null;
  checked: boolean;
};
export const { subjects, topics, questions, refs } = data as unknown as {
  subjects: Subject[];
  topics: Topic[];
  questions: Question[];
  refs: Record<string, Resource>;
};
const index = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map((q) => [q.id, q]));
export const Q = index(questions),
  T = index(topics),
  S = index(subjects);
export const playable = topics.filter((t) => t.ids.length);
export const order = ["QA", "GI", "GA", "EN", "CK", "ST", "FE"].filter((id) =>
  playable.some((t) => t.sid === id),
);
export const count = (n: number, word: string) =>
  n.toLocaleString("en-IN") + " " + word + (n === 1 ? "" : "s");
export const clock = (secs: number) =>
  [Math.floor(secs / 60), Math.floor(secs % 60)].map((n) => String(n).padStart(2, "0")).join(":");
export const date = (time: number) =>
  new Date(time).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const day = (time: number) => new Date(time).toLocaleDateString("sv-SE");
export type Mode = "topics" | "mix" | "errors" | "year" | "mock";
export type Config = {
  mode: Mode;
  year?: string;
  cgl?: boolean;
  ocr?: boolean;
  sort?: "shuffle" | "old" | "new";
  subjects?: string[];
  savedOnly?: boolean;
  selected: string[];
  size: number;
  minutes: number;
  timed: boolean;
  instant: boolean;
  level: string;
  format: string;
  unseen: boolean;
  penalty: boolean;
};
export const initial: Config = {
  mode: "topics",
  selected: playable.filter((t) => S[t.sid].core).map((t) => t.id),
  size: 10,
  minutes: 10,
  timed: false,
  instant: true,
  level: "All",
  format: "All",
  unseen: false,
  penalty: false,
};
export const toggle = (a: string[], v: string) =>
  a.includes(v) ? a.filter((k) => k !== v) : [...a, v];
const idSchema = z.string().regex(/^(?:Q-[A-Z0-9]{20}|(?:RE|MA|R7|EN)-[A-Z0-9]{1,10}-[0-9]{4})$/);
const entry = z.object({
  text: z.string().max(800),
  checked: z.boolean(),
  flag: z.boolean(),
  manual: z.boolean(),
});
const round = z.object({
  id: z.string().max(80),
  label: z.string().max(180),
  ids: z.array(idSchema).min(1).max(100),
  at: z.number().int().min(0).max(99),
  started: z.number(),
  end: z.number().nullable(),
  limit: z.number().nonnegative(),
  instant: z.boolean(),
  penalty: z.boolean(),
  answers: z.record(idSchema, entry),
});
export const schema = z.object({
  saved: z.array(idSchema).max(2000),
  history: z.array(round).max(100),
  active: round.nullable(),
  large: z.boolean(),
  reduce: z.boolean(),
});
export type Session = z.infer<typeof round>;
export type Entry = z.infer<typeof entry>;
export type Profile = z.infer<typeof schema>;
export const clean: Profile = {
  saved: [],
  history: [],
  active: null,
  large: false,
  reduce: false,
};
export const empty: Entry = { text: "", checked: false, flag: false, manual: false };
export function shuffle<T>(values: T[], rng = Math.random) {
  const arr = [...values];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
// Rotate subjects, then rotate their subtopics to avoid oversampling the largest pool.
export function sample(pool: Question[], size: number, rng = Math.random) {
  const groups = new Map<string, Map<string, string[]>>();
  for (const q of shuffle(pool, rng)) {
    if (!groups.has(q.sid)) groups.set(q.sid, new Map());
    const ts = groups.get(q.sid)!;
    if (!ts.has(q.tid)) ts.set(q.tid, []);
    ts.get(q.tid)!.push(q.id);
  }
  const sets = Array.from(groups.values(), (ts) => shuffle([...ts.values()], rng));
  const ids: string[] = [];
  while (ids.length < Math.min(size, pool.length)) {
    for (const set of shuffle(sets, rng)) {
      const row = set.shift();
      if (!row) continue;
      ids.push(row.pop()!);
      if (row.length) set.push(row);
      if (ids.length >= size) break;
    }
  }
  return ids;
}
export function daily(day: string) {
  let seed = Number(day.replaceAll("-", "")) || 1;
  return sample(
    questions.filter((q) => S[q.sid].core),
    10,
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
}
export function pool(c: Config, missed: string[], seen: Set<string>) {
  return questions.filter(
    (q) =>
      (c.mode === "topics"
        ? c.selected.includes(q.tid)
        : c.mode === "errors"
          ? missed.includes(q.id)
          : true) &&
      (c.level === "All" || q.level === c.level) &&
      (c.format === "All" || (c.format === "Choice" ? !!q.options : q.type === c.format)) &&
      (!c.unseen || !seen.has(q.id)),
  );
}
export function begin(ids: string[], label: string, c: Config): Session {
  return {
    ids,
    label,
    id: crypto.randomUUID(),
    at: 0,
    instant: c.instant,
    limit: c.timed ? c.minutes * 60 : 0,
    started: Date.now(),
    end: null,
    penalty: c.penalty,
    answers: {},
  };
}
export const remaining = (s: Session, now: number) =>
  Math.max(0, Math.ceil((s.started + s.limit * 1000 - now) / 1000));
const normal = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[−–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
function numeric(raw: string) {
  const val = normal(raw)
    .replace(/^\$\s*/, "")
    .replace(/^-\(([^()]+)\)$/, "-$1")
    .replace(/^\(([^()]+)\)$/, "$1")
    .replace(/\s*\/\s*/g, "/");
  if (
    !/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+\.?\d*|\.\d+))?$/.test(
      val,
    )
  )
    return NaN;
  const [n, d = "1"] = val.replaceAll(",", "").split("/");
  return Number(n) / Number(d);
}
export function grade(q: Question, input: string) {
  const raw = normal(input);
  if (!raw) return false;
  if (q.options) return q.key === input;
  if (normal(q.answer) === raw) return true;
  if (q.type !== "numerical") return false;
  const key = normal(q.answer.split(" = ")[0]);
  const units = key.match(/(%|°|\s+[a-z. ]+)$/)?.[0].trim() ?? "";
  const bare = (s: string) => (units && s.endsWith(units) ? s.slice(0, -units.length).trim() : s);
  const a = numeric(bare(raw)),
    b = numeric(bare(key));
  return (
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Math.abs(a - b) <= Number.EPSILON * 8 * Math.max(Math.abs(a), Math.abs(b))
  );
}
export function status(q: Question, a: Entry = empty) {
  if (!a.text.trim()) return "skipped";
  return (q.type === "short_answer" && a.manual) || grade(q, a.text) ? "correct" : "incorrect";
}
export function summary(s: Session) {
  const groups = {
    correct: [] as string[],
    incorrect: [] as string[],
    skipped: [] as string[],
    flagged: [] as string[],
  };
  for (const id of s.ids) {
    const a = s.answers[id];
    groups[status(Q[id], a)].push(id);
    if (a?.flag) groups.flagged.push(id);
  }
  const { correct, incorrect } = groups;
  return {
    ...groups,
    accuracy: Math.round((correct.length * 100) / (correct.length + incorrect.length || 1)),
    score: 2 * correct.length - (s.penalty ? 0.5 * incorrect.length : 0),
  };
}
export function progress(history: Session[]) {
  const seen = new Set<string>(),
    missed: string[] = [];
  const stats: Record<string, { total: number; correct: number }> = {};
  for (const s of history)
    for (const id of s.ids) {
      const q = Q[id];
      const result = status(q, s.answers[id]);
      if (result === "skipped") continue;
      const rec = (stats[q.sid] ??= { total: 0, correct: 0 });
      rec.total++;
      if (result === "correct") rec.correct++;
      if (seen.has(id)) continue;
      if (result === "incorrect") missed.push(id);
      seen.add(id);
    }
  return { seen, missed, stats };
}
export const catalog = raw as {
  rows: [string, number, string, number, number, number, number?][];
  chapters: { sid: string; name: string }[];
  demo: { id: string; text: string; options: Record<string, string>; exam?: string }[];
};
export const bookTopics: Topic[] = catalog.chapters.map(({ name, sid }, i) => ({
  id: "chapter-" + i,
  sid,
  chapter: name,
  topic: name,
  name,
  note: "",
  glossary: [],
  sources: [],
  ids: [],
}));
for (const t of bookTopics) T[t.id] = t;
const choices = { A: "", B: "", C: "", D: "" };
export const bookQuestions: Question[] = catalog.rows.map(
  ([id, chapter, key, stamp, tag, part, duplicate]) => {
    const t = bookTopics[chapter];
    t.ids.push(id);
    const q: Question = {
      id,
      part,
      stamp,
      cgl: tag === 1,
      ocr: tag === 2,
      duplicate,
      key,
      options: choices,
      answer: key,
      sid: t.sid,
      tid: t.id,
      text: t.name,
      type: "MCQ",
      explanation: "",
      level: "Unrated",
      rid: id.split("-")[0],
      locations: [],
      license: "Private study copy",
      url: "",
      licenseUrl: null,
      check: tag === 2 ? "OCR key, review required" : "Book key",
    };
    Q[id] = q;
    return q;
  },
);
export const subjectsCore = ["QA", "GI", "EN", "GA"];
export const chapterTopics = [...bookTopics, ...playable.filter((t) => t.sid === "GA")];
export const allTopics = [...bookTopics, ...playable];
export const allQuestions = [...bookQuestions, ...questions];
export const byYear = (cgl: boolean) =>
  Array.from(new Set(bookQuestions.filter((q) => q.stamp && (!cgl || q.cgl)).map(yearOf)))
    .sort()
    .reverse();
export function yearOf(q: Question) {
  return q.stamp ? String(q.stamp).slice(0, 4) : "";
}
export const mock: Config = {
  ...initial,
  mode: "mock",
  size: 100,
  minutes: 60,
  timed: true,
  instant: false,
  penalty: true,
  format: "Choice",
  sort: "shuffle",
  subjects: subjectsCore,
  selected: [],
};
export function byMode(mode: Mode): Config {
  if (mode === "mock") return { ...mock };
  return {
    ...initial,
    mode,
    selected: [],
    year: "All",
    cgl: mode === "year",
    ocr: false,
    subjects: mode === "year" ? ["QA", "GI"] : subjectsCore,
    sort: "shuffle",
    format: mode === "errors" ? "All" : "Choice",
  };
}
export function deduplicate(list: Question[]) {
  const used = new Set<number>();
  return list.filter((q) => {
    if (q.duplicate === undefined) return true;
    if (used.has(q.duplicate)) return false;
    used.add(q.duplicate);
    return true;
  });
}
export function testPool(c: Config, missed: string[], seen: Set<string>, saved: string[] = []) {
  const picks = new Set(c.selected),
    errors = new Set(missed),
    stars = new Set(saved);
  const list = allQuestions.filter((q) => {
    if (c.mode === "mock" && (!q.options || Object.keys(q.options).length !== 4)) return false;
    if (c.savedOnly && !stars.has(q.id)) return false;
    if (c.mode === "errors") {
      if (!errors.has(q.id)) return false;
    } else {
      if (q.ocr && !c.ocr) return false;
      if (c.mode === "topics" && !picks.has(q.tid)) return false;
      if (c.mode !== "topics" && !c.subjects?.includes(q.sid)) return false;
      if (c.cgl && !q.cgl) return false;
      if (c.mode === "year" && !q.stamp) return false;
      if (c.year && c.year !== "All" && yearOf(q) !== c.year) return false;
    }
    return (
      (c.level === "All" || c.level === q.level) &&
      (c.format === "All" || (c.format === "Choice" ? !!q.options : q.type === c.format)) &&
      (!c.unseen || !seen.has(q.id))
    );
  });
  if (c.sort === "new" || c.sort === "old")
    list.sort((a, b) =>
      !a.stamp
        ? !b.stamp
          ? 0
          : 1
        : !b.stamp
          ? -1
          : (a.stamp - b.stamp) * (c.sort === "old" ? 1 : -1),
    );
  return deduplicate(list);
}
export function schedule(list: Question[], c: Config, rng = Math.random) {
  if (c.sort === "new" || c.sort === "old") return list.slice(0, c.size).map((q) => q.id);
  if (c.mode === "mock" || c.mode === "mix" || c.mode === "year") {
    const grouped = new Map<string, Question[]>();
    for (const q of list) {
      if (!grouped.has(q.sid)) grouped.set(q.sid, []);
      grouped.get(q.sid)!.push(q);
    }
    const bins = Array.from(grouped.values(), (group) => shuffle(group, rng));
    const ids: string[] = [];
    while (ids.length < Math.min(list.length, c.size))
      for (const bin of shuffle(bins, rng)) {
        if (bin.length) ids.push(bin.pop()!.id);
        if (ids.length >= c.size) break;
      }
    return ids;
  }
  return sample(list, c.size, rng);
}
export function challenge(stamp: string) {
  let seed = Number(stamp.replaceAll("-", ""));
  const c = { ...mock, size: 10 };
  return schedule(
    testPool(c, [], new Set()),
    c,
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
}
