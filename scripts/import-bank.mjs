import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
const { metadata, questions, sources } = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (metadata.question_count !== questions.length || !sources.GK?.pages?.length)
  throw Error("Incomplete input");
const docs = Object.fromEntries(
  Object.entries(sources).map(([id, s]) => [id, s.metadata.source_file]),
);
const subjects = { MA: "QA", RE: "GI", R7: "GI", EN: "EN" },
  chapters = [],
  rows = [],
  demo = [],
  seen = new Set(),
  groups = new Map();
const base = "public/qbank/";
rmSync(base, { recursive: true, force: true });
mkdirSync(base, { recursive: true });
let pack = {},
  part = 0;
function flush() {
  writeFileSync(base + part++ + ".json", JSON.stringify(pack));
  pack = {};
}
const examples = [
  "MA-17-0072",
  "MA-17-0076",
  "MA-17-0078",
  "MA-17-0082",
  "MA-17-0086",
  "MA-17-0087",
  "EN-OWS-0001",
  "EN-OWS-0002",
  "EN-AZ01-0001",
  "RE-01-0001",
];
for (const q of questions) {
  const id = q.question_id,
    source = q.source_id,
    key = q.correct_answer,
    sid = subjects[source];
  if (!key) continue;
  if (!sid || seen.has(id) || !["A", "B", "C", "D"].includes(key)) throw Error(id);
  seen.add(id);
  const title = q.chapter.split(" · ")[0].replace(" - ", " – ");
  let i = chapters.findIndex((c) => c.sid === sid && c.name === title);
  if (i < 0) i = chapters.push({ sid, name: title }) - 1;
  const tag =
    q.answer_status === "ocr_agreement_review_required"
      ? 2
      : q.exam?.startsWith("SSC CGL")
        ? 1
        : 0;
  const date = Number((q.exam_date || "").replaceAll("-", ""));
  const opts = Object.values(q.options);
  const letters =
    opts.some((x) => !x) ||
    q.flags.some((f) =>
      ["options_require_layout", "visual_prompt", "fractions_from_layout"].includes(f),
    );
  const diagram =
    letters ||
    !q.question ||
    q.flags.includes("check_text_boundaries") ||
    (source !== "MA" && q.question_display === "image");
  const complex =
    /[√∛⁄𝑥∫∑π²³≠<>÷×^]|figure|diagram|following table|below|graph|given equation|chart|\d\s+\d\s+\d/iu.test(
      q.question + " " + opts.join(" "),
    ) ||
    [
      "Algebra",
      "Geometry",
      "Trigonometry",
      "Coordinate Geometry",
      "Data Interpretation",
      "Simplification",
      "Height and Distance",
      "Mensuration",
    ].includes(title);
  const visual = diagram || (source === "MA" && complex);
  const image = visual || source === "MA" ? q.question_png_base64 : undefined;
  if (visual && !image) throw Error("Missing image " + id);
  const solution =
    visual || source === "MA" || q.flags.includes("solution_image_only")
      ? q.solution_png_base64
      : undefined;
  const directions =
    q.directions?.replace(/^Direction[s]?\s*[:–-]*\s*\[[^\]]*\]\s*/i, "") || undefined;
  let text = [!visual && directions, q.question].filter(Boolean).join(" ").trim();
  if (source === "EN") {
    if (q.section === "OWS") text = "Choose the one-word substitute for the following. " + text;
    if (q.section.startsWith("AZ") || q.section === "SYN")
      text = "Choose the synonym of “" + text + "”.";
    if (q.section === "ANT") text = "Choose the antonym of “" + text + "”.";
    if (q.section === "IDI")
      text =
        "Choose the meaning of " +
        (q.target_phrase ? "“" + q.target_phrase + "”" : "the idiom") +
        " in this sentence. " +
        text;
    if (["ANTCTX", "SYNCTX"].includes(q.section))
      text =
        "Select the " +
        (q.section === "ANTCTX" ? "antonym" : "synonym") +
        (q.target_word ? " of “" + q.target_word + "”" : "") +
        " in context. " +
        text;
    if (["ISW", "CSW"].includes(q.section))
      text = "Select the " + (q.section === "ISW" ? "incorrectly" : "correctly") + " spelt word.";
  }
  const hash =
    q.content_id ||
    createHash("sha256")
      .update(visual ? image : text + opts.join("|"))
      .digest("hex")
      .slice(0, 18);
  if (!groups.has(hash)) groups.set(hash, []);
  groups.get(hash).push(rows.length);
  rows.push([id, i, key, date, tag, part]);
  const options = letters
    ? { A: "Option A", B: "Option B", C: "Option C", D: "Option D" }
    : q.options;
  const item = {
    text,
    options,
    exam: q.exam_as_printed || undefined,
    locations: [
      docs[source] + " · p. " + q.source_page,
      q.key_page ? "Answer key p. " + q.key_page : "",
      q.solution_page ? "Solution p. " + q.solution_page : "",
    ].filter(Boolean),
    directions: visual ? directions : undefined,
    visual,
    letters,
    image,
    solution,
    explanation: solution ? "" : q.explanation || "",
    answer: options[key],
  };
  pack[id] = item;
  if (examples.includes(id)) demo.push({ id, text, options, exam: item.exam });
  if (Object.keys(pack).length === 12) flush();
}
if (Object.keys(pack).length) flush();
for (const group of groups.values())
  if (group.length > 1) for (const n of group) rows[n].push(group[0]);
writeFileSync("data/catalog.json", JSON.stringify({ chapters, rows, demo }));
writeFileSync(
  base + "reference.json",
  JSON.stringify(sources.GK.pages.filter((p) => p.text && p.chapter !== "Non-study insert")),
);
console.log(rows.length, "keys", chapters.length, "chapters", part, "packs");
