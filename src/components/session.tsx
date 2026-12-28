"use client";
import { useEffect, useState } from "react";
import { readItem } from "@/lib/load";
import { motion } from "framer-motion";
import { I } from "./icons";
import { Button } from "./ui/button";
import { Formula, Modal, Primary, Save, RefLink } from "./shared";
import {
  Q,
  T,
  S,
  count,
  date,
  clock,
  remaining,
  status,
  summary,
  empty,
  type Entry,
  type Session,
  type Question,
} from "@/lib/engine";
function useQuestion(id: string) {
  const [loaded, set] = useState<Question | null>(null),
    [error, fail] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let ok = true;
    if (Q[id].part !== undefined)
      readItem(Q[id])
        .then((q) => {
          if (ok) set(q);
        })
        .catch(() => {
          if (ok) fail(id);
        });
    return () => {
      ok = false;
    };
  }, [id, attempt]);
  const q = Q[id].part === undefined ? Q[id] : loaded?.id === id ? loaded : null;
  const status =
    error === id ? (
      <div role="alert">
        Couldn’t load this question.{" "}
        <button
          className="link"
          onClick={() => {
            fail("");
            retry((v) => v + 1);
          }}
        >
          Retry
        </button>
      </div>
    ) : (
      <small role="status">Loading question…</small>
    );
  return { q, status };
}
export function Loaded({
  id,
  children,
}: {
  id: string;
  children: (q: Question) => React.ReactNode;
}) {
  const { q, status } = useQuestion(id);
  return q ? children(q) : status;
}
export function Prompt({ q }: { q: Question }) {
  return (
    <>
      {q.exam && <small className="examname">{q.exam}</small>}
      {q.ocr && <small className="warning">Scanned English text and answer need review.</small>}
      {q.directions && <p className="direction">{q.directions}</p>}
      {q.visual ? (
        <img
          className="bookpic"
          src={"data:image/png;base64," + q.image}
          alt={q.text || "Printed diagram and options"}
        />
      ) : (
        <>
          <h3 className="questiontext">
            <Formula text={q.text} />
          </h3>
          {q.image && (
            <details className="sourcepic">
              <summary>View printed question</summary>
              <img
                className="bookpic"
                src={"data:image/png;base64," + q.image}
                alt="Question as printed"
              />
            </details>
          )}
        </>
      )}
    </>
  );
}
type Marks = {
  s: Session;
  saved: string[];
  save: (id: string) => void;
  change: (session: Session) => void;
};
export function Solution({
  q,
  a,
  mark,
}: {
  q: Question;
  a?: Entry;
  mark?: (manual: boolean) => void;
}) {
  const result = a ? status(q, a) : "";
  return (
    <div className={"solution " + result} aria-live="polite">
      {a && (
        <h3>
          <I name={result === "correct" ? "correct" : result === "skipped" ? "flag" : "alert"} />
          {a.manual
            ? "Marked correct"
            : result === "correct"
              ? "Correct"
              : result === "skipped"
                ? "Skipped"
                : q.type === "short_answer"
                  ? "Check your wording"
                  : "Incorrect"}
        </h3>
      )}
      <p>
        <b>Answer</b> {q.options && !q.letters ? q.key + ". " : ""}
        <Formula text={q.answer} />
      </p>
      {q.solution ? (
        <img
          className="bookpic"
          loading="lazy"
          src={"data:image/png;base64," + q.solution}
          alt="Worked solution from the book"
        />
      ) : q.explanation ? (
        <p>
          <Formula text={q.explanation} />
        </p>
      ) : (
        <small>Only the answer key is available for this question.</small>
      )}
      {q.type === "short_answer" &&
        mark &&
        a &&
        result !== "skipped" &&
        (a.manual || result === "incorrect") && (
          <button className="link" onClick={() => mark(!a.manual)}>
            {a.manual ? "Undo self-mark" : "My answer is equivalent · Mark correct"}
          </button>
        )}
      {q.part !== undefined ? (
        <div className="bookcredit">
          {q.locations.join(" · ")}
          <br />
          {q.check} · {q.id}
        </div>
      ) : (
        <details className="credit">
          <summary>Source & licence</summary>
          <RefLink id={q.rid} url={q.url} />
          <p>
            {q.license} · {q.locations.join(", ")}
          </p>
          <p>
            Adapted exercise. Wording and notation may have been edited. Explanations are
            editorial. Answer check — {q.check.replaceAll("_", " ")}.
          </p>
        </details>
      )}
    </div>
  );
}
export function Round({
  s,
  change,
  saved,
  save,
  finish,
  exit,
}: { finish: () => void; exit: () => void } & Marks) {
  const [confirm, setConfirm] = useState(false);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const id = s.ids[s.at],
    q = Q[id],
    a = s.answers[id] || empty;
  const { q: item, status: loadStatus } = useQuestion(id);
  useEffect(() => {
    const next = s.ids[s.at + 1];
    if (next) void readItem(Q[next]).catch(() => {});
  }, [s.ids, s.at]);
  const locked = a.checked && s.instant;
  const filled = s.ids.filter((i) => s.answers[i]?.text.trim()).length;
  const left = remaining(s, now);
  const set = (patch: Partial<Entry>) =>
    change({ ...s, answers: { ...s.answers, [id]: { ...a, ...patch } } });
  const go = (at: number) => {
    change({ ...s, at });
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const last = s.at === s.ids.length - 1;
  const check = s.instant && !locked && !!a.text.trim();
  const advance = () => (check ? set({ checked: true }) : last ? setConfirm(true) : go(s.at + 1));
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector('[role="dialog"]') ||
        confirm ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        e.isComposing
      )
        return;
      const node = e.target as HTMLElement;
      if (item && e.key === "Enter" && (node.tagName === "INPUT" || node === document.body)) {
        e.preventDefault();
        advance();
        return;
      }
      if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") return;
      if (item && q.options && !locked && ["1", "2", "3", "4"].includes(e.key)) {
        const entry = Object.keys(q.options)[Number(e.key) - 1];
        if (entry) set({ text: entry });
      }
      if (e.key === "ArrowLeft" && s.at > 0) go(s.at - 1);
      if (e.key === "ArrowRight" && !last) go(s.at + 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="round">
      <div className="top">
        <button className="link" onClick={exit}>
          Save & exit
        </button>
        <strong className={s.limit && left <= 60 ? "urgent" : ""}>
          <I name={s.limit ? "timer" : "clock"} />
          {s.limit ? clock(left) : "Untimed"}
        </strong>
        <Button variant="outline" onClick={() => setConfirm(true)}>
          Finish
        </Button>
      </div>
      {s.limit > 0 && (
        <small className="text-center mt-3">
          The timer keeps running if you leave this session.
        </small>
      )}
      <div className="exam-grid">
        <div>
          <section className="panel problem">
            <div className="between">
              <small>
                Question {s.at + 1} of {s.ids.length}
              </small>
              <div className="row">
                <Button
                  variant="ghost"
                  aria-pressed={a.flag}
                  onClick={() => set({ flag: !a.flag })}
                >
                  <I name="flag" fill={a.flag} />
                  {a.flag ? "Flagged" : "Flag"}
                </Button>
                <Save on={saved.includes(id)} click={() => save(id)} />
              </div>
            </div>
            <div className="meter">
              <i style={{ width: (filled / s.ids.length) * 100 + "%" }} />
            </div>
            <motion.div
              key={id}
              initial={{ opacity: 0.1, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
            >
              <small>
                {S[q.sid].name} · {T[q.tid].name} {q.part === undefined && " · " + q.level}
              </small>
              {!item ? (
                loadStatus
              ) : (
                <>
                  <Prompt q={item} />
                  {item.options ? (
                    <div className={"choices" + (item.visual ? " pictorial" : "")}>
                      {Object.entries(item.options).map(([key, text]) => (
                        <button
                          key={key}
                          disabled={locked}
                          aria-pressed={a.text === key}
                          className={
                            locked && key === q.key ? "yes" : locked && a.text === key ? "no" : ""
                          }
                          onClick={() => set({ text: a.text === key ? "" : key })}
                        >
                          {!item.letters && <span>{key}</span>}
                          <span>
                            <Formula text={text} />
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <label className="answer">
                      <span>Your answer</span>
                      <input
                        aria-label="Your answer"
                        autoComplete="off"
                        spellCheck="false"
                        value={a.text}
                        maxLength={800}
                        disabled={locked}
                        placeholder={
                          q.type === "numerical"
                            ? "Enter a number or fraction"
                            : "Type your answer here"
                        }
                        onChange={(e) => set({ text: e.target.value })}
                      />
                      {!locked && (
                        <small>
                          {q.type === "numerical"
                            ? "Use the requested units. You can omit the unit or % symbol."
                            : "You can self-mark equivalent wording during review."}
                        </small>
                      )}
                    </label>
                  )}
                  {locked && <Solution q={item} a={a} mark={(manual) => set({ manual })} />}
                </>
              )}
            </motion.div>
            <div className="round-buttons">
              <Button variant="outline" disabled={!s.at} onClick={() => go(s.at - 1)}>
                Previous
              </Button>
              {!locked && a.text && (
                <Button variant="ghost" onClick={() => set({ text: "" })}>
                  Clear
                </Button>
              )}
              <Primary click={advance}>
                {check
                  ? "Check answer"
                  : last
                    ? "Finish session"
                    : a.text.trim()
                      ? "Next question"
                      : "Skip"}
              </Primary>
            </div>
          </section>
          <small className="keys">
            Use 1–4 to choose an option. Use the left and right keys to navigate.
          </small>
        </div>
        <div className="panel navigator">
          <h3>{s.label}</h3>
          <small>
            {filled} answered · {s.ids.length - filled} left
          </small>
          <div className="map">
            {s.ids.map((i, k) => {
              const e = s.answers[i];
              return (
                <button
                  key={i}
                  aria-current={k === s.at ? "step" : undefined}
                  title={"Question " + (k + 1) + (e?.flag ? " · flagged" : "")}
                  className={e?.checked ? status(Q[i], e) : e?.text.trim() ? "answered" : ""}
                  onClick={() => go(k)}
                >
                  {k + 1}
                  {e?.flag && <i />}
                </button>
              );
            })}
          </div>
          <small>
            {s.instant ? "Instant answers" : "Answers after submission"}
            {s.penalty ? " · Negative marking" : ""}
          </small>
        </div>
      </div>
      {confirm && (
        <Modal
          title="Finish this session?"
          hint={
            filled === s.ids.length
              ? "You’ve answered every question."
              : count(s.ids.length - filled, "question") + " will be marked as skipped."
          }
          close={() => setConfirm(false)}
        >
          <div className="actions">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep practising
            </Button>
            <Button onClick={finish}>Submit session</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function Results({
  s,
  saved,
  save,
  change,
  retry,
  back,
}: { retry: (ids: string[]) => void; back: () => void } & Marks) {
  const [filter, choose] = useState("All");
  const [limit, more] = useState(10);
  const { correct, incorrect, skipped, flagged, score, accuracy } = summary(s);
  const groups: Record<string, string[]> = {
    All: s.ids,
    Incorrect: incorrect,
    Skipped: skipped,
    Flagged: flagged,
    Correct: correct,
  };
  const timedOut = s.limit > 0 && (s.end || 0) >= s.started + s.limit * 1000;
  return (
    <div className="results">
      <div className="between">
        <button className="link" onClick={back}>
          Back to practice
        </button>
        <small>{date(s.started)}</small>
      </div>
      <h1>{timedOut ? "Time’s up" : s.label}</h1>
      <div className="panel report">
        <div className="metrics">
          {[
            [correct.length + "/" + s.ids.length, "Correct"],
            [accuracy + "%", "Attempt accuracy"],
            [score + " / " + s.ids.length * 2, "Score"],
            [clock(Math.round(((s.end || 0) - s.started) / 1000)), "Time taken"],
          ].map(([v, l]) => (
            <div key={l}>
              <strong>{v}</strong>
              <small>{l}</small>
            </div>
          ))}
        </div>
        <div className="meter">
          <i style={{ width: (correct.length / s.ids.length) * 100 + "%" }} />
          <i className="bad" style={{ width: (incorrect.length / s.ids.length) * 100 + "%" }} />
        </div>
        <small>
          +2 per correct answer · {s.penalty ? "−0.5" : "0"} per incorrect answer · 0 skipped.{" "}
          {s.ids.some((id) => s.answers[id]?.manual) ? "Includes self-marked answers." : ""}
        </small>
        <div className="row flex-wrap mt-5">
          {incorrect.length + skipped.length > 0 && (
            <Button onClick={() => retry([...incorrect, ...skipped])}>
              Retry missed & skipped
            </Button>
          )}
          <Button variant="outline" onClick={() => retry(s.ids)}>
            Try again
          </Button>
          <Button variant="outline" onClick={back}>
            New practice
          </Button>
        </div>
      </div>
      <h2>Review answers</h2>
      <div className="chips">
        {Object.entries(groups).map(([name, list]) => (
          <button key={name} onClick={() => choose(name)} aria-pressed={name === filter}>
            {name} ({list.length})
          </button>
        ))}
      </div>
      {!groups[filter].length && <p>No questions in this group.</p>}
      {groups[filter].slice(0, limit).map((id) => {
        const a = s.answers[id] || empty,
          q = Q[id];
        return (
          <Loaded key={id} id={id}>
            {(q) => (
              <article className="panel review">
                <div className="between">
                  <small>
                    {s.ids.indexOf(id) + 1}. {T[q.tid].name} {a.flag && "· Flagged"}
                  </small>
                  <Save on={saved.includes(id)} click={() => save(id)} />
                </div>
                <Prompt q={q} />
                {q.options && !q.letters && (
                  <div className="review-options">
                    {Object.entries(q.options).map(([opt, label]) => (
                      <span key={opt}>
                        {opt}. {label}
                      </span>
                    ))}
                  </div>
                )}
                <p>
                  Your answer ·{" "}
                  {q.options ? q.options[a.text] || "Skipped" : a.text.trim() || "Skipped"}
                </p>
                <Solution
                  q={q}
                  a={a}
                  mark={(manual) =>
                    change({ ...s, answers: { ...s.answers, [id]: { ...a, manual } } })
                  }
                />
              </article>
            )}
          </Loaded>
        );
      })}
      {limit < groups[filter].length && (
        <Button variant="outline" onClick={() => more(limit + 10)}>
          Show more answers
        </Button>
      )}
    </div>
  );
}
