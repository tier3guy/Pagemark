"use client";
import { useState, useRef, useEffect } from "react";
import { I, SymbolIcon } from "./icons";
import { Modal } from "./shared";
import { count, order, allTopics as playable, S } from "@/lib/engine";

type Properties = { close: () => void; choose: (ids: string[]) => void };
const catalog = order.flatMap((sid) => {
  const list = playable.filter((t) => t.sid === sid);
  return [
    {
      key: sid,
      sid,
      label: S[sid].name,
      context: "All topics",
      ids: list.map((t) => t.id),
      n: list.reduce((n, t) => n + t.ids.length, 0),
      words: "",
    },
    ...list.map((t) => ({
      key: t.id,
      sid,
      label: t.name,
      context: t.chapter,
      ids: [t.id],
      n: t.ids.length,
      words: t.topic,
    })),
  ];
});
const clean = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function FindTopic({ close, choose }: Properties) {
  const [term, search] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const query = clean(term);
  const results = query
    ? catalog
        .filter((r) => {
          const haystack = clean([r.label, r.context, r.words, S[r.sid].name].join(" "));
          return query.split(" ").every((w) => haystack.includes(w));
        })
        .sort(
          (a, b) =>
            Number(clean(b.label).includes(query)) - Number(clean(a.label).includes(query)),
        )
    : catalog.filter((r) => r.key === r.sid);
  useEffect(() => {
    listRef.current?.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor, term]);
  return (
    <Modal
      title="Find a topic"
      hint="Select a subject or topic to set up a focused practice session."
      close={close}
    >
      <div className="search">
        <I name="search" />
        <input
          autoFocus
          aria-label="Search practice topics"
          placeholder="Search subjects, chapters or topics"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="matches"
          aria-expanded
          aria-activedescendant={results[cursor] ? "match-" + results[cursor].key : undefined}
          value={term}
          onChange={(e) => {
            search(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (!results.length) return;
            if (e.key === "Enter") {
              e.preventDefault();
              choose(results[cursor].ids);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setCursor(
                (i) => (i + results.length + (e.key === "ArrowDown" ? 1 : -1)) % results.length,
              );
            }
          }}
        />
        {term && (
          <button
            aria-label="Clear search"
            onClick={() => {
              setCursor(0);
              search("");
            }}
          >
            <I name="close" size={18} />
          </button>
        )}
      </div>
      <div
        className="matches"
        id="matches"
        ref={listRef}
        role="listbox"
        aria-label="Practice topics"
      >
        {results.map((r, i) => (
          <button
            role="option"
            type="button"
            key={r.key}
            id={"match-" + r.key}
            aria-selected={cursor === i}
            onFocus={() => setCursor(i)}
            onClick={() => choose(r.ids)}
          >
            <SymbolIcon id={r.sid} />
            <span>
              {r.label}
              <small>
                {r.context} · {count(r.n, "question")}
              </small>
            </span>
          </button>
        ))}
      </div>
      {!results.length && (
        <div className="no-match">
          No practice questions match this search. Try a different topic or look in Study notes.
        </div>
      )}
    </Modal>
  );
}
