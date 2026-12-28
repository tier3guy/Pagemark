"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { I, SymbolIcon } from "./icons";
import { Button } from "./ui/button";
import {
  deduplicate,
  byYear,
  byMode,
  yearOf,
  bookQuestions,
  Q,
  subjectsCore,
  allTopics,
  testPool,
  schedule,
  type Question,
} from "@/lib/engine";
import { Checkbox } from "./ui/checkbox";
import { Modal, Primary, Search, Toggle } from "./shared";
import {
  T,
  S,
  order,
  initial,
  count,
  playable,
  daily,
  day,
  pool,
  sample,
  toggle,
  type Config,
  type Mode,
} from "@/lib/engine";
type Start = (ids: string[], label: string, c: Config) => void;
const modes: [Mode, string][] = [
  ["mock", "Mock test"],
  ["topics", "Chapters"],
  ["year", "By year"],
  ["mix", "Random mix"],
  ["errors", "Mistakes"],
];
function NumberField({
  label,
  value,
  max,
  set,
}: {
  label: string;
  value: number;
  max: number;
  set: (n: number) => void;
}) {
  const [v, typed] = useState(String(value));
  return (
    <label className="between number">
      {label}
      <input
        type="number"
        min={1}
        max={max}
        value={v}
        onChange={(e) => {
          typed(e.target.value);
          set(Math.max(1, Math.min(max, Math.round(Number(e.target.value)))));
        }}
        onBlur={() => typed(String(value))}
      />
    </label>
  );
}
function Setup({
  c,
  update,
  reset,
  total,
  start,
}: {
  c: Config;
  update: (change: Partial<Config>) => void;
  reset: () => void;
  total: number;
  start: () => void;
}) {
  const [advanced, expand] = useState(false);
  const [custom, edit] = useState(![10, 25, 50, 100].includes(c.size));
  const filters =
    Number(c.format !== "Choice") +
    Number(c.level !== "All") +
    Number(c.unseen) +
    Number(c.penalty);
  const size = Math.min(c.size, total);
  return (
    <section className="setup panel" id="setup">
      <div className="between">
        <h2>Session setup</h2>
        <button
          className="icon-btn"
          title="Reset session setup"
          aria-label="Reset session setup"
          onClick={() => {
            edit(false);
            expand(false);
            reset();
          }}
        >
          <I name="reset" size={19} />
        </button>
      </div>
      <div className="field">
        <h3>Number of questions</h3>
        <div className="quantity" role="group" aria-label="Number of questions">
          {[10, 25, 50, 100].map((n) => (
            <button
              key={n}
              aria-pressed={!custom && c.size === n}
              onClick={() => {
                edit(false);
                update({ size: n });
              }}
            >
              {n}
            </button>
          ))}
          <button aria-pressed={custom} onClick={() => edit(true)}>
            Custom
          </button>
        </div>
        {custom && (
          <NumberField
            label="Questions (1–100)"
            value={c.size}
            max={100}
            set={(size) => update({ size })}
          />
        )}
      </div>
      <div className="timerline">
        <I name="timer" size={21} />
        <Toggle label="Timer" on={c.timed} set={(timed) => update({ timed })} />
      </div>
      {c.timed && (
        <NumberField
          label="Total minutes"
          value={c.minutes}
          max={180}
          set={(minutes) => update({ minutes })}
        />
      )}
      <div className="field">
        <h3>Show answers</h3>
        <div className="segments">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              aria-pressed={c.instant === v}
              onClick={() => update({ instant: v })}
            >
              {v ? "After each" : "At the end"}
            </button>
          ))}
        </div>
      </div>
      <button className="options-btn" aria-expanded={advanced} onClick={() => expand(!advanced)}>
        <I name="options" size={18} />
        More options{filters ? " (" + filters + ")" : ""}
        <I name={advanced ? "up" : "down"} size={17} />
      </button>
      {advanced && (
        <div className="extra">
          <label className="between">
            Difficulty
            <select value={c.level} onChange={(e) => update({ level: e.target.value })}>
              <option>All</option>
              <option>Easy</option>
              <option>Moderate</option>
              <option>Unrated</option>
            </select>
          </label>
          <small>
            Difficulty ratings are available only for additional exercises. Book questions are
            unrated.
          </small>
          {c.mode !== "mock" && (
            <label className="between">
              Format
              <select value={c.format} onChange={(e) => update({ format: e.target.value })}>
                <option>All</option>
                <option value="Choice">Choice only</option>
                <option value="numerical">Numerical</option>
                <option value="short_answer">Short answer</option>
              </select>
            </label>
          )}
          {c.mode !== "errors" && (
            <Toggle label="Unattempted only" on={c.unseen} set={(unseen) => update({ unseen })} />
          )}
          <Toggle
            label="Negative marking"
            on={c.penalty}
            set={(penalty) => update({ penalty })}
          />
          <small>+2 correct, {c.penalty ? "−0.5" : "0"} incorrect, 0 skipped</small>
        </div>
      )}
      <Primary click={start} disabled={!size}>
        <I name="play" size={17} fill />
        Start test
      </Primary>
      <small className="hint" aria-live="polite">
        {size
          ? size < c.size
            ? "Limited to " + count(size, "question") + " in this selection"
            : count(total, "question") + " available"
          : c.mode === "topics" && !c.selected.length
            ? "Choose a chapter to begin"
            : "No matching questions available"}
      </small>
    </section>
  );
}
export function Builder({
  c,
  setC,
  missed,
  seen,
  saved,
  start,
  resume,
  done,
  daily,
  find,
}: {
  c: Config;
  setC: (c: Config) => void;
  missed: string[];
  seen: Set<string>;
  saved: string[];
  start: Start;
  resume?: () => void;
  done: boolean;
  daily: () => void;
  find: () => void;
}) {
  const [focus, setFocus] = useState(
    c.mode === "topics" && c.selected.length ? T[c.selected[0]].sid : "QA",
  );
  const [query, search] = useState("");
  const update = (patch: Partial<Config>) => setC({ ...c, ...patch });
  const reset = (mode: Mode) => {
    search("");
    setC(byMode(mode));
  };
  const list = testPool(c, missed, seen, saved);
  const years = byYear(!!c.cgl);
  const title =
    c.mode === "topics" && c.selected.length === 1
      ? T[c.selected[0]].name
      : c.mode === "year"
        ? (c.cgl ? "SSC CGL" : "Mixed exams") + " · " + (c.year === "All" ? "All years" : c.year)
        : {
            mock: "SSC CGL mock test",
            mix: "Random mix",
            topics: "Chapter practice",
            errors: "Mistake review",
          }[c.mode];
  const canStart = c.mode !== "mock" || subjectsCore.every((s) => list.some((q) => q.sid === s));
  const shown = allTopics
    .filter(
      (t) =>
        t.sid === focus &&
        [t.chapter, t.name, t.topic].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
    )
    .map((t) => ({
      t,
      n: t.ids.filter((k) => {
        const q = Q[k];
        return (
          (c.ocr || !q.ocr) &&
          (!c.cgl || q.cgl) &&
          (!c.year || c.year === "All" || yearOf(q) === c.year) &&
          (c.format === "All" || (c.format === "Choice" ? q.options : q.type === c.format))
        );
      }).length,
    }))
    .filter(({ n, t }) => n || c.selected.includes(t.id));
  const all = shown.length > 0 && shown.every(({ t }) => c.selected.includes(t.id));
  const modesTitle = {
    mock: "Mock test",
    topics: "Choose chapters",
    year: "Practice by year",
    mix: "Random mix",
    errors: "Review mistakes",
  };
  const sourced = (q: Question) => !!q.stamp && (!c.cgl || q.cgl);
  const countFor = (year: string) =>
    deduplicate(bookQuestions.filter((q) => sourced(q) && (year === "All" || yearOf(q) === year)))
      .length;
  const custom = c.mode !== "mock" && c.mode !== "errors";
  const tabs = c.mode === "year" ? ["GI", "QA"] : subjectsCore;
  return (
    <div className="build">
      <div className="buildtitle">
        <h1>{modesTitle[c.mode]}</h1>
        <div>
          {resume && (
            <button className="blackpill" onClick={resume}>
              Resume test
            </button>
          )}
          <button className="outlinepill" onClick={daily}>
            {done ? "Repeat daily challenge" : "Daily challenge"}
          </button>
          <button className="findbtn" onClick={find} aria-label="Find a topic">
            <I name="search" size={19} />
          </button>
        </div>
      </div>
      <div className="workspace">
        <section>
          <div className="buildtabs" aria-label="Test type">
            {modes.map(([m, name]) => (
              <button key={m} aria-pressed={m === c.mode} onClick={() => reset(m)}>
                {name}
                {m === c.mode && <motion.span layoutId="mode-line" className="under" />}
              </button>
            ))}
          </div>
          {c.mode === "year" && (
            <div className="by-years">
              <div className="between">
                <h2>Exam year</h2>
                <Toggle
                  label="SSC CGL only"
                  on={!!c.cgl}
                  set={(cgl) => update({ cgl, year: "All", subjects: ["QA", "GI"] })}
                />
              </div>
              <p>
                Dates come from the books. A year may cover several exam shifts.
                {!c.cgl && " Includes other SSC and railway exams."}
              </p>
              <div className="yeargrid">
                {["All", ...years].map((y) => (
                  <button
                    key={y}
                    aria-pressed={c.year === y}
                    onClick={() => update({ year: y, subjects: ["QA", "GI"] })}
                  >
                    {y === "All" ? "All years" : y}
                    <small>{countFor(y).toLocaleString("en-IN")}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          {c.mode === "topics" ? (
            <>
              <div className="topicfilters">
                <Search value={query} set={search} placeholder="Search this subject" />
                <select
                  aria-label="Exam year"
                  value={c.year}
                  onChange={(e) => update({ year: e.target.value })}
                >
                  <option value="All">All years</option>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div className="subchips">
                {order.map((id) => (
                  <button
                    key={id}
                    aria-pressed={focus === id}
                    onClick={() => {
                      search("");
                      setFocus(id);
                    }}
                  >
                    {
                      (
                        {
                          GI: "Reasoning",
                          QA: "Maths",
                          GA: "General Awareness",
                          EN: "English",
                          ST: "Statistics",
                          FE: "Finance",
                          CK: "Computer",
                        } as Record<string, string>
                      )[id]
                    }
                    {c.selected.some((k) => T[k].sid === id) && <I name="check" size={13} />}
                  </button>
                ))}
              </div>
              <div className="selection between">
                <span>{c.selected.length} selected</span>
                <div>
                  <button
                    disabled={!shown.length}
                    onClick={() =>
                      update({
                        selected: all
                          ? c.selected.filter((k) => !shown.some(({ t }) => t.id === k))
                          : [...new Set([...c.selected, ...shown.map(({ t }) => t.id)])],
                      })
                    }
                  >
                    {all ? "Deselect visible" : "Select visible"}
                  </button>
                  <button onClick={() => update({ selected: [] })}>Clear all</button>
                </div>
              </div>
              {c.selected.length > 0 && c.selected.length <= 6 && (
                <div className="chosen">
                  {c.selected.map((k) => (
                    <button key={k} onClick={() => update({ selected: toggle(c.selected, k) })}>
                      {T[k].name}
                      <I name="close" size={14} />
                    </button>
                  ))}
                </div>
              )}
              <div className="panel checklist">
                {shown.map(({ t, n }) => (
                  <label key={t.id} className="pick">
                    <Checkbox
                      checked={c.selected.includes(t.id)}
                      onCheckedChange={() => update({ selected: toggle(c.selected, t.id) })}
                    />
                    <span>
                      {t.name}
                      {!t.id.startsWith("chapter-") && t.name !== t.chapter && (
                        <small>{t.chapter}</small>
                      )}
                    </span>
                    <small>{n.toLocaleString("en-IN")}</small>
                  </label>
                ))}
                {!shown.length && (
                  <p>No topics match these filters. Try all years or a different format.</p>
                )}
              </div>
            </>
          ) : c.mode === "errors" ? (
            <div className="panel mode-info">
              <I name="errors" size={32} />
              <h2>{missed.length ? count(missed.length, "mistake") : "No mistakes yet"}</h2>
              <p>Questions you answer incorrectly appear here until you get them right.</p>
              <Button variant="outline" onClick={() => reset("topics")}>
                Choose chapters
              </Button>
            </div>
          ) : (
            <div className="panel mode-info mainmode">
              <h2>
                {c.mode === "mock"
                  ? "Four-subject practice test"
                  : c.mode === "mix"
                    ? "Pick subjects to shuffle"
                    : "Available subjects"}
              </h2>
              <p>
                {c.mode === "mock"
                  ? "Start with 100 questions in 60 minutes, or adjust the settings. Each subject gets an equal share when available."
                  : c.mode === "year"
                    ? "Only Maths and Reasoning have printed exam dates."
                    : "Mix questions across the subjects you choose."}
              </p>
              {tabs.map((id) => {
                const n = list.filter((q) => q.sid === id).length;
                const available =
                  c.mode !== "year" ||
                  bookQuestions.some(
                    (q) =>
                      q.sid === id && sourced(q) && (c.year === "All" || yearOf(q) === c.year),
                  );
                return (
                  <label className="subject-choice" key={id}>
                    {c.mode !== "mock" && (
                      <Checkbox
                        disabled={!available}
                        checked={!!c.subjects?.includes(id) && available}
                        onCheckedChange={() => update({ subjects: toggle(c.subjects || [], id) })}
                      />
                    )}
                    <SymbolIcon id={id} />
                    <span>{S[id].name}</span>
                    <small>
                      {!available
                        ? "No dates"
                        : c.subjects?.includes(id)
                          ? count(n, "question")
                          : "Excluded"}
                    </small>
                  </label>
                );
              })}
              {c.mode === "mock" && (
                <small className="mt-4">
                  A practice mix from the books and study library. Includes other exams. General
                  Awareness uses the study library.
                </small>
              )}
              {!canStart && (
                <p>Clear filters to include all four subjects, or choose Random mix.</p>
              )}
            </div>
          )}
          {custom && (
            <div className="inlinefilters">
              {c.mode !== "year" && (
                <Toggle
                  label="SSC CGL only"
                  on={!!c.cgl}
                  set={(cgl) => update({ cgl, year: "All" })}
                />
              )}
              <label className="between">
                Question order
                <select
                  value={c.sort}
                  onChange={(e) => update({ sort: e.target.value as Config["sort"] })}
                >
                  <option value="shuffle">Random</option>
                  <option value="new">Newest first</option>
                  <option value="old">Oldest first</option>
                </select>
              </label>
              {c.mode !== "year" && !c.cgl && (
                <Toggle
                  label="Include English OCR items awaiting review"
                  on={!!c.ocr}
                  set={(ocr) => update({ ocr })}
                />
              )}
              <Toggle
                label={"Bookmarks only (" + saved.length + ")"}
                on={!!c.savedOnly}
                set={(savedOnly) => update({ savedOnly })}
              />
              {c.cgl && c.mode !== "year" && (
                <small>Only dated Maths and Reasoning records are labelled SSC CGL.</small>
              )}
              {c.sort !== "shuffle" && <small>Questions without dates appear last.</small>}
            </div>
          )}
        </section>
        <Setup
          key={c.mode}
          c={c}
          update={update}
          reset={() => reset(c.mode)}
          total={canStart ? list.length : 0}
          start={() => start(schedule(list, c), title, c)}
        />
      </div>
    </div>
  );
}
