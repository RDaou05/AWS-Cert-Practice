import { useState, useEffect, lazy, Suspense, useRef } from "react";
import { createRoot } from "react-dom/client";
import * as I from "lucide-react";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import { Frame, sections } from "./Frame";
import "./style.css";
import {
  exams,
  course,
  day,
  defaults,
  type Progress,
  type Props,
} from "./data";
import { title, bankFor } from "./bank";
import { Home, Guide } from "./Home";
const Workspace = lazy(() => import("./Workspace"));
import Curriculum from "./Curriculum";
import "./work.css";
const Study = lazy(() => import("./Study"));
const Quiz = lazy(() => import("./Quiz"));
const pages = [
  ...sections.map(([n]) => n),
  "Lesson",
  "Quick quiz",
  "Mock Exams",
  "Settings",
];
function route() {
  let r: string[];
  try {
    r = decodeURIComponent(location.hash.slice(1)).split("/");
  } catch {
    return { page: "Learn", key: "" };
  }
  if (r[0] === "Learning path") r[0] = "Curriculum";
  return { page: pages.includes(r[0]) ? r[0] : "Learn", key: r[1] || "" };
}
function read<T>(k: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem(k)!) ?? d;
  } catch {
    return d;
  }
}
function App() {
  const [code, setCode] = useState(read("exam", "CLF-C02")),
    [data, setData] = useState(read<Record<string, Progress>>("cm1", {})),
    [dark, setDark] = useState(read("dark", false)),
    [modal, open] = useState(""),
    [search, query] = useState(""),
    [{ page, key }, navigate] = useState(route),
    [error, setError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  let exam = exams.find((e) => e.code === code) || exams[4],
    all = course(exam),
    tasks = all.filter((t) => t.lesson),
    p = { ...defaults, ...data[code] },
    bank = bankFor(code);
  function save(v: Partial<Progress>) {
    setData((d) => ({ ...d, [code]: { ...defaults, ...d[code], ...v } }));
  }
  function go(name: string, k = "") {
    if (name === "Lesson" && k) save({ current: k });
    location.hash = encodeURIComponent(name) + (k ? "/" + k : "");
    navigate({ page: name, key: k });
    open("");
    window.scrollTo(0, 0);
  }
  function switchExam(c: string) {
    setCode(c);
    go("Learn");
  }
  useEffect(() => {
    if (modal) {
      query("");
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus();
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    try {
      localStorage.setItem("cm1", JSON.stringify(data));
      localStorage.setItem("exam", JSON.stringify(code));
      localStorage.setItem("dark", JSON.stringify(dark));
    } catch {
      setError(true);
    }
  }, [code, data, dark]);
  useEffect(() => {
    let f = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "k") {
          e.preventDefault();
          open("Search");
        }
      },
      h = () => {
        navigate(route());
        window.scrollTo(0, 0);
        open("");
      };
    window.addEventListener("keydown", f);
    window.addEventListener("hashchange", h);
    return () => {
      window.removeEventListener("keydown", f);
      window.removeEventListener("hashchange", h);
    };
  }, []);
  useEffect(() => {
    if (["Settings", "Learn", "Certifications"].includes(page)) return;
    let id = setInterval(() => {
      if (!document.hidden)
        setData((d) => {
          let a = d[code] || defaults;
          return {
            ...d,
            [code]: {
              ...a,
              history: { ...a.history, [day()]: (a.history[day()] || 0) + 10 },
            },
          };
        });
    }, 10000);
    return () => clearInterval(id);
  }, [page, code]);
  const props: Props = { p, save, exam, tasks, all, go };
  const results = [
    ...sections.map(([n, label]) => [label, n]),
    ...all.map((t) => [t.key + "  " + title(t), "Lesson", t.key]),
  ].filter(([label]) => label.toLowerCase().includes(search.toLowerCase()));
  let t = all.find((x) => x.key === (key || p.current)) || all[0];
  return (
    <div className={dark ? "dark shell" : "shell"}>
      <Frame
        {...props}
        dark={dark}
        toggle={() => setDark(!dark)}
        page={page}
        open={open}
      >
        {error && <p>Cannot save in this browser. Changes may be lost.</p>}
        <Suspense fallback={<progress />}>
          {page === "Learn" ? (
            <Home {...props} key={code} />
          ) : page === "Exam guide" ? (
            <Guide {...props} key={code + key} scope={key} />
          ) : page === "Curriculum" ? (
            <Curriculum {...props} key={code} />
          ) : page === "Lesson" ? (
            <Study key={code + t.key} {...props} t={t} />
          ) : ["Practice Questions", "Quick quiz", "Mock Exams"].includes(
              page,
            ) ? (
            <Quiz key={code + page + key} {...props} page={page} scope={key} />
          ) : page === "Settings" ? (
            <div className="panel">
              <h1>Settings</h1>
              <div className="setting">
                <h3>Appearance</h3>
                <button onClick={() => setDark(!dark)}>
                  {dark ? <I.Sun /> : <I.Moon />}Use {dark ? "light" : "dark"}{" "}
                  mode
                </button>
              </div>
              <div className="setting">
                <h3>Daily study goal</h3>
                <button onClick={() => go("Study Planner")}>
                  {p.minutes} min <I.Pencil />
                </button>
              </div>
              <div className="setting">
                <h3>Study data</h3>
                <a
                  download="cloudmaster.json"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(JSON.stringify(data))
                  }
                >
                  Export progress
                </a>
              </div>
              <p>
                Your notes, study history and lab settings are stored on this
                browser. Study time includes time on visible study pages.
              </p>
            </div>
          ) : page === "Certifications" ? (
            <div className="certlist">
              <div className="sectionhead">
                <h1>Certifications</h1>
                <button onClick={() => open("Switch certification")}>
                  <I.Search />
                  Find an exam
                </button>
              </div>
              {exams.map((e) => (
                <div className="certrow" key={e.code}>
                  <I.GraduationCap />
                  <div>
                    <small>
                      {e.code} · {e.level} · {e.status}
                    </small>
                    <h2>{e.name}</h2>
                    <p>
                      {e.minutes} min · {e.count} questions · ${e.usd} USD
                    </p>
                  </div>
                  <div className="row">
                    <a href={e.page} target="_blank" rel="noreferrer">
                      AWS details <I.ArrowUpRight />
                    </a>
                    <button
                      className={e.code === code ? "primary" : ""}
                      onClick={() => switchExam(e.code)}
                    >
                      {e.code === code ? "Continue" : "Study"} <I.ArrowRight />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="workspace">
              {page !== "Flashcards" && page !== "Virtual Labs" && (
                <h1>{sections.find(([n]) => n === page)?.[1] || page}</h1>
              )}
              <Workspace
                key={code + page + key}
                {...props}
                page={page}
                scope={key}
              />
            </div>
          )}
        </Suspense>
      </Frame>
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <section>
          <div className="row">
            <h2>{modal}</h2>
            <button aria-label="Close" onClick={() => open("")}>
              <I.X />
            </button>
          </div>
          {modal && (
            <>
              <input
                type="search"
                aria-label={modal}
                autoFocus
                placeholder={
                  modal === "Search"
                    ? "Search lessons or tools"
                    : "Find a certification"
                }
                value={search}
                onChange={(e) => query(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter")
                    dialog.current
                      ?.querySelector<HTMLButtonElement>(".list button")
                      ?.click();
                }}
              />
              <div className="list">
                {modal === "Search"
                  ? results.map(([n, a, k]) => (
                      <button key={n} onClick={() => go(a, k)}>
                        {n}
                      </button>
                    ))
                  : [...exams]
                      .sort((a, b) =>
                        a.code === code
                          ? -1
                          : b.code === code
                            ? 1
                            : a.level.localeCompare(b.level),
                      )
                      .filter((e) =>
                        (e.code + e.name + e.level)
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                      )
                      .map((e) => (
                        <button
                          className={e.code === code ? "active" : ""}
                          key={e.code}
                          onClick={() => switchExam(e.code)}
                        >
                          <div>
                            {e.name}
                            <small>
                              {e.level} · {e.code} · {e.status}
                            </small>
                          </div>
                          {code === e.code && <I.Check />}
                        </button>
                      ))}
              </div>
            </>
          )}
        </section>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
