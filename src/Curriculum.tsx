import { useState } from "react";
import * as I from "lucide-react";
import { colors, nextLesson } from "./Home";
import { type Props } from "./data";
import { title, pool, bankFor } from "./bank";
import { objectives, tips } from "./practitioner";
import { projects, projectFor } from "./projects/catalog";
export default function Curriculum(props: Props) {
  const { p, all, tasks, go, exam } = props;
  const [dense, compact] = useState(true);
  const [query, search] = useState(""),
    [filter, choose] = useState("All lessons"),
    [open, show] = useState<string[]>([]);
  const cards = pool(exam),
    questions = bankFor(exam.code),
    next = nextLesson(props);
  const linked = projects.filter((pr) =>
    tasks.some((t) => pr.models.includes(t.lesson.id)),
  );
  const rows = all.map((t) => {
    const lab = projectFor(t.lesson?.id);
    const focus = exam.code === "CLF-C02" ? objectives[t.key] : [];
    const skills = t.skills.map((s) =>
      s.replaceAll("**", "").replace(/^Skill [0-9.]+: /, ""),
    );
    const terms = [
      t.key,
      title(t),
      t.label,
      t.domain,
      t.lesson?.service,
      lab?.title,
      ...focus,
      ...skills,
    ]
      .join(" ")
      .toLowerCase();
    return {
      t,
      lab,
      focus,
      skills,
      terms,
      passed: p.passed.includes(t.key),
      count: questions.filter((q) => q.key === t.key).length,
      deck: cards.filter((c) => c.key === t.key).length,
    };
  });
  const shown = rows.filter(
    (r) =>
      r.terms.includes(query.trim().toLowerCase()) &&
      (filter === "All lessons" ||
        (filter === "Unfinished"
          ? !r.passed
          : filter === "Passed"
            ? r.passed
            : !!r.lab)),
  );
  const expanded = shown.every((r) => open.includes(r.t.key));
  const reset = () => {
    choose("All lessons");
    search("");
  };
  const jump = (id: string) => {
    reset();
    requestAnimationFrame(() =>
      document
        .getElementById("module" + id)
        ?.scrollIntoView({ block: "start" }),
    );
  };
  return (
    <div className="syllabus">
      <div className="sectionhead">
        <div>
          <small>
            {exam.name} · {exam.code}
          </small>
          <h1>Curriculum</h1>
        </div>
        <div className="buttons">
          <button
            aria-label="Print full curriculum"
            title="Print full curriculum"
            onClick={() => window.print()}
          >
            <I.Printer />
          </button>
          <button className="primary" onClick={() => go("Lesson", next.key)}>
            {p.current ? "Resume" : "Start"} {next.key} <I.ArrowRight />
          </button>
        </div>
      </div>
      <div className="moduleindex">
        {exam.domains.map((d, i) => (
          <button key={d.id} onClick={() => jump(d.id)}>
            <span>
              <i style={{ background: colors[i] }} />
              Domain {d.id}
              <b>{d.weight}%</b>
            </span>
            <strong>{d.title}</strong>
            <small>
              {d.tasks.filter((t) => p.passed.includes(t.key)).length} of{" "}
              {d.tasks.length} passed
            </small>
          </button>
        ))}
      </div>
      <div className="row outlineinfo">
        <span>
          {all.length} objectives ·{" "}
          {all.reduce((n, t) => n + t.skills.length, 0)} exam skills ·{" "}
          {linked.length} related projects
        </span>
        <a href={exam.guide} target="_blank" rel="noreferrer">
          AWS exam guide <I.ArrowUpRight />
        </a>
      </div>
      <div className="currfilters">
        <label>
          <I.Search />
          <input
            type="search"
            value={query}
            placeholder="Search topics, skills or services"
            aria-label="Search curriculum"
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Lesson filter"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          {["All lessons", "Unfinished", "Passed", "With project"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <div className="segmented">
          <button aria-pressed={dense} onClick={() => compact(true)}>
            Outline
          </button>
          <button aria-pressed={!dense} onClick={() => compact(false)}>
            Detailed
          </button>
        </div>
        <button
          className="link"
          disabled={!shown.length}
          onClick={() => show(expanded ? [] : shown.map((r) => r.t.key))}
        >
          {expanded ? "Collapse all" : "Show all skills"}
          <I.ChevronsUpDown />
        </button>
      </div>
      {shown.length !== all.length && (
        <p>
          {shown.length} of {all.length} lessons in view.{" "}
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        </p>
      )}
      {exam.domains.map((d, i) => {
        const section = rows.filter((r) => r.t.key.startsWith(d.id + "."));
        return (
          <section
            className={
              section.some((r) => shown.includes(r))
                ? "module"
                : "module onlyprint"
            }
            id={"module" + d.id}
            key={d.id}
          >
            <div className="row">
              <h2>
                <i style={{ background: colors[i] }} />
                {d.id}. {d.title} <span>{d.weight}%</span>
              </h2>
              <button className="link" onClick={() => go("Quick quiz", d.id)}>
                Domain quiz <I.ArrowUpRight />
              </button>
            </div>
            {section.map((r) => {
              const { t, passed, focus, skills, lab } = r,
                inside = open.includes(t.key);
              return (
                <article
                  className={shown.includes(r) ? "unit" : "unit onlyprint"}
                  key={t.key}
                >
                  {dense && !inside && (
                    <div className="compactunit">
                      <button
                        aria-expanded={false}
                        onClick={() => show([...open, t.key])}
                      >
                        <code>{t.key}</code>
                        <span>
                          {title(t)}
                          {query.trim() && <small>{t.label}</small>}
                        </span>
                        <I.ChevronDown />
                      </button>
                      <small>{skills.length} skills</small>
                      {lab ? (
                        <button
                          title={lab.title}
                          aria-label={"Project " + lab.title}
                          onClick={() => go("Virtual Labs", lab.id)}
                        >
                          <I.FlaskConical /> Project
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        aria-label={"Lesson " + t.key}
                        onClick={() => go("Lesson", t.key)}
                      >
                        {passed ? (
                          <I.CircleCheck className="good" />
                        ) : (
                          <I.CirclePlay />
                        )}
                        {passed ? "Review" : "Lesson"}
                      </button>
                    </div>
                  )}
                  <div
                    className={
                      dense && !inside ? "fullunit onlyprint" : "fullunit"
                    }
                  >
                    <div className="unitline">
                      <code>{t.key}</code>
                      <div>
                        <h3>{title(t)}</h3>
                        {title(t) !== t.label && <p>{t.label}</p>}
                        {focus.length > 0 && (
                          <ul className="summarygoals">
                            {focus.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        )}
                        <div className="unitlinks">
                          <button
                            aria-expanded={inside}
                            onClick={() =>
                              show(
                                inside
                                  ? open.filter((k) => k !== t.key)
                                  : [...open, t.key],
                              )
                            }
                          >
                            {skills.length} exam skills{" "}
                            <I.ChevronDown className="arrow" />
                          </button>
                          <button onClick={() => go("Flashcards", t.key)}>
                            <I.Layers />
                            {r.deck} {r.deck === 1 ? "card" : "cards"}
                          </button>
                          <button onClick={() => go("Quick quiz", t.key)}>
                            <I.ListChecks />
                            {r.count} {r.count === 1 ? "question" : "questions"}
                          </button>
                        </div>
                      </div>
                      <button
                        className={"studyunit" + (passed ? " good" : "")}
                        onClick={() => go("Lesson", t.key)}
                      >
                        {passed ? <I.CircleCheck /> : <I.CirclePlay />}
                        {passed
                          ? "Review"
                          : p.current && t === next
                            ? "Continue"
                            : "Lesson"}
                      </button>
                    </div>
                    <div
                      className={
                        inside ? "unitdetails" : "unitdetails onlyprint"
                      }
                    >
                      <b>Exam skills</b>
                      <ul>
                        {skills.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                      {focus.length > 0 && <p>{tips[t.key]}</p>}
                    </div>
                    {lab && (
                      <div className="labline">
                        <I.FlaskConical />
                        <button onClick={() => go("Virtual Labs", lab.id)}>
                          Project · {lab.title}
                          <I.ArrowUpRight />
                        </button>
                        {p.projects[lab.id]?.complete && (
                          <I.Check className="good" />
                        )}
                        <button
                          onClick={() => go("Virtual Labs", "drill-" + t.key)}
                        >
                          Quick drill · {t.lesson.service}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        );
      })}
      <button className="link" onClick={() => window.scrollTo(0, 0)}>
        <I.ArrowUp /> Back to top
      </button>
    </div>
  );
}
