"use client";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { I } from "./icons";
import { Dots } from "./dots";
import { ShimmerButton } from "./magicui/shimmer-button";
import {
  Q,
  S,
  T,
  catalog,
  questions,
  byYear,
  yearOf,
  bookQuestions,
  chapterTopics,
  subjectsCore,
  deduplicate,
  type Config,
  type Mode,
} from "@/lib/engine";
export type Jump = "home" | "practice" | "progress" | "notes" | "saved" | "round" | "result";
type NavProps = {
  go: (where: Jump) => void;
  setup: (mode: Mode, change?: Partial<Config>) => void;
  show: (dialog: string) => void;
};
type Props = NavProps & {
  resume?: () => void;
  saved: string[];
  save: (id: string) => void;
  daily: () => void;
};
const fmt = (n: number) => n.toLocaleString("en-IN");
const names = ["Quantitative Aptitude", "Reasoning", "English", "General Awareness"];
function Brand({ click }: { click: () => void }) {
  return (
    <button onClick={click} className="wordmark" aria-label="Pagemark home">
      <I name="book" size={29} fill />
      Pagemark
    </button>
  );
}
export function Head({
  go,
  setup,
  show,
  view,
  account,
  label,
}: { view: Jump; account?: ReactNode; label?: string } & NavProps) {
  const [dark, theme] = useState(false),
    [menu, toggle] = useState(false);
  useEffect(() => {
    try {
      theme(localStorage.getItem("pm:theme") === "dark");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("night", dark);
  }, [dark]);
  useEffect(() => {
    toggle(false);
  }, [view]);
  const action = (fn: () => void) => () => {
    toggle(false);
    fn();
  };
  const home = view === "home",
    round = view === "round";
  const links: [string, () => void][] = [
    ["Mock tests", () => setup("mock")],
    ["Chapters", () => setup("topics")],
    ["Study notes", () => go("notes")],
    ["By year", () => setup("year")],
    ["Progress", () => go("progress")],
    ["Saved questions", () => go("saved")],
    ["Find a topic", () => show("search")],
    ["Settings", () => show("settings")],
  ];
  return (
    <header className="sitehead">
      <div className="sitebar">
        <div className="identity">
          <Brand click={action(() => go("home"))} />
          <span className="qualifier">SSC CGL</span>
        </div>
        {round ? (
          <span className="headlabel">{label}</span>
        ) : (
          <nav className="primarynav">
            {links.slice(0, 3).map(([l, fn]) => (
              <button key={l} onClick={action(fn)}>
                {l}
              </button>
            ))}
          </nav>
        )}
        <div className="headright">
          {!round && (
            <button className="progressnav" onClick={action(() => go("progress"))}>
              <I name="progress" size={19} />
              Progress
            </button>
          )}
          <button
            className="daynight"
            title={dark ? "Light mode" : "Dark mode"}
            aria-label={dark ? "Light mode" : "Dark mode"}
            onClick={() => {
              try {
                localStorage.setItem("pm:theme", dark ? "light" : "dark");
              } catch {}
              theme(!dark);
            }}
          >
            <span />
          </button>
          {home ? (
            <button className="blackpill topstart" onClick={action(() => setup("mock"))}>
              Start test
            </button>
          ) : (
            <button
              aria-label="Settings"
              className="headico"
              onClick={action(() => show("settings"))}
            >
              <I name="settings" />
            </button>
          )}
          {!home && !round && (
            <button
              aria-label="Saved questions"
              className="headico"
              onClick={action(() => go("saved"))}
            >
              <I name="saved" fill={view === "saved"} />
            </button>
          )}
          {account}
          {!round && (
            <button
              className="menuicon"
              aria-expanded={menu}
              aria-label="Menu"
              onClick={() => toggle(!menu)}
            >
              <I name={menu ? "close" : "menu"} />
            </button>
          )}
        </div>
        {menu && (
          <div className="menulist">
            {links.map(([l, fn]) => (
              <button key={l} onClick={action(fn)}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
function Call({ children, click }: { children: ReactNode; click: () => void }) {
  return (
    <ShimmerButton
      background="var(--solid)"
      shimmerColor="#85adff"
      className="herocta"
      shimmerSize="1px"
      shimmerDuration="6s"
      onClick={click}
    >
      {children}
    </ShimmerButton>
  );
}
const demo = [
  ...catalog.demo.map((d) => ({ ...Q[d.id], ...d })),
  ...questions.filter((q) => q.sid === "GA" && q.options).slice(0, 7),
];
const bySub = subjectsCore.map((sid) => demo.filter((q) => q.sid === sid));
const reasons: Record<string, string> = {
  "MA-17-0072": "The difference is 8% of the number. Divide 0.8 by 0.08 to get 10.",
  "MA-17-0076": "Three quarters minus two thirds is one twelfth. Multiply 20 by 12 to get 240.",
  "MA-17-0078": "40% of 80 is 32. Adding that to 80 gives 112.",
  "MA-17-0082": "Divide 72,600 by 1.10 twice to get 60,000.",
  "MA-17-0086": "30% of the number is 120. Dividing 120 by 0.30 gives 400.",
  "MA-17-0087": "The mixture still contains 48 litres of water, now in 100 litres of mixture.",
  "RE-01-0001": "The pascal measures pressure. The watt measures power.",
  "EN-AZ01-0001": "To abrogate a law is to repeal it.",
  "EN-OWS-0001": "Introspection means examining your own thoughts and feelings.",
  "EN-OWS-0002": "An anecdote is a short account of a real incident.",
};
function Trial({ saved, save, setup }: Pick<Props, "saved" | "save" | "setup">) {
  const [sub, swap] = useState(0),
    [i, idx] = useState(0),
    [choice, pick] = useState("");
  const group = bySub[sub],
    q = group[i % group.length],
    star = saved.includes(q.id);
  const change = (index: number) => {
    swap(index);
    pick("");
    idx(0);
  };
  const topic = T[q.tid];
  return (
    <div className="frame" id="try">
      <div className="demo-box">
        <div className="demo-head">
          <div className="trialtabs" role="group" aria-label="Sample subjects">
            {names.map((l, index) => (
              <button key={l} onClick={() => change(index)} aria-pressed={sub === index}>
                {l}
              </button>
            ))}
          </div>
          <button
            aria-label={star ? "Remove bookmark" : "Bookmark question"}
            title="Bookmark question"
            aria-pressed={star}
            onClick={() => save(q.id)}
            className="demomark"
          >
            <I name="saved" size={19} fill={star} />
          </button>
        </div>
        <motion.div
          className="demobody"
          key={q.id}
          initial={{ opacity: 0.8, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="demoinfo">
            <span>{topic.name}</span>
            <i />
            {q.exam
              ? "SSC CGL " + yearOf(q) + " · " + q.exam.split("(").at(-1)?.replace(")", "")
              : "Practice question"}
          </div>
          <p className="stem">{q.text}</p>
          <div className="trialchoices">
            {Object.entries(q.options!).map(([k, text]) => (
              <button
                key={k}
                aria-pressed={k === choice}
                onClick={() => pick(k)}
                className={choice ? (k === q.key ? "good" : k === choice ? "wrong" : "") : ""}
              >
                <span>{k}</span>
                {text}
                {choice && k === q.key && <I name="check" size={18} />}
              </button>
            ))}
          </div>
          {choice && (
            <p role="status" className="trialanswer">
              <b>{choice === q.key ? "Correct." : "The answer is " + q.key + "."}</b>{" "}
              {reasons[q.id] || q.explanation}
            </p>
          )}
          <div className="demofoot">
            <button
              className="outlinepill"
              onClick={() => setup("topics", { selected: [q.tid] })}
            >
              Practise this topic
            </button>
            {group.length > 1 ? (
              <button
                className="demo-next"
                onClick={() => {
                  idx((i + 1) % group.length);
                  pick("");
                }}
              >
                Next question
              </button>
            ) : (
              <button className="demo-next" onClick={() => change((sub + 1) % 4)}>
                Next subject
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
function Intro({
  children,
  copy,
  button,
  click,
}: {
  children: ReactNode;
  copy: string;
  button?: string;
  click?: () => void;
}) {
  return (
    <div className="divider">
      <div className="rail section-intro">
        <div>
          <h2>{children}</h2>
          <p>{copy}</p>
        </div>
        {button && (
          <button className="outlinepill" onClick={click}>
            {button}
          </button>
        )}
      </div>
    </div>
  );
}
const years = byYear(true);
const features = [
  [
    "Build your own test",
    "Pick chapters across subjects, set a time limit and choose how many questions to attempt.",
  ],
  [
    "Review every attempt",
    "See your score, check the answer key and revisit the questions you skipped or got wrong.",
  ],
  [
    "Switch off the clock",
    "Work through a tricky chapter at your own pace. Check each answer as you go.",
  ],
  [
    "Keep a shortlist",
    "Bookmark any question and come back to it later, or turn your saved questions into a test.",
  ],
  [
    "Try a daily set",
    "Take a fresh set of ten questions across four subjects each day. You get ten minutes.",
  ],
];
function Years({ setup }: Pick<Props, "setup">) {
  const [year, set] = useState(years[0]);
  const all = deduplicate(bookQuestions.filter((q) => q.cgl && yearOf(q) === year));
  return (
    <div className="rail section-area">
      <div className="dotwall">
        <div className="yearbox">
          <div className="yearhead">
            <div className="lamps">
              <i />
              <i />
              <i />
            </div>
            <div className="yeartabs">
              {years.map((y) => (
                <button key={y} aria-pressed={year === y} onClick={() => set(y)}>
                  {y}
                </button>
              ))}
            </div>
          </div>
          <div className="yearbody">
            <h3>SSC CGL {year}</h3>
            <p>{fmt(all.length)} questions after removing matched repeats</p>
            {["QA", "GI"].map((id) => {
              const n = all.filter((q) => q.sid === id).length;
              return n ? (
                <button key={id} onClick={() => setup("year", { year, subjects: [id] })}>
                  {S[id].name}
                  <span>{fmt(n)}</span>
                </button>
              ) : null;
            })}
          </div>
          <div className="yearfoot">
            <button onClick={() => setup("year", { year })}>Practise {year} questions</button>
          </div>
        </div>
      </div>
    </div>
  );
}
function ChapterList({ setup }: Pick<Props, "setup">) {
  const [active, select] = useState("QA");
  return (
    <div className="rail indexarea">
      {subjectsCore.map((sid) => {
        const topics = chapterTopics.filter(
          (t) => t.sid === sid && t.ids.some((id) => !Q[id].ocr),
        );
        const open = active === sid;
        return (
          <div className="indexrow" key={sid}>
            <button
              aria-expanded={open}
              className="indexbutton"
              onClick={() => select(open ? "" : sid)}
            >
              <i />
              {S[sid].name}
              <small>{topics.length} topics</small>
              <I name={open ? "up" : "down"} />
            </button>
            {open && (
              <div className="indexgrid">
                {topics.map((t) => (
                  <button key={t.id} onClick={() => setup("topics", { selected: [t.id] })}>
                    {t.name}
                    <span>
                      {fmt(deduplicate(t.ids.map((id) => Q[id]).filter((q) => !q.ocr)).length)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export default function Landing(props: Props) {
  const { setup, go, show, daily, resume, saved } = props;
  const build = () => setup("mock"),
    chapters = () => setup("topics"),
    year = () => setup("year");
  const links: [string, [string, () => void][]][] = [
    [
      "Practice",
      [
        ["Mock tests", build],
        ["By chapter", chapters],
        ["By year", year],
      ],
    ],
    [
      "Quick sets",
      [
        ["Daily challenge", daily],
        ["Random mix", () => setup("mix")],
        ["Mistakes", () => setup("errors")],
      ],
    ],
    [
      "Study",
      [
        ["Study notes", () => go("notes")],
        ["Find a topic", () => show("search")],
        ["Question sources", () => show("sources")],
      ],
    ],
    [
      "Your space",
      [
        ["Progress", () => go("progress")],
        ["Saved questions", () => go("saved")],
        ["Settings", () => show("settings")],
      ],
    ],
  ];
  return (
    <div className="landing">
      <div className="rail lead">
        <motion.div
          initial={{ y: 5 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.38 }}
          className="introtext"
        >
          <div className="byline">
            Exam practice by <button onClick={() => show("sources")}>Pagemark</button>
          </div>
          <h1>
            SSC CGL mock tests
            <br />
            by <em>chapter or year</em>
          </h1>
          <p className="leadcopy">
            Choose a chapter, revisit past exam questions or mix all four subjects. Take a timed
            mock test or practise at your own pace.
          </p>
          <div className="herolinks">
            <Call click={resume || build}>{resume ? "Resume test" : "Start a mock test"}</Call>
            <button className="outlinepill" onClick={chapters}>
              Browse chapters
            </button>
          </div>
        </motion.div>
        <Trial {...props} />
      </div>
      <section id="features">
        <Intro copy="Set up a full mock test, focus on one chapter or repeat questions you missed. Your progress is saved as you practise.">
          Practice <em>on your terms.</em>
        </Intro>
        <div className="rail section-area">
          <div className="features">
            {features.map(([title, desc], i) => (
              <motion.button
                key={title}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
                onClick={
                  [chapters, () => go("progress"), () => setup("mix"), () => go("saved"), daily][
                    i
                  ]
                }
              >
                <h3>{title}</h3>
                <p>{desc}</p>
                {i < 2 && <Dots kind={i === 0 ? "paper" : "score"} />}
              </motion.button>
            ))}
          </div>
        </div>
      </section>
      <section id="years">
        <Intro
          button="Browse years"
          click={year}
          copy="Filter questions by the exam date printed in the books. Each set draws from the selected year and may combine several shifts."
        >
          Practise <em>by year.</em>
        </Intro>
        <Years setup={setup} />
      </section>
      <section id="chapters">
        <Intro
          button="Choose chapters"
          click={chapters}
          copy="Pick a topic below for a focused session, or combine several in the test builder. Counts exclude questions awaiting OCR review."
        >
          Explore <em>the chapters.</em>
        </Intro>
        <ChapterList setup={setup} />
      </section>
      <section id="guide">
        <Intro
          button="Study notes"
          click={() => go("notes")}
          copy="Look up a concept, check how marks are calculated or open your saved questions for another attempt."
        >
          Before <em>your test.</em>
        </Intro>
        <div className="rail faq">
          {[
            [
              "How does scoring work?",
              "Each correct answer earns two marks. With negative marking on, a wrong answer costs half a mark. Skipped questions score zero. Accuracy uses only the questions you attempted.",
            ],
            [
              "Where do the questions come from?",
              "The five uploaded books contain 24,299 question records and a general knowledge reference. We exclude 2,774 unresolved answers. Scanned English items needing review are optional. General Awareness practice comes from the separate study library.",
            ],
            [
              "Is this a complete past exam paper?",
              "No. Year sets combine questions with printed exam dates. Full practice tests sample from four subjects. The answer keys come from the books and have not been independently verified by SSC.",
            ],
            [
              "Can I leave a test and come back?",
              "Yes. Save and exit to resume from this browser. The clock continues running on timed tests, even when you leave the page.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <I name="down" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="closing">
        <div className="rail closecontent">
          <div>
            <h2>Ten questions today.</h2>
            <p>Try a ten-minute challenge across all four subjects.</p>
            <div className="herolinks">
              <Call click={daily}>Start daily challenge</Call>
              <button className="outlinepill" onClick={build}>
                Build a test
              </button>
            </div>
          </div>
          <Dots kind="circle" />
        </div>
      </section>
      <footer className="landingfoot">
        <div className="rail footarea">
          <Brand click={() => go("home")} />
          <p>
            Independent study for SSC CGL.
            <br />
            Practice sets, chapter notes and test history in one place.
          </p>
          <div className="footcols">
            {links.map(([name, items]) => (
              <div key={name}>
                <h3>{name}</h3>
                {items.map(([l, fn]) => (
                  <button key={l} onClick={fn}>
                    {l}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="wordarea">
          <Dots kind="word" />
          <p className="footcredit text-center mt-3">
            Made with 💙 by <a href="https://tier3guy.com" target="_blank" rel="noopener noreferrer" className="underline">tier3guy</a>.
          </p>
        </div>
      </footer>
      <button className="savelink" onClick={() => go("saved")}>
        <I name="saved" size={16} fill />
        Saved{saved.length ? " · " + saved.length : ""}
      </button>
    </div>
  );
}
