import { Studio, ProjectList, ProjectCallout } from "./Studio";
import { projectFor, projects } from "./projects/catalog";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Server,
  Globe,
  ShieldCheck,
  Clock,
  Database,
  Network,
  Brain,
  Workflow,
  FileCode2,
  BadgeDollarSign,
} from "lucide-react";
import { lessons } from "./course";
import { Lab } from "./Lab";
import { models } from "./models";
import type { Props } from "./data";
const icons = [
  Server,
  Globe,
  ShieldCheck,
  Clock,
  Database,
  Network,
  Brain,
  Workflow,
  FileCode2,
  BadgeDollarSign,
];
const cats = [
  "cloud compute migration",
  "availability region edge dns",
  "shared iam detection guard",
  "alarm audit logging recovery",
  "storage database",
  "network",
  "rag training strategy business features",
  "stream queue ingest etl",
  "runtime lambda deploy stack",
  "budget economics cost",
];
export default function Labs(props: Props & { sim: boolean; scope: string }) {
  const { sim, tasks, p, exam } = props;
  const [choice, select] = useState(""),
    [filter, set] = useState("");
  const task = tasks.find((t) => t.key === props.scope);
  const project =
    projectFor(task?.lesson.id) || projects.find((pr) => pr.id === props.scope);
  if (!sim && project) return <Studio pr={project} props={props} />;
  if (!sim && !props.scope.startsWith("drill"))
    return (
      <ProjectList
        props={props}
        drills={() => props.go("Virtual Labs", "drills")}
      />
    );
  const drill = tasks.find((t) => "drill-" + t.key === props.scope);
  const selected = sim ? lessons[choice] : drill?.lesson,
    pool = sim ? Object.values(lessons) : tasks.map((x) => x.lesson);
  function choose(id: string) {
    if (!sim) {
      props.go(
        "Virtual Labs",
        id ? "drill-" + tasks.find((t) => t.lesson.id === id)?.key : "drills",
      );
      return;
    }
    select(id);
    window.scrollTo(0, 0);
  }
  if (selected)
    return (
      <section className="reader">
        <div className="row">
          <button className="link" onClick={() => choose("")}>
            ← Back to activities
          </button>
          <small>{selected.title}</small>
        </div>
        {!sim && <ProjectCallout props={props} model={selected.id} />}
        <Lab
          {...props}
          mode={sim ? "Simulators" : "Virtual Labs"}
          t={
            tasks.find((t) => t.lesson === selected) || {
              ...tasks[0],
              lesson: selected,
            }
          }
        />
      </section>
    );
  let items = pool.filter((l) =>
    [l.service, l.title, models[l.id].title]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  return (
    <>
      {!sim && (
        <div className="sectionhead">
          <h1>Virtual labs</h1>
          <div className="segmented">
            <button onClick={() => props.go("Virtual Labs")}>Projects</button>
            <button aria-pressed="true" onClick={() => set("")}>
              Quick drills
            </button>
          </div>
        </div>
      )}
      <div className="row labhead">
        <p>
          {sim
            ? "All " + pool.length + " simulated environments · No AWS charges"
            : exam.code +
              " · " +
              p.labs.length +
              " of " +
              tasks.length +
              " drills validated"}
        </p>
        <input
          aria-label="Find a lab"
          placeholder="Filter by service or topic"
          value={filter}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      {!items.length && (
        <p>
          No activities match this filter.{" "}
          <button className="link" onClick={() => set("")}>
            Clear filter
          </button>
        </p>
      )}
      <div className="cards">
        {items.map((l) => {
          let i = cats.findIndex((x) => x.split(" ").includes(l.id)),
            Icon = icons[i] || Server,
            task = tasks.find((t) => t.lesson === l),
            passed = !sim && task && p.labs.includes(task.key);
          return (
            <button
              className="panel labtile"
              key={l.id}
              onClick={() => choose(l.id)}
            >
              <span className="row">
                <span className={"square s" + (i % 4)}>
                  <Icon />
                </span>
                <small>
                  {!sim && task ? "Task " + task.key + " · " : ""}
                  {l.service}
                </small>
              </span>
              <b>{models[l.id].title}</b>
              <span className="goaltext">
                {sim ? l.experiment : models[l.id].goal}
              </span>
              <span className="link">
                {passed ? (
                  <>
                    <Check />
                    Validated · Reopen
                  </>
                ) : (
                  <>
                    Open {sim ? "simulator" : "drill"}
                    <ArrowRight />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
