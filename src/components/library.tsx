import { useState, useEffect } from "react";
import { I, SymbolIcon } from "./icons";
import { Button } from "./ui/button";
import { Solution, Loaded, Prompt } from "./session";
import { Save, RefLink, Formula, Search } from "./shared";
import {
  Q,
  T,
  S,
  count,
  subjects,
  topics,
  date,
  refs,
  progress,
  status,
  summary,
  type Session,
} from "@/lib/engine";
export function Notes({ practise }: { practise: (tid: string) => void }) {
  const [term, set] = useState(""),
    [sid, select] = useState("All");
  const [tab, show] = useState(0),
    resources = tab === 1,
    [limit, extend] = useState(20);
  const query = term.trim().toLowerCase();
  const shown = topics.filter(
    (t) =>
      (sid === "All" || sid === t.sid) &&
      [t.name, t.note, t.chapter, t.topic, S[t.sid].name, ...t.glossary.map((g) => g.term)]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  const links = Object.entries(refs).filter(([, r]) =>
    [r.title, r.site, r.author].join(" ").toLowerCase().includes(query),
  );
  const n = resources ? links.length : shown.length;
  return (
    <div className="page">
      <h1>Study notes</h1>
      <p>Browse the 2026 syllabus, including topics that have no practice questions yet.</p>
      <div className="chips">
        {["Notes", "Resource index", "Lucent GK"].map((l, i) => (
          <button
            key={l}
            aria-pressed={tab === i}
            onClick={() => {
              show(i);
              extend(20);
              set("");
            }}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === 2 ? (
        <Reference />
      ) : (
        <>
          <div className="inputs">
            <Search
              value={term}
              set={(s) => {
                set(s);
                extend(20);
              }}
              placeholder={
                resources
                  ? "Search titles, authors or websites"
                  : "Search topics, chapters and notes"
              }
            />
            {!resources && (
              <select
                aria-label="Subject"
                value={sid}
                onChange={(e) => {
                  select(e.target.value);
                  extend(20);
                }}
              >
                <option value="All">All subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <small>{count(n, resources ? "resource" : "note")}</small>
          {!n && <p>No matches. Try a broader search.</p>}
          {resources ? (
            <div className="resources">
              {links.slice(0, limit).map(([id]) => (
                <RefLink key={id} id={id} />
              ))}
            </div>
          ) : (
            shown.slice(0, limit).map((t) => (
              <details className="note" key={t.id}>
                <summary>
                  <SymbolIcon id={t.sid} />
                  <span>
                    <small>
                      {S[t.sid].name} · {t.chapter}
                    </small>
                    <h3>{t.name}</h3>
                  </span>
                  <I name="down" />
                </summary>
                <article>
                  <small>{t.topic}</small>
                  <p>{t.note}</p>
                  {t.table && (
                    <div className="overflow-x-auto">
                      <table>
                        <thead>
                          <tr>
                            {t.table.columns.map((h) => (
                              <th key={h}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {t.table.rows.map((r, i) => (
                            <tr key={i}>
                              {r.map((x, j) => (
                                <td key={j}>{x}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {t.glossary.map((g) => (
                    <div key={g.term}>
                      <p>
                        <b>{g.term}</b> — {g.definition}
                      </p>
                      <RefLink id={g.resource_id} url={g.source_url} />
                    </div>
                  ))}
                  {t.ids.length ? (
                    <Button onClick={() => practise(t.id)}>
                      Practise this topic ({t.ids.length})
                    </Button>
                  ) : (
                    <small>Reading only · No embedded exercises</small>
                  )}
                  <details className="credit">
                    <summary>References & further reading</summary>
                    {t.sources.map((id) => (
                      <RefLink id={id} key={id} />
                    ))}
                  </details>
                </article>
              </details>
            ))
          )}
          {n > limit && (
            <Button className="mt-5" variant="outline" onClick={() => extend(limit + 20)}>
              Show more
            </Button>
          )}
        </>
      )}
    </div>
  );
}
export function Saved({
  ids,
  save,
  start,
  home,
}: {
  ids: string[];
  save: (id: string) => void;
  start: (ids: string[]) => void;
  home: () => void;
}) {
  const [term, set] = useState("");
  const [max, increase] = useState(10);
  const matches = ids
    .map((id) => Q[id])
    .filter((q) =>
      [q.text, T[q.tid].name, S[q.sid].name]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
    );
  return (
    <div className="page">
      <h1>Saved questions</h1>
      {!ids.length ? (
        <div className="empty">
          <I name="saved" size={31} />
          <h2>Keep tricky questions here</h2>
          <p>Use the bookmark beside any question during practice or review.</p>
          <Button onClick={home}>Choose topics</Button>
        </div>
      ) : (
        <>
          <div className="inputs">
            <Search value={term} set={set} placeholder="Filter by subject or topic" />
            <Button disabled={!matches.length} onClick={() => start(matches.map((q) => q.id))}>
              Practise {Math.min(100, matches.length)} saved
            </Button>
          </div>
          {!matches.length && <p>No matching questions.</p>}
          {matches.slice(0, max).map((q) => (
            <Loaded id={q.id} key={q.id}>
              {(q) => (
                <article className="panel review">
                  <div className="between">
                    <small>
                      {S[q.sid].name} · {T[q.tid].name}
                    </small>
                    <Save on click={() => save(q.id)} />
                  </div>
                  <Prompt q={q} />
                  {q.options && !q.letters && (
                    <p>
                      {Object.entries(q.options)
                        .map(([k, v]) => k + ". " + v)
                        .join(" · ")}
                    </p>
                  )}
                  <details className="credit">
                    <summary>Show solution</summary>
                    <Solution q={q} />
                  </details>
                </article>
              )}
            </Loaded>
          ))}
          {matches.length > max && <Button onClick={() => increase(max + 10)}>Show more</Button>}
        </>
      )}
    </div>
  );
}
export function Progress({
  history,
  open,
  revise,
  home,
  focus,
}: {
  focus: (tid: string) => void;
  history: Session[];
  open: (s: Session) => void;
  revise: () => void;
  home: () => void;
}) {
  const { stats, missed, seen } = progress(history);
  const performance: Record<string, { n: number; correct: number }> = {};
  for (const s of history)
    for (const id of s.ids) {
      const result = status(Q[id], s.answers[id]);
      if (result === "skipped") continue;
      const metric = (performance[Q[id].tid] ??= { n: 0, correct: 0 });
      metric.n++;
      if (result === "correct") metric.correct++;
    }
  const weak = Object.entries(performance)
    .filter(([, a]) => a.n !== a.correct)
    .sort(([, a], [, b]) => a.correct / a.n - b.correct / b.n || b.n - a.n)
    .slice(0, 5);
  const vals = Object.values(stats),
    answered = vals.reduce((n, v) => n + v.total, 0);
  return (
    <div className="page">
      <h1>Your progress</h1>
      {!history.length ? (
        <div className="empty">
          <I name="correct" size={35} />
          <h2>Your first session starts here</h2>
          <p>Finish a round to see accuracy, recent sessions and mistakes by subject.</p>
          <Button onClick={home}>Start practising</Button>
        </div>
      ) : (
        <>
          <p>
            {count(history.length, "session")} · {count(seen.size, "unique question")} attempted ·{" "}
            {answered
              ? Math.round((vals.reduce((n, v) => n + v.correct, 0) / answered) * 100)
              : 0}
            % attempt accuracy
          </p>
          <div className="panel report">
            {Object.entries(stats).map(([id, v]) => (
              <div key={id} className="stat">
                <SymbolIcon id={id} />
                <div>
                  <div className="between">
                    <strong>{S[id].name}</strong>
                    <small>
                      {v.correct}/{v.total} correct
                    </small>
                  </div>
                  <div className="meter">
                    <i style={{ width: (v.correct / v.total) * 100 + "%" }} />
                  </div>
                </div>
              </div>
            ))}
            {missed.length > 0 && (
              <Button onClick={revise}>Review {count(missed.length, "mistake")}</Button>
            )}
          </div>
          {weak.length > 0 && (
            <>
              <h2>Topics to revisit</h2>
              <small>Lowest accuracy across your recent attempts</small>
              <div className="weak-list">
                {weak.map(([tid, r]) => (
                  <button key={tid} onClick={() => focus(tid)}>
                    <span>
                      <strong>{T[tid].name}</strong>
                      <small>
                        {r.correct} of {r.n} correct · {S[T[tid].sid].name}
                      </small>
                    </span>
                    <span className="link">Practise topic</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <h2>Session history</h2>
          <small>Up to 100 recent sessions. Skips are excluded from attempt accuracy.</small>
          {history.map((s) => (
            <button className="history" key={s.id} onClick={() => open(s)}>
              <span>
                <strong>{s.label}</strong>
                <small>
                  {date(s.started)} · {s.limit ? "Timed" : "Untimed"}
                </small>
              </span>
              <span>
                {summary(s).correct.length} / {s.ids.length} correct
              </span>
            </button>
          ))}
        </>
      )}
    </div>
  );
}
type GKPage = { chapter: string; source_page: number; text: string };
function Reference() {
  const [pages, setPages] = useState<GKPage[]>([]),
    [fail, error] = useState(false),
    [retry, again] = useState(0),
    [term, set] = useState(""),
    [chapter, pick] = useState("All"),
    [n, expand] = useState(15);
  useEffect(() => {
    const ac = new AbortController();
    fetch("/qbank/reference.json", { signal: ac.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setPages)
      .catch(() => {
        if (!ac.signal.aborted) error(true);
      });
    return () => ac.abort();
  }, [retry]);
  const found = pages.filter(
    (p) =>
      (chapter === "All" || chapter === p.chapter) &&
      (String(p.source_page) === term.trim() ||
        p.text.toLowerCase().includes(term.toLowerCase().trim())),
  );
  return (
    <div>
      <div className="inputs">
        <Search
          value={term}
          set={(s) => {
            expand(15);
            set(s);
          }}
          placeholder="Find text or a PDF page"
        />
        <select
          aria-label="GK chapter"
          value={chapter}
          onChange={(e) => {
            pick(e.target.value);
            expand(15);
          }}
        >
          <option value="All">All chapters</option>
          {[...new Set(pages.map((p) => p.chapter))].map((ch) => (
            <option key={ch}>{ch}</option>
          ))}
        </select>
      </div>
      {fail ? (
        <button
          className="link"
          onClick={() => {
            again(retry + 1);
            error(false);
          }}
        >
          Retry loading GK
        </button>
      ) : !pages.length ? (
        <p>Loading pages…</p>
      ) : (
        <>
          <small>
            {found.length} pages · Scanned text may contain recognition errors. Check dates and
            tables against the book.
          </small>
          {found.slice(0, n).map((p) => (
            <details className="refpage" key={p.source_page}>
              <summary>
                {p.chapter} · Page {p.source_page}
                <I name="down" />
              </summary>
              <p className="refcopy">{p.text}</p>
            </details>
          ))}
          {n < found.length && (
            <Button className="mt-5" variant="outline" onClick={() => expand(n + 15)}>
              Show more
            </Button>
          )}
        </>
      )}
    </div>
  );
}
