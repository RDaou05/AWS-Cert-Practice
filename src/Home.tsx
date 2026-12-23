import { projects } from "./projects/catalog";
import { useState } from "react";
import * as I from "lucide-react";
import { type Props, type Task, unique } from "./data";
import { bankFor, collection, pool, title } from "./bank";

export const colors = [
  "#fa762e",
  "#507df3",
  "#18b29b",
  "#a478ec",
  "#eca82b",
  "#e46087",
];
const name = (e: Props["exam"]) => e.name.replace("AWS Certified ", "");
export function nextLesson({ p, all }: Props) {
  const pending = all.filter((t) => !p.passed.includes(t.key));
  return pending.find((t) => t.key === p.current) || pending[0] || all[0];
}
function Facts({ exam: e }: Props) {
  return (
    <div className="facts">
      <span>
        <I.Clock3 />
        {e.minutes} min
      </span>
      <span>
        <I.Files />
        {e.count} questions
      </span>
      <span title="Minimum scaled score">
        <I.Target />
        {e.pass} / 1000 to pass
      </span>
      <span>
        <I.Tag />${e.usd} USD
      </span>
    </div>
  );
}
function SymbolArt({ index }: { index: number }) {
  return (
    <svg
      className="art"
      aria-hidden="true"
      viewBox="0 0 64 64"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="var(--paper)"
    >
      {index === 0 ? (
        <g transform="rotate(-8 32 32)">
          <rect
            x="15"
            y="13"
            width="33"
            height="43"
            rx="5"
            transform="rotate(-11 32 32)"
            fill="var(--accent)"
          />
          <rect
            x="19"
            y="9"
            width="33"
            height="43"
            rx="5"
            transform="rotate(15 32 32)"
          />
          <path
            d="M27 19 45 21 M26 26 39 27.6 M25 34 30 39 42 31"
            strokeWidth="2"
          />
        </g>
      ) : index === 1 ? (
        <g>
          {[12, 6, 0].map((y, i) => (
            <path
              key={i}
              transform={"translate(0 " + y + ")"}
              d="M6 29Q4 27 7 25L34 10Q36 9 38 10L56 21Q59 23 56 25L30 40Q28 41 25 40Z"
              fill={i === 1 ? "var(--accent)" : "var(--paper)"}
            />
          ))}
          <path d="m28 22 7-4 5 3-7 4 M21 26l12 7" />
        </g>
      ) : (
        <g>
          {[
            [7, 27],
            [32, 26],
            [19, 5],
          ].map(([x, y], i) => (
            <g key={x} transform={"translate(" + x + " " + y + ")"}>
              <path
                d="m0 7 12-7 12 7v14l-12 7-12-7Z"
                fill={i === 2 ? "var(--accent)" : "var(--paper)"}
              />
              <path d="m0 7 12 7 12-7 M12 14v14" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
export function Home(props: Props) {
  const { exam, p, all, go, tasks } = props;
  const [hover, set] = useState(""),
    [view, mode] = useState(0);
  const focus = exam.domains.find((d) => d.id === hover),
    cards = pool(exam),
    qs = bankFor(exam.code);
  let start = 0;
  const actions = [
    ["Practice quiz", qs.length + " questions", "Practice Questions"],
    ["Flashcards", collection(exam, p).length + " cards", "Flashcards"],
    [
      "Virtual labs",
      projects.length + " projects · " + tasks.length + " drills",
      "Virtual Labs",
    ],
  ];
  return (
    <div className="overview">
      <section className="hero">
        <img src="/compute.webp" alt="" fetchPriority="high" />
        <div className="intro">
          <div className="eyeline">
            <svg viewBox="0 0 47 30" className="aws" aria-label="AWS">
              <text
                y="19"
                x="2"
                fontSize="26"
                letterSpacing="-1.3"
                fontFamily="Arial"
                fill="currentColor"
                stroke="none"
              >
                aws
              </text>
              <path
                d="M2 21Q21 35 41 23M36 22Q42 20 44 21Q44 24 41 27"
                stroke="#ff8a00"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
            <span className="rule" />
            <code>{exam.code}</code>
            <i />
            {exam.level}
            {exam.status !== "Active"
              ? " · " + exam.status.split(" · ")[0]
              : ""}
          </div>
          <h1 className={name(exam).length > 23 ? "long" : ""}>
            AWS Certified
            <br />
            {name(exam).split(" - ")[0]}
          </h1>
          <Facts {...props} />
          <div className="buttons">
            <button
              className="primary"
              onClick={() => go("Lesson", nextLesson(props).key)}
            >
              {p.passed.length === all.length
                ? "Review lessons"
                : p.current || p.passed.length
                  ? "Continue learning"
                  : "Start learning"}
              <I.ArrowRight />
            </button>
            <button onClick={() => go("Curriculum")}>
              <I.BookOpen />
              Full curriculum
            </button>
          </div>
        </div>
      </section>
      <div className="sectionhead">
        <h2>Exam breakdown</h2>
        <div className="segmented">
          {["Domains", "Progress"].map((s, i) => (
            <button key={s} aria-pressed={i === view} onClick={() => mode(i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="breakdown" onMouseLeave={() => set("")}>
        <div className="donut">
          <svg
            viewBox="0 0 224 224"
            aria-hidden="true"
            onMouseLeave={() => set("")}
          >
            {exam.domains.map((d, i) => {
              const offset = start;
              start += d.weight;
              return (
                <circle
                  transform="rotate(-90 112 112)"
                  key={d.id}
                  onMouseEnter={() => set(d.id)}
                  onClick={() => go("Exam guide", d.id)}
                  cx="112"
                  cy="112"
                  r="92"
                  fill="none"
                  pathLength="100"
                  stroke={colors[i]}
                  strokeWidth={hover === d.id ? 36 : 29}
                  opacity={!focus || focus === d ? 1 : 0.39}
                  strokeDasharray={d.weight - 0.58 + " " + (100.58 - d.weight)}
                  strokeDashoffset={-offset - 0.29}
                />
              );
            })}
          </svg>
          <div>
            <strong>
              {focus
                ? focus.weight + "%"
                : view
                  ? Math.round((100 * p.passed.length) / all.length) + "%"
                  : exam.domains.length}
            </strong>
            {focus ? "Domain " + focus.id : view ? "Passed" : "Domains"}
          </div>
        </div>
        <div className="domainlist">
          <div className="domainrow labels">
            <span>Domain</span>
            <span>Weight</span>
            <span>{view ? "Passed" : "Lessons"}</span>
            <span>{view ? "Reviewed" : "Cards"}</span>
          </div>
          {exam.domains.map((d, i) => {
            const dc = cards.filter((c) => c.key.startsWith(d.id + "."));
            return (
              <button
                className={"domainrow" + (hover === d.id ? " highlight" : "")}
                key={d.id}
                onMouseEnter={() => set(d.id)}
                onMouseLeave={() => set("")}
                onFocus={() => set(d.id)}
                onBlur={() => set("")}
                onClick={() => go("Exam guide", d.id)}
              >
                <span>
                  <i style={{ background: colors[i] }} />
                  {d.title}
                </span>
                <b>{d.weight}%</b>
                <span>
                  {view
                    ? d.tasks.filter((t) => p.passed.includes(t.key)).length +
                      "/"
                    : ""}
                  {d.tasks.length}
                </span>
                <span>
                  {view ? dc.filter((c) => p.cards[c.id]).length + "/" : ""}
                  {dc.length}
                </span>
                <I.ChevronRight />
              </button>
            );
          })}
        </div>
      </div>
      <div className="sectionhead lower">
        <h2>Study tools</h2>
        <button className="link" onClick={() => go("Exam guide")}>
          Exam guide <I.ArrowUpRight />
        </button>
      </div>
      <div className="toolgrid">
        {actions.map(([label, detail, page], i) => (
          <button key={label} onClick={() => go(page)}>
            <SymbolArt index={i} />
            <div>
              {label}
              <small>{detail}</small>
            </div>
            <I.ArrowUpRight />
          </button>
        ))}
      </div>
    </div>
  );
}
import { objectives, tips } from "./practitioner";
function TaskActions({ t, props }: { t: Task; props: Props }) {
  const { go, exam } = props;
  return (
    <div className="buttons taskactions">
      <button className="primary" onClick={() => go("Lesson", t.key)}>
        <I.Play />
        Lesson
      </button>
      {pool(exam).some((c) => c.key === t.key) && (
        <button onClick={() => go("Flashcards", t.key)}>
          <I.Layers />
          Flashcards
        </button>
      )}
      {t.lesson && (
        <button onClick={() => go("Virtual Labs", t.key)}>
          <I.FlaskConical />
          Lab
        </button>
      )}
      {bankFor(exam.code).some((q) => q.key === t.key) && (
        <button onClick={() => go("Quick quiz", t.key)}>
          <I.ListChecks />
          Quiz
        </button>
      )}
    </div>
  );
}
function Skills({ skills }: { skills: string[] }) {
  return (
    <ul>
      {skills.map((s, i) => (
        <li key={i}>
          {s.replaceAll("**", "").replace(/^Skill [0-9.]+: /, "")}
        </li>
      ))}
    </ul>
  );
}
export function Guide(props: Props & { scope: string }) {
  const { p, exam, save, all, go } = props;
  const d = exam.domains.find((d) => d.id === props.scope) || exam.domains[0];
  const tasks = all.filter((t) => t.key.startsWith(d.id + "."));
  const [opened, reveal] = useState([
    tasks.find((t) => !p.checked.includes(t.key))?.key || tasks[0].key,
  ]);
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((k) => k !== id) : unique(list, id);
  const [find, query] = useState("");
  return (
    <div className="guidepage">
      <div className="sectionhead">
        <h1>Exam guide</h1>
        <a href={exam.guide} target="_blank" rel="noreferrer">
          Official AWS guide <I.ArrowUpRight />
        </a>
      </div>
      <div className="guidefacts">
        <h3>
          {exam.name} · {exam.code}
        </h3>
        <Facts {...props} />
        <details>
          <summary>Exam format and recommended experience</summary>
          <p>
            {exam.formats.join(" · ")} · {exam.status}
          </p>
          <p>{exam.experience}</p>
          <p>
            The passing score of {exam.pass} is scaled. Practice accuracy is a
            raw percentage.
          </p>
          <a href={exam.page} target="_blank" rel="noreferrer">
            Exam details on AWS <I.ArrowUpRight />
          </a>
        </details>
      </div>
      <div className="split">
        <div className="index">
          <small>Exam domains</small>
          {exam.domains.map((x, i) => (
            <button
              className={x === d ? "active" : ""}
              key={x.id}
              onClick={() => go("Exam guide", x.id)}
            >
              <i style={{ background: colors[i] }} />
              <span>{x.title}</span>
              <b>{x.weight}%</b>
            </button>
          ))}
          <div className="checkcount">
            <b>
              {p.checked.length} / {all.length} objectives checked
            </b>
            <progress max={all.length} value={p.checked.length} />
            <small>
              Check off what you can explain. Lesson results are tracked
              separately.
            </small>
          </div>
        </div>
        <div>
          <div className="sectionhead">
            <h2>{d.title}</h2>
            <button
              className="link"
              onClick={() =>
                reveal(
                  opened.length === tasks.length ? [] : tasks.map((t) => t.key),
                )
              }
            >
              {opened.length === tasks.length ? "Collapse" : "Expand"} all
            </button>
          </div>
          <div className="outline">
            {tasks.map((t) => (
              <div className="task" key={t.key}>
                <div className="tasktitle">
                  <input
                    type="checkbox"
                    aria-label={"Check objective " + t.key}
                    checked={p.checked.includes(t.key)}
                    onChange={() => save({ checked: toggle(p.checked, t.key) })}
                  />
                  <button
                    aria-expanded={opened.includes(t.key)}
                    onClick={() => reveal(toggle(opened, t.key))}
                  >
                    <code>{t.key}</code>
                    {title(t)}
                    <I.ChevronDown className="arrow" />
                  </button>
                </div>
                {opened.includes(t.key) && (
                  <div className="skillbody">
                    <h3>{t.label}</h3>
                    {exam.code === "CLF-C02" ? (
                      <ul>
                        {objectives[t.key].map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <Skills skills={t.skills} />
                    )}
                    {exam.code === "CLF-C02" && (
                      <div className="cue">
                        <I.Lightbulb />
                        <div>
                          <b>Exam cue</b>
                          <p>{tips[t.key]}</p>
                        </div>
                      </div>
                    )}
                    <TaskActions t={t} props={props} />
                    {exam.code === "CLF-C02" && (
                      <details>
                        <summary>Full exam skills</summary>
                        <Skills skills={t.skills} />
                        {t.key === "4.3" && (
                          <a
                            href="https://aws.amazon.com/premiumsupport/plans/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            Compare current AWS Support plans <I.ArrowUpRight />
                          </a>
                        )}
                      </details>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="buttons domainactions">
            <button onClick={() => go("Flashcards", d.id)}>
              <I.Layers />
              Study domain cards
            </button>
            <button onClick={() => go("Quick quiz", d.id)}>
              <I.ListChecks />
              Domain quiz
            </button>
          </div>
          {exam.scope.length > 0 && (
            <details className="inscope">
              <summary>Services in scope · {new Set(exam.scope).size}</summary>
              <input
                type="search"
                placeholder="Filter services"
                value={find}
                onChange={(e) => query(e.target.value)}
              />
              <ul>
                {Array.from(new Set(exam.scope))
                  .sort()
                  .filter((s) => s.toLowerCase().includes(find.toLowerCase()))
                  .map((s) => (
                    <li key={s}>{s}</li>
                  ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
