import { useState, useRef, useEffect } from "react";
import * as I from "lucide-react";
import {
  type FleetTick,
  defaultsFor,
  passing,
  validate,
  type Project,
  type Workspace,
  type Field,
  type State,
} from "./projects/engine";
import { projects, projectFor } from "./projects/catalog";
import { type Props } from "./data";

const icons: Record<string, I.LucideIcon> = {
  delivery: I.Globe,
  launch: I.Server,
  network: I.Network,
  archive: I.FolderLock,
  orders: I.Layers,
  cutover: I.Database,
  finance: I.ChartNoAxesCombined,
  release: I.GitPullRequest,
  stream: I.Waves,
  assistant: I.BrainCircuit,
};
const resourceIcons: Record<string, I.LucideIcon> = {
  "Route 53": I.Globe,
  CloudFront: I.Cloud,
  Origins: I.Server,
  Behavior: I.Route,
  ALB: I.Split,
  EC2: I.Server,
  ASG: I.Layers,
  Alarm: I.Activity,
  VPC: I.Network,
  Route: I.Signpost,
  Network: I.ShieldCheck,
  Egress: I.Globe,
  SQS: I.List,
  Trigger: I.Zap,
  Lambda: I.FunctionSquare,
  DynamoDB: I.Database,
  IAM: I.KeyRound,
  S3: I.Archive,
  CloudTrail: I.ScanLine,
  Restore: I.History,
  DMS: I.Copy,
  DNS: I.Globe,
  RDS: I.Database,
  Backup: I.HardDrive,
  Events: I.Radio,
  Kinesis: I.Waves,
  Workers: I.Cpu,
  Dataset: I.Table,
  Pipeline: I.GitBranch,
  Deploy: I.CloudUpload,
  Recovery: I.Undo2,
  Access: I.Lock,
  Search: I.Search,
  Review: I.Inbox,
  Support: I.Headphones,
  Billing: I.Receipt,
  Pricing: I.Calculator,
  Budgets: I.ChartPie,
};
const tones = ["#ef802e", "#6c84ea", "#16a88d", "#995bd7"];
function ResourceIcon({ kind, index }: { kind: string; index: number }) {
  const Icon = resourceIcons[kind] || I.Box;
  return (
    <span className="resourceicon" style={{ color: tones[index] }}>
      <Icon />
    </span>
  );
}
function status(pr: Project, p: Props["p"]) {
  const state = p.projects[pr.id];
  return state?.complete
    ? "Completed"
    : state
      ? "Stage " + (state.stage + 1) + " of 4"
      : "Start project";
}
export function ProjectList({
  props,
  drills,
}: {
  props: Props;
  drills: () => void;
}) {
  const { exam, tasks, p, go } = props;
  const [filter, choose] = useState("All projects");
  const relevant = (pr: Project) =>
    tasks.some((t) => pr.models.includes(t.lesson.id));
  const curriculum = projects.filter(relevant);
  const order = [...curriculum, ...projects.filter((pr) => !relevant(pr))];
  const pending = order.filter((pr) => !p.projects[pr.id]?.complete);
  const feature =
    pending.find((pr) => p.projects[pr.id]) || pending[0] || order[0];
  const list = order.filter(
    (pr) =>
      filter === "All projects" ||
      (filter === exam.code ? relevant(pr) : !!p.projects[pr.id]?.complete),
  );
  return (
    <>
      <div className="sectionhead">
        <h1>Virtual labs</h1>
        <div className="segmented">
          <button aria-pressed="true" onClick={() => choose("All projects")}>
            Projects
          </button>
          <button onClick={drills}>Quick drills</button>
        </div>
      </div>
      <div className="labfeature">
        <div>
          <small>
            <I.FlaskConical />
            {p.projects[feature.id] ? "Your workspace" : "Recommended project"}
          </small>
          <h2>{feature.title}</h2>
          <p>{feature.brief}</p>
          <button onClick={() => go("Virtual Labs", feature.id)}>
            {p.projects[feature.id] ? "Open workspace" : "Launch project"}{" "}
            <I.ArrowRight />
          </button>
        </div>
        <div className="blueprint" aria-hidden="true">
          <svg viewBox="0 0 300 186">
            <path d="M150 29 V47 Q150 57 140 57 H63 Q53 57 53 67 V119 Q53 129 63 129 H140 Q150 129 150 139 V157 M150 29 V47 Q150 57 160 57 H237 Q247 57 247 67 V119 Q247 129 237 129 H160 Q150 129 150 139 V157" />
          </svg>
          {feature.nodes.map((n, i) => (
            <div key={n.kind}>
              <ResourceIcon index={i} kind={n.kind} />
              {n.kind}
            </div>
          ))}
        </div>
      </div>
      <div className="row projectfilter">
        <div>
          <h2>Projects</h2>
          <small>
            {order.length - pending.length} of {order.length} completed · Local
            simulations, no AWS charges
          </small>
        </div>
        <select
          aria-label="Projects to show"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          {["All projects", exam.code, "Completed"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {!list.length && (
        <p>Finish the four stages of a project to see it here.</p>
      )}
      <div className="projectlist">
        {list.map((pr) => {
          const Icon = icons[pr.id],
            keys = tasks
              .filter((t) => pr.models.includes(t.lesson.id))
              .map((t) => t.key);
          return (
            <button key={pr.id} onClick={() => go("Virtual Labs", pr.id)}>
              <span className="pricon">
                <Icon />
              </span>
              <span>
                <b>{pr.title}</b>
                <small>{pr.nodes.map((n) => n.kind).join(" · ")}</small>
                <small>
                  {keys.length
                    ? "Related objectives " + keys.join(", ")
                    : "Additional practice"}
                </small>
              </span>
              <span>
                {pr.level}
                <small>{pr.minutes} min</small>
              </span>
              <span className={p.projects[pr.id]?.complete ? "good" : ""}>
                {status(pr, p)} <I.ArrowRight />
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
function display(f: Field, v: number) {
  return f.choices?.[v] ?? String(v);
}
function Config({
  f,
  value,
  set,
}: {
  f: Field;
  value: number;
  set: (x: number) => void;
}) {
  const [draft, edit] = useState(String(value)),
    [previous, last] = useState(value);
  if (previous !== value) {
    last(value);
    edit(String(value));
  }
  return (
    <div className="configfield">
      <label htmlFor={"config-" + f.key}>{f.label}</label>
      {f.choices ? (
        f.choices.length === 2 && f.choices[0] === "Off" ? (
          <button
            role="switch"
            aria-label={f.label}
            aria-checked={!!value}
            className="switch"
            onClick={() => set(+!value)}
          >
            <span />
          </button>
        ) : (
          <select
            id={"config-" + f.key}
            value={value}
            onChange={(e) => set(+e.target.value)}
          >
            {f.choices.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        )
      ) : (
        <div className="spinner">
          <button
            aria-label={"Decrease " + f.label}
            disabled={value <= f.min}
            onClick={() => set(value - 1)}
          >
            <I.Minus />
          </button>
          <input
            type="number"
            aria-invalid={draft !== String(value)}
            min={f.min}
            max={f.max}
            id={"config-" + f.key}
            value={draft}
            onChange={(e) => {
              edit(e.target.value);
              const v = e.target.valueAsNumber;
              if (Number.isInteger(v) && v >= f.min && v <= f.max) set(v);
            }}
            onBlur={() => edit(String(value))}
          />
          <button
            aria-label={"Increase " + f.label}
            disabled={value >= f.max}
            onClick={() => set(value + 1)}
          >
            <I.Plus />
          </button>
          <small>
            {f.min}–{f.max}
          </small>
        </div>
      )}
      {!f.choices && draft !== String(value) && (
        <small className="weak">Outside range. Using {value}.</small>
      )}
      {f.help && <small>{f.help}</small>}
    </div>
  );
}

function Fleet({ timeline, zones }: { timeline: FleetTick[]; zones: number }) {
  const [index, seek] = useState(
    timeline.findIndex((t) => t.offline) >= 0 ? 5 : 0,
  );
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const handle = setTimeout(() => {
      if (index === timeline.length - 1) play(false);
      else seek((i) => i + 1);
    }, 1100);
    return () => clearTimeout(handle);
  }, [index, playing, timeline.length]);
  const r = timeline[index],
    a = zones === 2 ? Math.ceil(r.size / 2) : zones === 0 ? r.size : 0;
  return (
    <div className="fleetview">
      <div className="row">
        <strong>
          {timeline.length === 1 ? "Target health" : "Traffic replay"}
        </strong>
        <small>
          {r.demand} req/s · {r.healthy} of {r.size} healthy
        </small>
      </div>
      <div className="zones">
        {[a, r.size - a].map((count, i) => (
          <div
            key={i}
            className={(i === 0 && r.offline) || !r.healthy ? "degraded" : ""}
          >
            <small>
              Zone {i ? "B" : "A"}
              {i === 0 && r.offline ? " · offline" : ""}
            </small>
            <div>
              {count === 0 ? (
                <small>No instances</small>
              ) : (
                Array.from({ length: count }, (_, j) => <I.Server key={j} />)
              )}
            </div>
          </div>
        ))}
      </div>
      {timeline.length > 1 && (
        <div className="scrubber">
          <button
            aria-label={playing ? "Pause traffic" : "Play traffic"}
            onClick={() => {
              if (index === timeline.length - 1) seek(0);
              play(!playing);
            }}
          >
            {playing ? <I.Pause /> : <I.Play />}
          </button>
          <input
            aria-label="Replay minute"
            type="range"
            min={1}
            max={timeline.length}
            value={index + 1}
            onChange={(e) => {
              play(false);
              seek(+e.target.value - 1);
            }}
          />
          <code>m{index + 1}</code>
        </div>
      )}
      <small className={r.lost ? "weak" : "good"}>
        {r.lost
          ? r.lost + " req/s dropped"
          : r.cpu + "% CPU · All requests served"}
      </small>
    </div>
  );
}
type PlotData = ReturnType<Project["run"]>["plot"];
function Plot({ plot, last }: { plot: PlotData; last?: PlotData }) {
  const [hover, pick] = useState(-1);
  const n = plot.series.length,
    hi = Math.max(1, ...plot.series, ...(last?.series || []));
  const pos = (i: number) => (n === 1 ? 260 : 25 + (470 * i) / (n - 1)),
    y = (v: number) => 112 - (v * 90) / hi;
  const path = (values: number[]) =>
    values.map((v, i) => (i ? "L" : "M") + pos(i) + " " + y(v)).join(" ");
  const j = hover >= n ? -1 : hover;
  return (
    <div className="plot">
      <div className="row">
        <b>{plot.label}</b>
        <small>
          {j < 0
            ? "Peak " + Math.max(...plot.series)
            : plot.ticks[j] + " · " + plot.series[j]}
          {last && (
            <em>
              {" "}
              Previous{" "}
              {j < 0 ? "peak " + Math.max(...last.series) : last.series[j]}
            </em>
          )}
        </small>
      </div>
      <svg
        viewBox="0 0 520 144"
        role="img"
        aria-label={plot.label + " " + plot.series.join(", ")}
        onMouseLeave={() => pick(-1)}
      >
        {[22, 52, 82, 112].map((y) => (
          <path key={y} d={"M20 " + y + "H500"} stroke="var(--line)" />
        ))}
        {last && <path d={path(last.series)} className="prior" fill="none" />}
        <path
          d={path(plot.series) + "L" + pos(n - 1) + " 112 L" + pos(0) + " 112Z"}
          fill="var(--accent)"
          opacity=".08"
        />
        <path
          d={path(plot.series)}
          stroke="var(--accent)"
          strokeWidth="2.5"
          fill="none"
        />
        {plot.series.map((v, i) => (
          <g key={i} onPointerEnter={() => pick(i)}>
            <circle
              cx={pos(i)}
              cy={y(v)}
              r={i === j ? 6 : 3.5}
              fill="var(--accent)"
            />
            <text x={pos(i)} y={y(v) - 9}>
              {Math.round(v * 10) / 10}
            </text>
            <text x={pos(i)} y={134}>
              {plot.ticks[i]}
            </text>
            <rect
              x={pos(i) - 220 / n}
              width={440 / n}
              height="144"
              fill="transparent"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
export function ProjectCallout({
  props,
  model,
}: {
  props: Props;
  model: string;
}) {
  const pr = projectFor(model);
  return pr ? (
    <div className="projectlink">
      <div>
        <small>Related project · {pr.steps.length} stages</small>
        <h3>{pr.title}</h3>
      </div>
      <button
        className="primary"
        onClick={() => props.go("Virtual Labs", pr.id)}
      >
        Open project <I.ArrowRight />
      </button>
    </div>
  ) : null;
}
export function Studio({ pr, props }: { pr: Project; props: Props }) {
  const { p, go, save, tasks } = props;
  const fresh: Workspace = {
    stage: 0,
    values: defaultsFor(pr),
    history: [],
    complete: false,
    independent: false,
  };
  const state = p.projects[pr.id] || fresh;
  const { stage, values, history, complete, independent } = state;
  const [selected, select] = useState(stage),
    [hint, reveal] = useState(false),
    [view, setView] = useState("Results"),
    [reset, ask] = useState(false),
    [preview, peek] = useState(stage),
    [json, edit] = useState(""),
    [notice, message] = useState("");
  const tests = useRef<HTMLDivElement>(null);
  const update = (patch: Partial<Workspace>) =>
    save({ projects: { ...p.projects, [pr.id]: { ...state, ...patch } } });
  const node = pr.nodes[selected],
    step = pr.steps[stage],
    recent = history.filter((a) => a.stage === stage),
    previous = recent.at(-1);
  const match =
    previous &&
    Object.keys(values).every((k) => values[k] === previous.values[k]);
  const before = match ? recent.at(-2) : previous;
  const result = pr.run(values, stage),
    passed = match && passing(result, stage);
  const current = result.checks[stage];
  const failures = result.checks
    .slice(0, stage + 1)
    .flat()
    .filter((c) => !c[1]);
  const regression = result.checks
    .slice(0, stage)
    .flat()
    .filter((c) => !c[1]);
  const fields = pr.nodes.flatMap((n) => n.fields);
  const related = tasks.filter((t) => pr.models.includes(t.lesson.id));
  function focus(n: number) {
    select(n);
    message("");
    edit("");
  }
  function modify(v: State) {
    update({ values: v });
    message("");
  }
  function checkpoint() {
    if (!passed || complete) return;
    if (stage === pr.steps.length - 1) {
      update({ complete: true });
      setView("Results");
      reveal(false);
    } else {
      const k = stage + 1;
      update({ stage: k });
      focus(k);
      peek(k);
      reveal(false);
      setView("Results");
    }
    window.scrollTo(0, 0);
  }
  function run() {
    peek(stage);
    update({ history: [...history, { values, stage }].slice(-40) });
    setView("Results");
    if (failures.length && !independent) focus(failures[0][3]);
    requestAnimationFrame(() => {
      if (
        tests.current &&
        tests.current.getBoundingClientRect().bottom > window.innerHeight
      )
        tests.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }
  function restart() {
    update({ ...fresh, independent });
    focus(0);
    reveal(false);
    setView("Results");
    ask(false);
    peek(0);
    window.scrollTo(0, 0);
  }
  const catalog = () => go("Virtual Labs");
  return (
    <div className="studio">
      <div className="row">
        <button className="link" onClick={catalog}>
          <I.ChevronLeft />
          All projects
        </button>
        <div className="laboptions">
          <div className="segmented">
            {["Guided", "Challenge"].map((s, i) => (
              <button
                key={s}
                aria-pressed={!!i === independent}
                onClick={() => {
                  reveal(false);
                  update({ independent: !!i });
                }}
              >
                {s}
              </button>
            ))}
          </div>
          <button
            className="icon"
            onClick={() => ask(!reset)}
            aria-label="Restart project"
            title="Restart project"
          >
            <I.RotateCcw />
          </button>
        </div>
      </div>
      {reset && (
        <div className="row resetbar">
          <span>
            Clear this project’s saved configuration, runs and progress?
          </span>
          <div className="buttons">
            <button onClick={() => ask(false)}>Cancel</button>
            <button onClick={restart}>Restart</button>
          </div>
        </div>
      )}
      <div className="studiotitle">
        <h1>{pr.title}</h1>
        <small>
          <I.Cloud />
          Local simulation · No AWS charges
        </small>
      </div>
      <p className="brief">{pr.brief}</p>
      <div className="rail">
        {pr.steps.map(([s], i) => (
          <button
            aria-current={i === stage ? "step" : undefined}
            key={s}
            className={i === preview ? "shown" : ""}
            onClick={() => peek(i)}
          >
            <span>{complete || i < stage ? <I.Check /> : i + 1}</span>
            {s}
          </button>
        ))}
      </div>
      {preview !== stage && (
        <div className="row reviewstage">
          <div>
            <b>{pr.steps[preview][0]}</b>
            <p>{pr.steps[preview][1]}</p>
            {preview < stage ? (
              <p>{pr.steps[preview][3]}</p>
            ) : (
              <small>
                Upcoming stage · Complete the current test to advance.
              </small>
            )}
          </div>
          <button onClick={() => peek(stage)}>Current stage</button>
        </div>
      )}
      {complete ? (
        <div className="graduate">
          <I.CircleCheckBig />
          <div>
            <h2>Project complete</h2>
            <p>All four stages passed together. {step[3]}</p>
            <div className="buttons">
              {related.length > 0 && (
                <button onClick={() => go("Quick quiz", related[0].key)}>
                  Practice {related[0].key}
                  <I.ArrowUpRight />
                </button>
              )}
              <button onClick={catalog}>Other projects</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mission">
          <div>
            <small>
              Stage {stage + 1} of {pr.steps.length}
            </small>
            <h3>{step[1]}</h3>
            {!independent && (
              <div className="hintrow">
                <button
                  className="link"
                  aria-expanded={hint}
                  onClick={() => reveal(!hint)}
                >
                  <I.Lightbulb />
                  {hint ? "Hide hint" : "Show hint"}
                </button>
                <span>Edit resources below, then run the test.</span>
              </div>
            )}
            {hint && !independent && <p>{step[2]}</p>}
          </div>
          <button className="primary" onClick={passed ? checkpoint : run}>
            {passed ? (
              <>
                {stage === 3 ? "Finish project" : "Next stage"}
                <I.ArrowRight />
              </>
            ) : (
              <>
                <I.Play />
                Run test
              </>
            )}
          </button>
        </div>
      )}
      <div className="bench">
        <div className="diagram">
          <div className="row">
            <strong>Resources</strong>
            <small>
              {complete
                ? "Verified snapshot"
                : match
                  ? "Tested configuration"
                  : "Live preview"}
            </small>
          </div>
          <div className="chain">
            {pr.nodes.map((n, i) => {
              const broken =
                !independent && match && failures.some((c) => c[3] === i);
              return (
                <button
                  aria-pressed={i === selected}
                  className={broken ? "issue" : ""}
                  onClick={() => focus(i)}
                  key={n.name}
                >
                  <ResourceIcon kind={n.kind} index={i} />
                  <b>{n.name}</b>
                  <small>{n.kind}</small>
                  {broken && <I.CircleAlert />}
                </button>
              );
            })}
          </div>
          <div className="readings">
            {result.metrics.map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          {result.fleet && (
            <Fleet timeline={result.fleet} key={stage} zones={values.zones} />
          )}
          {(!result.fleet || stage > 0) && (
            <Plot
              plot={result.plot}
              last={before && pr.run(before.values, stage).plot}
            />
          )}
        </div>
        <div className="inspector">
          <div className="row">
            <small>Resource {selected + 1} / 4</small>
            <div className="stepper">
              <button
                aria-label="Previous resource"
                disabled={!selected}
                onClick={() => focus(selected - 1)}
              >
                <I.ChevronLeft />
              </button>
              <button
                aria-label="Next resource"
                disabled={selected === 3}
                onClick={() => focus(selected + 1)}
              >
                <I.ChevronRight />
              </button>
            </div>
          </div>
          <h2>{node.name}</h2>
          <p>{node.purpose}</p>
          <fieldset disabled={complete} key={node.name}>
            {node.fields.map((f) => (
              <Config
                key={f.key}
                f={f}
                value={values[f.key]}
                set={(x) => modify({ ...values, [f.key]: x })}
              />
            ))}
          </fieldset>
          {!complete && (
            <div className="row">
              <button
                className="link"
                onClick={() =>
                  modify({
                    ...values,
                    ...Object.fromEntries(
                      node.fields.map((f) => [f.key, f.initial]),
                    ),
                  })
                }
              >
                <I.Undo2 />
                Reset resource
              </button>
              {!match && previous && (
                <button
                  className="link"
                  onClick={() => modify(previous.values)}
                >
                  Undo edits
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {!complete && (
        <button
          className="primary mobiletest"
          onClick={passed ? checkpoint : run}
        >
          {passed
            ? stage === 3
              ? "Finish project"
              : "Next stage"
            : "Run test"}{" "}
          <I.ArrowRight />
        </button>
      )}
      <div className="testarea" ref={tests}>
        <div className="tabs">
          {["Results", "Event trace", "Run history", "Configuration"].map(
            (t) => (
              <button
                key={t}
                aria-pressed={view === t}
                onClick={() => {
                  setView(t);
                  if (t === "Configuration") {
                    message("");
                    edit(JSON.stringify(values, null, 2));
                  }
                }}
              >
                {t}
              </button>
            ),
          )}
        </div>
        {view === "Results" ? (
          <div aria-live="polite">
            {match ? (
              <h3 className={passed ? "good" : "weak"}>
                {passed
                  ? "Stage passed"
                  : failures.length + " checks need attention"}
              </h3>
            ) : (
              <h3>
                {previous
                  ? "Changes pending. Run the test again."
                  : "Acceptance checks"}
              </h3>
            )}
            {passed && (
              <div className="stagepass">
                <p>{step[3]}</p>
                {!complete && (
                  <button className="primary" onClick={checkpoint}>
                    {stage === 3
                      ? "Complete project"
                      : "Continue to stage " + (stage + 2)}
                    <I.ArrowRight />
                  </button>
                )}
              </div>
            )}
            {regression.length > 0 && match && (
              <p className="weak">
                A change broke an earlier requirement. Fix it before continuing.
              </p>
            )}
            {[...regression, ...current].map(([k, b, msg, i]) => (
              <button
                key={k}
                className="checkline"
                onClick={() => {
                  focus(i);
                  window.scrollTo({
                    top:
                      document.querySelector(".bench")!.getBoundingClientRect()
                        .top +
                      window.scrollY -
                      80,
                  });
                }}
              >
                {!match ? (
                  <I.CircleDashed />
                ) : b ? (
                  <I.CircleCheck className="good" />
                ) : (
                  <I.CircleX className="weak" />
                )}
                <span>{k}</span>
                <small>
                  {!match ? "Awaiting test" : independent && !b ? "Unmet" : msg}
                </small>
                <I.ChevronRight />
              </button>
            ))}
          </div>
        ) : view === "Event trace" ? (
          <div className="eventtrace">
            <b>Replay preview · {step[0]}</b>
            {result.events.map((e, i) => (
              <code key={i}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {e}
              </code>
            ))}
          </div>
        ) : view === "Run history" ? (
          <>
            {!history.length && (
              <p>
                Run a test to record a snapshot. Each project keeps the last 40
                runs.
              </p>
            )}
            {history
              .map(({ stage: k, values: v }, i) => {
                const run = pr.run(v, k);
                return (
                  <details key={i}>
                    <summary>
                      Stage {k + 1} · Attempt {i + 1} ·{" "}
                      {passing(run, k) ? "Passed" : "Needs work"}
                    </summary>
                    <p>
                      {run.metrics.map(([a, b]) => a + " " + b).join(" · ")}
                    </p>
                    <ul>
                      {fields.map((f) => (
                        <li key={f.key}>
                          {f.label} · {display(f, v[f.key])}
                          {v[f.key] !== values[f.key]
                            ? " → now " + display(f, values[f.key])
                            : ""}
                        </li>
                      ))}
                    </ul>
                    {!complete && (
                      <button
                        onClick={() => {
                          modify(v);
                          focus(0);
                          setView("Results");
                        }}
                      >
                        Load these settings
                      </button>
                    )}
                  </details>
                );
              })
              .reverse()}
          </>
        ) : (
          <>
            <p>
              Edit the local simulation settings. Option numbers start at zero.
              You can copy a configuration between devices. Progress requires
              running each test.
            </p>
            <div className="configedit">
              <textarea
                aria-label="Simulation configuration"
                readOnly={complete}
                value={json}
                onChange={(e) => edit(e.target.value)}
              />
              <div>
                {fields.map((f) => (
                  <small key={f.key}>
                    <b>{f.key}</b> ·{" "}
                    {f.choices?.join(" / ") || f.min + "–" + f.max}
                  </small>
                ))}
              </div>
            </div>
            {!complete && (
              <button
                onClick={() => {
                  try {
                    const raw = JSON.parse(json);
                    if (validate(pr, raw)) {
                      modify(raw);
                      message("Settings applied. Run the stage test.");
                      return;
                    }
                  } catch {}
                  message(
                    "Check the field names, integer ranges and JSON syntax.",
                  );
                }}
              >
                Apply configuration
              </button>
            )}
            <p role="status">{notice}</p>
          </>
        )}
      </div>
      <details className="assumptions">
        <summary>Workload and model assumptions</summary>
        <p>{pr.scenario}</p>
        <a href={pr.docs} target="_blank" rel="noreferrer">
          AWS documentation <I.ArrowUpRight />
        </a>
      </details>
      {related.length > 0 && (
        <div className="buttons labfooter">
          <button className="link" onClick={() => go("Curriculum")}>
            Curriculum
            <I.ArrowUpRight />
          </button>
          {related.map((t) => (
            <button
              key={t.key}
              onClick={() => go("Virtual Labs", "drill-" + t.key)}
            >
              Drill {t.key} · {t.lesson.service}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
