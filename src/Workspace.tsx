import { ChevronRight, ArrowRight, CalendarDays } from "lucide-react";
import { Scenario } from "./Scenario";
import Labs from "./Labs";
import { title, bankFor, deck } from "./bank";
import Progress from "./Progress";
import { Compare, Glossary } from "./Compare";
import { useState } from "react";
import {
  exams,
  course,
  score,
  day,
  unique,
  type Props,
  type Task,
} from "./data";
import { lessons } from "./course";
import { models } from "./models";
import { Flow, Lab } from "./Lab";
import { Build, Infra } from "./Build";
import { Cards } from "./Practice";
function Services({ compare = false }: { compare?: boolean }) {
  let [q, filter] = useState(""),
    [a, first] = useState("compute"),
    [b, second] = useState("lambda");
  let list = Object.values(lessons),
    opts = list.map((l) => (
      <option value={l.id} key={l.id}>
        {l.service} · {l.title}
      </option>
    ));
  return (
    <>
      {compare ? <Compare /> : <Glossary />}
      {compare ? (
        <div className="row">
          <select
            aria-label="First topic"
            value={a}
            onChange={(e) => first(e.target.value)}
          >
            {opts}
          </select>
          <select
            aria-label="Second topic"
            value={b}
            onChange={(e) => second(e.target.value)}
          >
            {opts}
          </select>
        </div>
      ) : (
        <input
          placeholder="Search service guides and concepts"
          aria-label="Search services"
          value={q}
          onChange={(e) => filter(e.target.value)}
        />
      )}
      <p>
        Service guides · Select a topic to explore its trade-offs and
        certification links.
      </p>
      <div className={compare ? "cards" : "resources"}>
        {(compare
          ? [lessons[a], lessons[b]]
          : list.filter((l) =>
              (l.service + l.title + l.detail)
                .toLowerCase()
                .includes(q.toLowerCase()),
            )
        ).map((l, i) => (
          <details
            key={l.id + i}
            className={compare ? "panel" : "resource"}
            open={compare}
          >
            <summary>
              <span>
                <small>{l.service}</small>
                {l.title}
              </span>
              <ChevronRight className="arrow" />
            </summary>
            <p>{l.intro}</p>
            <p>{l.detail}</p>
            <p>{l.limit}</p>
            <Flow
              steps={models[l.id].run(
                Object.fromEntries(
                  Object.entries(models[l.id].controls).map(([k, v]) => [
                    k,
                    v[0],
                  ]),
                ),
              )}
            />
            <p>
              {exams
                .flatMap((e) =>
                  course(e)
                    .filter((t) => t.lesson === l)
                    .map((t) => e.code + " · " + t.key),
                )
                .join(", ")}
            </p>
            <a href={l.url}>AWS documentation ↗</a>
          </details>
        ))}
      </div>
    </>
  );
}
const roles: Record<string, string[]> = {
  "Cloud Engineer": ["CLF", "SOA"],
  "Solutions Architect": ["CLF", "SAA", "SAP"],
  "Software Developer": ["CLF", "DVA"],
  "DevOps Engineer": ["DVA", "SOA", "DOP"],
  "Security Engineer": ["SAA", "SCS"],
  "Network Engineer": ["SAA", "ANS"],
  "Data Engineer": ["CLF", "DEA"],
  "Machine Learning Engineer": ["AIF", "MLA"],
  "AI Engineer": ["AIF", "DVA", "AIP"],
  "AI Strategy": ["AIB", "AIF"],
};
function Road() {
  let [role, set] = useState("Cloud Engineer");
  return (
    <div className="panel">
      <select
        aria-label="Career path"
        value={role}
        onChange={(e) => set(e.target.value)}
      >
        {Object.keys(roles).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <p>
        Suggested order for the {role} path. Each certification is optional.
      </p>
      <Flow steps={roles[role]} />
      {roles[role].map((k) =>
        exams
          .filter((e) => e.code.startsWith(k))
          .map((e) => (
            <details key={e.code} open>
              <summary>
                {e.code} · {e.name}
              </summary>
              <p>{e.domains.map((d) => d.title).join(" · ")}</p>
              <a href={e.guide}>Exam guide ↗</a>
            </details>
          )),
      )}
    </div>
  );
}
export default function Workspace(
  props: Props & { page: string; scope: string },
) {
  let { page, exam, tasks, p, all, save, go } = props,
    [domain, setDomain] = useState(""),
    [q, filter] = useState("");
  let t = tasks.find((t) => t.key === p.current) || tasks[0];
  if (page === "Architecture Builder") return <Build {...props} />;
  if (page === "Infrastructure Explorer") return <Infra />;
  if (page === "Certification Roadmap") return <Road />;
  if (page === "Flashcards")
    return (
      <>
        <Cards {...props} />
      </>
    );
  if (page.startsWith("Service"))
    return <Services compare={page === "Service Comparisons"} />;
  if (page === "Virtual Labs" || page === "Simulators")
    return <Labs {...props} sim={page === "Simulators"} />;
  if (page === "Scenario Challenges") return <Scenario exam={exam} />;
  let weak = all.filter(
    (t) => p.answers.filter((a) => a.key === t.key).at(-1)?.correct === false,
  );
  if (page === "Study Planner") {
    let upcoming = [
        ...weak,
        ...all.filter((t) => !weak.includes(t) && !p.passed.includes(t.key)),
      ],
      days = p.target
        ? Math.max(
            1,
            Math.ceil((Date.parse(p.target) - Date.parse(day())) / 86400000),
          )
        : 7,
      pace = Math.max(1, Math.floor(p.minutes / 10)),
      due = deck(exam, p).length;
    return (
      <div className="panel">
        <h2>{exam.name}</h2>
        <div className="controls">
          <label>
            Exam date
            <input
              type="date"
              min={day()}
              value={p.target}
              onChange={(e) => save({ target: e.target.value })}
            />
          </label>
          <label>
            Daily study · {p.minutes} min
            <input
              type="range"
              min={10}
              max={180}
              step={5}
              value={p.minutes}
              onChange={(e) => save({ minutes: +e.target.value })}
            />
          </label>
        </div>
        <p>
          Replanned daily from missed checks and unfinished lessons. Allow about
          10 minutes per lesson with review.{" "}
          {pace * days < upcoming.length
            ? "Increase daily time or move the exam date to fit these lessons."
            : ""}
        </p>
        <button onClick={() => go("Flashcards")}>
          Review {due} course cards
        </button>
        {Array.from({ length: Math.min(7, days) }, (_, i) => {
          let d = new Date();
          d.setDate(d.getDate() + i);
          let batch = upcoming.slice(i * pace, (i + 1) * pace);
          return (
            <div className="plandate" key={i}>
              <div>
                <CalendarDays />
                <h3>
                  {i
                    ? d.toLocaleDateString("en-US", { weekday: "long" })
                    : "Today"}
                  <small>
                    {d.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </small>
                </h3>
              </div>
              <div>
                {batch.map((t) => (
                  <button key={t.key} onClick={() => go("Lesson", t.key)}>
                    {weak.includes(t) ? "Revisit · " : ""}
                    {t.key} · {title(t)}
                    <ChevronRight />
                  </button>
                ))}
                <button
                  className="link"
                  onClick={() =>
                    go(
                      i === 6 || i === days - 1
                        ? "Mock Exams"
                        : batch.length
                          ? "Virtual Labs"
                          : "Practice Questions",
                    )
                  }
                >
                  {i === 6 || i === days - 1
                    ? "Timed assessment"
                    : batch.length
                      ? "Lab session"
                      : "Practice questions"}
                  <ArrowRight />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (page === "Analytics") return <Progress {...props} />;
  if (page === "Knowledge Map")
    return (
      <div className="panel knowledge">
        <h2>{exam.code} · Select a lab concept</h2>
        {tasks.map((x) => (
          <button
            key={x.key}
            className={
              x === t
                ? "active"
                : weak.includes(x)
                  ? "weak"
                  : p.answers.some((a) => a.key === x.key)
                    ? "good"
                    : ""
            }
            onClick={() => save({ current: x.key })}
          >
            {x.key} {x.lesson.service} · {score(p, x.key)}
          </button>
        ))}
        <Flow
          steps={[exam.code, t.domain, t.key, t.lesson.title, t.lesson.service]}
        />
        <p>{t.label}</p>
        <button className="primary" onClick={() => go("Lesson", t.key)}>
          Study concept
        </button>
        <h3>Related certification lessons</h3>
        {exams.flatMap((e) =>
          course(e)
            .filter(
              (x) =>
                x.lesson?.service === t.lesson.service && e.code !== exam.code,
            )
            .map((x) => (
              <p key={e.code + x.key}>
                {e.code} · {x.key} · {x.label}
              </p>
            )),
        )}
      </div>
    );
  let matrix = page === "Coverage Matrix";
  return (
    <>
      <div className="panel">
        <h2>{exam.name}</h2>
        <p>
          {exam.code} · {exam.status} · Guide snapshot {exam.verified}
        </p>
        <p>
          {all.length} decision drills and {tasks.length} lab lessons. No
          objective has been signed off for full exam depth.
        </p>
        <div className="row">
          <button className="link" onClick={() => go("Exam guide")}>
            Open study checklist <ArrowRight />
          </button>
          <a href={exam.guide}>Official AWS exam guide ↗</a>
        </div>
        <div className="matrixfilters">
          <input
            aria-label="Filter objectives"
            placeholder="Search objectives, skills or services"
            value={q}
            onChange={(e) => filter(e.target.value)}
          />
          <select
            aria-label="Domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          >
            <option value="">All domains</option>
            {exam.domains.map((d) => (
              <option key={d.id}>{d.title}</option>
            ))}
          </select>
        </div>
      </div>
      {exam.domains
        .filter((d) => !domain || domain === d.title)
        .map((d) => (
          <div className="panel" key={d.id}>
            <h2>
              {d.id}. {d.title} · {d.weight}%
            </h2>
            {all
              .filter(
                (x) =>
                  x.domain === d.title &&
                  JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
              )
              .map((x) => (
                <div key={x.key}>
                  <div className="row">
                    <button
                      className="link"
                      onClick={() => go("Lesson", x.key)}
                    >
                      {p.passed.includes(x.key) ? "✓ " : ""}
                      {x.key} · {title(x)}
                    </button>
                    <small>
                      {bankFor(exam.code).filter((q) => q.key === x.key).length}{" "}
                      question(s) · {score(p, x.key)}
                    </small>
                  </div>
                  <details open={matrix && !!q}>
                    <summary>{x.label}</summary>
                    {x.lesson && (
                      <p>
                        {x.lesson.service} · {models[x.lesson.id].title} lab ·
                        {x.lesson.experiment}
                      </p>
                    )}
                    <ul>
                      {x.skills.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              ))}
          </div>
        ))}
    </>
  );
}
