import { useState, useEffect } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  Clock,
  Flag,
  Lightbulb,
  Target,
  X,
  RotateCcw,
  BookOpen,
  Shuffle,
  AlarmClock,
  ChevronRight,
} from "lucide-react";
import {
  bankFor,
  concepts,
  correct,
  order,
  weighted,
  shuffle,
  last,
  title,
  type Question,
} from "./bank";
import { day, type Props } from "./data";
export function Answers({
  q,
  value,
  pick,
  reveal = false,
  help = false,
}: {
  q: Question;
  value: string[];
  pick: (v: string[]) => void;
  reveal?: boolean;
  help?: boolean;
}) {
  let pieces = q.prompt.split("**"),
    multiple = q.answer.length > 1;
  return (
    <div className="answers">
      <div className="stem">
        {pieces[0]}
        {help || reveal ? <mark>{pieces[1]}</mark> : pieces[1]}
        {pieces[2]}
      </div>
      <small>{multiple ? "Select TWO answers" : "Select one answer"}</small>
      {q.options.map((k, j) => {
        let chosen = value.includes(k),
          yes = q.answer.includes(k);
        return (
          <button
            key={k}
            aria-pressed={chosen}
            aria-disabled={reveal}
            disabled={!reveal && multiple && value.length === 2 && !chosen}
            className={
              reveal
                ? yes
                  ? "right"
                  : chosen
                    ? "wrong"
                    : ""
                : chosen
                  ? "picked"
                  : ""
            }
            onClick={() => {
              if (!reveal)
                pick(
                  !multiple
                    ? [k]
                    : chosen
                      ? value.filter((x) => x !== k)
                      : value.length < 2
                        ? [...value, k]
                        : value,
                );
            }}
          >
            <span className={multiple ? "letter squareletter" : "letter"}>
              {reveal && yes ? (
                <Check />
              ) : reveal && chosen ? (
                <X />
              ) : (
                String.fromCharCode(65 + j)
              )}
            </span>
            <div>
              {concepts[k].title}
              {reveal && <p>{concepts[k].why}</p>}
            </div>
          </button>
        );
      })}
    </div>
  );
}
type Session = {
  items: Question[];
  timed: boolean;
  end: number;
  answers: Record<number, string[]>;
  times: Record<number, number>;
  flags: number[];
  i: number;
  done: boolean;
  checked: number[];
  start: number;
};
function session(items: Question[], timed: boolean, minutes: number): Session {
  return {
    items: items.map((q) => ({ ...q, options: shuffle(q.options) })),
    timed,
    end: Date.now() + minutes * 60000,
    answers: {},
    times: {},
    flags: [],
    i: 0,
    done: false,
    checked: [],
    start: Date.now(),
  };
}
const empty = session([], false, 0);
export default function Quiz({
  p,
  save,
  exam,
  go,
  all,
  page,
  scope,
}: Props & { page: string; scope: string }) {
  const bank = bankFor(exam.code),
    missed = bank.filter((q) => last(p, q.id)?.correct === false);
  const [filter, setFilter] = useState("All"),
    [domains, select] = useState<string[]>([]),
    [count, size] = useState(10),
    [help, hint] = useState(false),
    [confirm, ask] = useState(false);
  let scopes: Record<string, Question[]> = {
    All: bank,
    Unseen: bank.filter((q) => !last(p, q.id)),
    Missed: missed,
    Bookmarked: bank.filter((q) => p.saved.includes(q.id)),
    "Select two": bank.filter((q) => q.answer.length === 2),
  };
  const filtered = scopes[filter].filter(
    (q) => !domains.length || domains.includes(q.key.split(".")[0]),
  );
  function mock() {
    const n = Math.min(exam.count, bank.length);
    return session(
      weighted(shuffle(bank), exam, n),
      true,
      (exam.minutes * n) / exam.count,
    );
  }
  const [s, set] = useState(() =>
    page === "Mock Exams"
      ? mock()
      : page === "Quick quiz"
        ? session(
            order(
              scope === "missed"
                ? missed
                : scope
                  ? bank.filter(
                      (q) => q.key === scope || q.key.startsWith(scope + "."),
                    )
                  : bank,
              p,
            ).slice(0, scope ? bank.length : 5),
            false,
            0,
          )
        : empty,
  );
  const [now, tick] = useState(Date.now);
  let { i, items, answers, done, checked, flags, timed } = s,
    q = items[i],
    v = answers[i] || [],
    reveal = checked.includes(i) || done,
    seconds = Math.max(0, Math.ceil((s.end - now) / 1000));
  function patch(a: Partial<Session>) {
    set((old) => ({ ...old, ...a }));
  }
  function timing() {
    return {
      ...s.times,
      [i]: (s.times[i] || 0) + (checked.includes(i) ? 0 : Date.now() - s.start),
    };
  }
  function mark(positions: number[]) {
    let times = timing();
    save({
      answers: [
        ...p.answers,
        ...positions.map((j) => ({
          key: items[j].key,
          id: items[j].id,
          correct: correct(items[j], answers[j] || []),
          time: Math.round((times[j] || 0) / 1000),
          stamp: day(),
        })),
      ],
    });
    patch({ checked: [...checked, ...positions], times });
  }
  function finish() {
    if (done) return;
    mark(items.map((_, j) => j).filter((j) => !checked.includes(j)));
    patch({ done: true });
    ask(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!timed || done) return;
    const handle = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(handle);
  }, [timed, done]);
  useEffect(() => {
    if (timed && !done && seconds <= 0) finish();
  }, [seconds, timed, done]);
  function jump(j: number) {
    patch({ i: j, start: Date.now(), times: timing() });
    ask(false);
    hint(false);
    window.scrollTo(0, 0);
  }
  function start(x: Session) {
    ask(false);
    hint(false);
    tick(Date.now());
    set(x);
    window.scrollTo(0, 0);
  }
  let full = bank.length >= exam.count,
    limit = Math.min(bank.length, exam.count);
  if (!q)
    return (
      <div className="practicehome">
        <div className="sectionhead">
          <h1>Practice exams</h1>
          <small>
            {bank.length} original questions · {exam.code}
          </small>
        </div>
        <div className="cards modes">
          {(
            [
              [
                "Quick quiz",
                "5 questions · Instant feedback",
                Shuffle,
                () => start(session(order(bank, p).slice(0, 5), false, 0)),
              ],
              [
                "Review mistakes",
                missed.length + " to revisit",
                RotateCcw,
                () => start(session(shuffle(missed), false, 0)),
              ],
              [
                full ? "Mock exam" : "Timed practice",
                limit +
                  " questions · " +
                  Math.ceil((limit * exam.minutes) / exam.count) +
                  " min",
                AlarmClock,
                () => start(mock()),
              ],
            ] as const
          ).map(([name, label, Icon, action], j) => (
            <button
              className="panel"
              key={name}
              onClick={action}
              disabled={j === 1 && !missed.length}
            >
              <span className={"square s" + j}>
                <Icon />
              </span>
              <span>
                <b>{name}</b>
                <small>{label}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
        <div className="panel">
          <h2>Build a practice set</h2>
          <p>
            Choose a question type and any mix of domains. Leave all domains
            unchecked to practice the entire exam.
          </p>
          <div className="filters">
            {Object.entries(scopes).map(([k, a]) => (
              <button
                key={k}
                className={filter === k ? "active" : ""}
                onClick={() => setFilter(k)}
              >
                {k} · {a.length}
              </button>
            ))}
          </div>
          {exam.domains.map((d) => {
            let pool = scopes[filter].filter((q) =>
              q.key.startsWith(d.id + "."),
            );
            const picked = domains.includes(d.id);
            return (
              <button
                key={d.id}
                className={"pickdomain " + (picked ? "picked" : "")}
                aria-pressed={picked}
                onClick={() =>
                  select(
                    picked
                      ? domains.filter((id) => id !== d.id)
                      : [...domains, d.id],
                  )
                }
              >
                <span className="letter squareletter">
                  {picked ? <Check /> : null}
                </span>
                <span>
                  {d.title}
                  <small>{d.weight}% of exam</small>
                </span>
                <small>
                  {pool.length} {pool.length === 1 ? "question" : "questions"}
                </small>
              </button>
            );
          })}
          {!filtered.length && (
            <p role="status">
              No questions match these filters.{" "}
              <button
                className="link"
                onClick={() => {
                  select([]);
                  setFilter("All");
                }}
              >
                Reset filters
              </button>
            </p>
          )}
          <div className="row footer">
            <label>
              Questions{" "}
              <select
                aria-label="Set size"
                value={count}
                onChange={(e) => size(+e.target.value)}
              >
                {[5, 10, 20, 30, 50, 999].map((n) => (
                  <option key={n} value={n}>
                    {n === 999 ? "All" : n}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!filtered.length}
              className="primary"
              onClick={() =>
                start(session(order(filtered, p).slice(0, count), false, 0))
              }
            >
              Practice {Math.min(count, filtered.length)} <ArrowRight />
            </button>
          </div>
        </div>
        <small>
          Original study material. Scores are raw accuracy.{" "}
          {full
            ? "Timed sets use the official length and approximate domain weights."
            : "Timed sets use the exam pace with a smaller question count."}
        </small>
      </div>
    );
  let wrong = items.filter((x, j) => !correct(x, answers[j] || []));
  if (done)
    return (
      <div className="reader">
        <div className="panel">
          <small>
            {timed ? "Timed results" : "Practice results"} · {exam.code}
          </small>
          <h1>
            {items.length - wrong.length} / {items.length} correct
          </h1>
          <p>
            Raw practice accuracy ·{" "}
            {Math.round(100 * (1 - wrong.length / items.length))}%
          </p>
          {exam.domains.map((d) => {
            let n = items.filter((x) => x.key.startsWith(d.id + ".")).length;
            return n ? (
              <div key={d.id} className="setting">
                {d.title}
                <b>
                  {n - wrong.filter((x) => x.key.startsWith(d.id + ".")).length}{" "}
                  / {n}
                </b>
              </div>
            ) : null;
          })}
          <div className="row footer">
            <button onClick={() => start(empty)}>New set</button>
            {wrong.length > 0 && (
              <button
                className="primary"
                onClick={() => start(session(wrong, false, 0))}
              >
                Retry missed <RotateCcw />
              </button>
            )}
          </div>
        </div>
        {items.map((x, j) => (
          <details key={x.id} className="panel">
            <summary>
              <span className={wrong.includes(x) ? "weak" : "good"}>
                {j + 1}.{" "}
                {wrong.includes(x)
                  ? answers[j]?.length
                    ? "Incorrect"
                    : "Unanswered"
                  : "Correct"}
              </span>{" "}
              · {title(all.find((t) => t.key === x.key)!)}{" "}
              {flags.includes(j) && "⚑"}
            </summary>
            <Answers q={x} value={answers[j] || []} pick={() => {}} reveal />
            <button className="link" onClick={() => go("Lesson", x.key)}>
              Open lesson <BookOpen />
            </button>
          </details>
        ))}
        <a href={exam.guide}>Exam guide ↗</a>
      </div>
    );
  let unanswered = items.filter(
    (x, j) => answers[j]?.length !== x.answer.length,
  ).length;
  return (
    <div className="quizgrid">
      <div className="panel">
        <div className="row">
          <b>
            Question {i + 1} of {items.length}
          </b>
          <div>
            <button
              className={flags.includes(i) ? "active" : ""}
              aria-label="Flag"
              aria-pressed={flags.includes(i)}
              title="Flag"
              onClick={() =>
                patch({
                  flags: flags.includes(i)
                    ? flags.filter((x) => x !== i)
                    : [...flags, i],
                })
              }
            >
              <Flag fill={flags.includes(i) ? "currentColor" : "none"} />
            </button>
            <button
              aria-label="Bookmark"
              aria-pressed={p.saved.includes(q.id)}
              title="Bookmark"
              onClick={() =>
                save({
                  saved: p.saved.includes(q.id)
                    ? p.saved.filter((k) => k !== q.id)
                    : [...p.saved, q.id],
                })
              }
            >
              <Bookmark
                fill={p.saved.includes(q.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
        <progress value={i + 1} max={items.length} />
        {reveal && (
          <p className={correct(q, v) ? "good" : "weak"} role="status">
            {correct(q, v)
              ? "Correct"
              : "Review the highlighted requirement and compare the options."}
          </p>
        )}
        <Answers
          q={q}
          value={v}
          pick={(a) => patch({ answers: { ...answers, [i]: a } })}
          reveal={reveal}
          help={help}
        />
        <div className="row footer">
          <button disabled={!i} onClick={() => jump(i - 1)}>
            <ChevronLeft />
            Previous
          </button>
          {!timed && !reveal ? (
            <>
              <button className="link" onClick={() => hint(!help)}>
                <Lightbulb />
                {help ? "Hide clue" : "Show clue"}
              </button>
              <button
                className="primary"
                disabled={v.length !== q.answer.length}
                onClick={() => mark([i])}
              >
                Check answer
              </button>
            </>
          ) : i + 1 < items.length ? (
            <button className="primary" onClick={() => jump(i + 1)}>
              Next <ArrowRight />
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => (timed || unanswered ? ask(true) : finish())}
            >
              Finish set
            </button>
          )}
        </div>
        {reveal && (
          <small>
            Objective {q.key} · {all.find((t) => t.key === q.key)?.label}{" "}
            <a href={exam.guide} target="_blank" rel="noreferrer">
              Guide ↗
            </a>
          </small>
        )}
      </div>
      <div className="panel navigator">
        <h3>
          {timed ? (
            <>
              <Clock /> {Math.floor(seconds / 60)}:
              {String(seconds % 60).padStart(2, "0")} left
            </>
          ) : (
            <>
              <Target /> Practice set
            </>
          )}
        </h3>
        <p>
          {unanswered} unanswered · {flags.length} flagged
        </p>
        <div className="numbers">
          {items.map((x, j) => (
            <button
              className={
                (i === j ? "current " : "") +
                (answers[j]?.length === x.answer.length ? "active" : "")
              }
              key={x.id}
              onClick={() => jump(j)}
            >
              {j + 1}
              {flags.includes(j) && <Flag />}
            </button>
          ))}
        </div>
        <small>
          Leaving ends this attempt.{" "}
          {timed ? "Answers appear after submission." : ""}
        </small>
        <button className="link" onClick={() => ask(true)}>
          Submit set
        </button>
      </div>
      {confirm && (
        <div className="backdrop">
          <div className="panel" role="dialog">
            <h2>Submit your answers?</h2>
            <p>
              {unanswered} unanswered. Incomplete answers count as incorrect.
            </p>
            <button onClick={() => ask(false)}>Keep working</button>
            <button className="primary" onClick={finish}>
              Submit now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
