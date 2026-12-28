"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MotionConfig, motion } from "framer-motion";
import Landing, { Head, type Jump as Screen } from "./landing";
import { byMode, challenge, T, type Mode } from "@/lib/engine";
import { I } from "./icons";
import { Button } from "./ui/button";
import { FindTopic } from "./find-topic";
import { Builder } from "./builder";
import { Round, Results } from "./session";
import { Notes, Progress, Saved } from "./library";
import { Modal, Toggle, RefLink } from "./shared";
import { openProfile } from "@/lib/storage";
import {
  Q,
  day,
  questions,
  topics,
  begin,
  progress,
  sample,
  toggle,
  initial,
  clean,
  type Profile,
  type Session,
  type Config,
} from "@/lib/engine";
function Support({ close }: { close: () => void }) {
  const id = process.env.NEXT_PUBLIC_UPI_ID,
    name = process.env.NEXT_PUBLIC_UPI_NAME,
    link = process.env.NEXT_PUBLIC_RAZORPAY_LINK;
  const url =
    "upi://pay?pa=" +
    encodeURIComponent(id || "") +
    "&pn=" +
    encodeURIComponent(name || "") +
    "&cu=INR";
  return (
    <Modal
      title="Support Pagemark"
      hint="One-time, optional support. All practice features stay free."
      close={close}
    >
      {id && (
        <div className="grid justify-items-center gap-3">
          <QRCodeSVG value={url} size={173} marginSize={3} />
          <strong>{name}</strong>
          <p>{id}</p>
          <Button asChild>
            <a href={url}>Open UPI app</a>
          </Button>
        </div>
      )}
      {link && (
        <Button asChild variant="outline">
          <a href={link} target="_blank" rel="noreferrer">
            Pay with Razorpay
          </a>
        </Button>
      )}
      <small>
        Confirm the recipient and amount in your payment app. Your bank or provider supplies the
        receipt. Pagemark does not confirm payments.
      </small>
    </Modal>
  );
}
export default function Desk({
  user = "guest",
  account,
}: {
  user?: string;
  account?: ReactNode;
}) {
  const [view, screen] = useState<Screen>("home"),
    [dialog, show] = useState("");
  const [cfg, configure] = useState<Config>(byMode("mock")),
    [record, select] = useState("");
  const [profile, update] = useState<Profile>(clean),
    [ready, setReady] = useState(false);
  const [warning, warn] = useState(""),
    [pending, replace] = useState<Session | null>(null);
  const store = useRef<Awaited<ReturnType<typeof openProfile>> | null>(null);
  const last = useRef<Profile | null>(null);
  const { history, active, saved } = profile,
    result = history.find((s) => s.id === record),
    { seen, missed } = progress(history);
  useEffect(() => {
    const shortcut = (ev: KeyboardEvent) => {
      if (
        view === "round" ||
        dialog ||
        document.querySelector('[role="dialog"]') ||
        ev.metaKey ||
        ev.ctrlKey ||
        ev.altKey ||
        ev.key !== "/" ||
        !ready
      )
        return;
      if (
        ev.target instanceof HTMLElement &&
        ev.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      ev.preventDefault();
      show("search");
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [view, dialog, ready]);
  function setup(mode: Mode, patch: Partial<Config> = {}) {
    configure({ ...byMode(mode), ...patch });
    go("practice");
  }
  function runDaily() {
    start(challenge(day(Date.now())), "Daily challenge", {
      ...byMode("mock"),
      size: 10,
      minutes: 10,
    });
  }
  function go(v: Screen) {
    screen(v);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  useEffect(() => {
    let here = true;
    openProfile(user)
      .then((db) => {
        if (!here) return;
        store.current = db;
        last.current = db.state === "pending" ? null : db.data;
        if (db.state !== "ok" && db.state !== "pending") warn(db.state);
        update(db.data);
        setReady(true);
      })
      .catch(() => {
        if (here) {
          warn("storage");
          setReady(true);
        }
      });
    return () => {
      here = false;
    };
  }, [user]);
  useEffect(() => {
    if (!ready || profile === last.current) return;
    last.current = profile;
    store.current?.save(profile, warn);
  }, [profile, ready]);
  function finish(s: Session) {
    const end = s.limit ? Math.min(s.started + s.limit * 1000, Date.now()) : Date.now();
    update((p) =>
      p.active?.id === s.id
        ? { ...p, active: null, history: [{ ...s, end }, ...p.history].slice(0, 100) }
        : p,
    );
    select(s.id);
    replace(null);
    show("");
    go("result");
  }
  useEffect(() => {
    if (!active?.limit) return;
    const expire = () => {
      if (Date.now() >= active.started + active.limit * 1000) finish(active);
    };
    expire();
    const interval = setInterval(expire, 250);
    document.addEventListener("visibilitychange", expire);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", expire);
    };
  }, [active]);
  function launch(s: Session) {
    update((p) => ({ ...p, active: { ...s, started: Date.now() } }));
    replace(null);
    go("round");
  }
  function start(ids: string[], title: string, c: Config) {
    if (!ids.length || !ready) return;
    const s = begin(ids, title, c);
    if (active) replace(s);
    else launch(s);
  }
  const save = (id: string) => update((p) => ({ ...p, saved: toggle(p.saved, id) }));
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.download = "pagemark-progress.json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const round = view === "round" && active,
    close = () => show(""),
    home = () => go("practice");
  return (
    <MotionConfig reducedMotion={profile.reduce ? "always" : "user"}>
      <div
        className={"desk" + (profile.large ? " large" : "") + (profile.reduce ? " still" : "")}
      >
        <Head
          setup={setup}
          view={view}
          go={go}
          show={show}
          account={account}
          label={active?.label}
        />
        <main className={view === "home" ? "home-main" : "shell"}>
          {warning && (
            <div className="warning" role="status">
              {warning === "storage"
                ? "Browser storage unavailable. This session is in memory only."
                : warning === "conflict"
                  ? "Newer account data exists. Export this device’s changes before reloading."
                  : "Account sync unavailable. Changes are local. Reload to retry."}
              <button className="link ml-3" onClick={exportData}>
                Export progress
              </button>
              {warning === "conflict" && (
                <button className="link ml-3" onClick={() => show("reload")}>
                  Use account data
                </button>
              )}
            </div>
          )}
          <motion.div
            key={view}
            initial={view === "home" || view === "practice" ? false : { opacity: 0.1, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.23, ease: "easeOut" }}
            inert={!ready}
          >
            {view === "home" && (
              <Landing
                daily={runDaily}
                saved={saved}
                save={save}
                go={go}
                show={show}
                setup={setup}
                resume={active ? () => go("round") : undefined}
              />
            )}
            {view === "practice" && (
              <Builder
                saved={saved}
                daily={runDaily}
                find={() => show("search")}
                c={cfg}
                setC={configure}
                missed={missed}
                seen={seen}
                start={start}
                resume={active ? () => go("round") : undefined}
                done={history.some(
                  (s) => s.label === "Daily challenge" && day(s.started) === day(Date.now()),
                )}
              />
            )}
            {view === "notes" && (
              <Notes
                practise={(tid) => {
                  setup("topics", {
                    selected: [tid],
                    format: "All",
                    ocr: T[tid].ids.every((id) => Q[id].ocr),
                  });
                }}
              />
            )}
            {view === "saved" && (
              <Saved
                ids={saved}
                save={save}
                home={home}
                start={(ids) =>
                  start(
                    sample(
                      ids.map((id) => Q[id]),
                      Math.min(ids.length, 100),
                    ),
                    "Saved questions",
                    cfg,
                  )
                }
              />
            )}
            {view === "progress" && (
              <Progress
                focus={(tid) => {
                  setup("topics", {
                    selected: [tid],
                    format: "All",
                    ocr: T[tid].ids.every((id) => Q[id].ocr),
                  });
                }}
                history={history}
                open={(s) => {
                  select(s.id);
                  go("result");
                }}
                revise={() => {
                  setup("errors");
                }}
                home={home}
              />
            )}
            {round && (
              <Round
                key={active.id}
                s={active}
                saved={saved}
                save={save}
                change={(s) => update((p) => (p.active?.id === s.id ? { ...p, active: s } : p))}
                exit={() => go("home")}
                finish={() => finish(active)}
              />
            )}
            {view === "result" && result && (
              <Results
                key={result.id}
                s={result}
                saved={saved}
                save={save}
                change={(s) =>
                  update((p) => ({
                    ...p,
                    history: p.history.map((item) => (item.id === s.id ? s : item)),
                  }))
                }
                retry={(ids) =>
                  start(ids, "Revision", {
                    ...cfg,
                    instant: result.instant,
                    penalty: result.penalty,
                    timed: !!result.limit,
                    minutes: result.limit / 60,
                  })
                }
                back={home}
              />
            )}
          </motion.div>
        </main>
        {view !== "home" && !round && (
          <footer className="shell">
            <span>Pagemark · SSC CGL</span>
            <div className="row">
              {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true" && (
                <button onClick={() => show("support")}>Support Pagemark</button>
              )}
              <button onClick={() => show("sources")}>About the questions</button>
            </div>
          </footer>
        )}
        {process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true" && dialog === "support" && (
          <Support close={close} />
        )}
        {dialog === "search" && (
          <FindTopic
            close={close}
            choose={(ids) => {
              setup("topics", {
                selected: ids,
                format: "All",
                ocr: ids.length === 1 && T[ids[0]].ids.every((id) => Q[id].ocr),
              });
              close();
            }}
          />
        )}
        {dialog === "sources" && (
          <Modal title="About the questions" close={close}>
            <p>
              Of 24,299 records in the uploaded question bank, 21,525 have a book key. The 2,774
              unresolved answers are excluded. Scanned English questions that require OCR review
              are off by default.
            </p>
            <p>
              Exam years refer to printed dates. Only entries labelled SSC CGL appear in the CGL
              filter. The mock tests mix practice material and book questions, including other
              exams. Book keys have not been checked against official SSC keys.
            </p>
            <p>
              Lucent GK is a reference. The {questions.length.toLocaleString("en-IN")} additional
              practice exercises include General Awareness questions. See each solution for its
              source. The study library includes {topics.length} revision notes.
            </p>
            <RefLink id="RES-SSC" />
            <Button
              onClick={() => {
                close();
                go("notes");
              }}
            >
              Browse notes and resources
            </Button>
          </Modal>
        )}
        {dialog === "settings" && (
          <Modal
            title="Settings"
            hint={
              user === "guest"
                ? "Progress is saved in this browser on this device."
                : "Progress syncs to your account. A copy is stored in this browser."
            }
            close={close}
          >
            <Toggle
              label="Larger question text"
              on={profile.large}
              set={(large) => update((p) => ({ ...p, large }))}
            />
            <Toggle
              label="Reduce motion"
              on={profile.reduce}
              set={(reduce) => update((p) => ({ ...p, reduce }))}
            />
            <Button variant="outline" onClick={exportData}>
              <I name="download" />
              Export progress
            </Button>
            <Button variant="ghost" onClick={() => show("reset")}>
              Clear progress
            </Button>
          </Modal>
        )}
        {["reset", "reload"].includes(dialog) && (
          <Modal
            title={dialog === "reset" ? "Clear all progress?" : "Discard local changes?"}
            hint={
              dialog === "reset"
                ? "Your sessions, bookmarks and settings will be erased for this profile."
                : "Your unsynced local changes will be lost."
            }
            close={close}
          >
            <div className="actions">
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (dialog === "reload") {
                    void store.current?.useCloud();
                    return;
                  }
                  update({ ...clean });
                  configure(byMode("mock"));
                  close();
                  home();
                }}
              >
                Confirm
              </Button>
            </div>
          </Modal>
        )}
        {pending && (
          <Modal
            title="Replace your open session?"
            hint="Starting this round will discard your unfinished answers. You can resume the open round instead."
            close={() => replace(null)}
          >
            <div className="actions">
              <Button
                variant="outline"
                onClick={() => {
                  replace(null);
                  go("round");
                }}
              >
                Resume session
              </Button>
              <Button onClick={() => launch(pending)}>Replace session</Button>
            </div>
          </Modal>
        )}
      </div>
    </MotionConfig>
  );
}
