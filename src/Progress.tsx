import {
  Check,
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  Target,
} from "lucide-react";
import { score, day, type Props } from "./data";
import { bankFor, last, title, collection } from "./bank";
import { useState } from "react";
function Activity({ p, go }: Pick<Props, "p" | "go">) {
  const [focus, set] = useState(6);
  const data = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    const stamp = day(date);
    const attempts = p.answers.filter((a) => a.stamp === stamp);
    return {
      stamp,
      short: date.toLocaleDateString("en-US", { weekday: "short" }),
      name: date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
      seconds: p.history[stamp] || 0,
      total: attempts.length,
      correct: attempts.filter((a) => a.correct).length,
    };
  });
  const current = data[focus],
    max = Math.max(...data.map((a) => a.seconds), p.minutes * 60);
  return (
    <div className="panel activity">
      <div>
        <small>Last seven days</small>
        <h2>{current.name}</h2>
        <p aria-live="polite">
          {Math.floor(current.seconds / 60)}m {current.seconds % 60}s studied ·{" "}
          {current.correct} of {current.total} correct
        </p>
        <button className="link" onClick={() => go("Study Planner")}>
          Daily goal · {p.minutes} min <ArrowRight />
        </button>
      </div>
      <div className="week">
        {data.map((item, i) => (
          <button
            key={item.stamp}
            aria-label={item.name}
            aria-pressed={focus === i}
            onClick={() => set(i)}
            onMouseEnter={() => set(i)}
            onFocus={() => set(i)}
          >
            <span>
              <i
                style={{
                  height: item.seconds
                    ? Math.max(4, (item.seconds / max) * 100) + "%"
                    : "0%",
                }}
              />
            </span>
            {item.short}
          </button>
        ))}
      </div>
    </div>
  );
}
export default function Progress({ exam, all, p, go }: Props) {
  let bank = bankFor(exam.code),
    missed = bank.filter((q) => last(p, q.id)?.correct === false),
    t =
      all.find((x) => x.key === missed[0]?.key) ||
      all.find((x) => !p.passed.includes(x.key)),
    history = Object.entries(p.history).sort().reverse();
  return (
    <>
      <div className="cards modes">
        {(
          [
            [BookOpen, "Lessons passed", p.passed.length + " / " + all.length],
            [Target, "Question accuracy", score(p)],
            [
              GraduationCap,
              "Cards reviewed",
              collection(exam, p).filter((c) => p.cards[c.id]).length +
                " / " +
                collection(exam, p).length,
            ],
            [
              Clock,
              "Study time",
              Math.floor(
                Object.values(p.history).reduce((a, b) => a + b, 0) / 60,
              ) + " min",
            ],
          ] as const
        ).map(([Icon, k, v], i) => (
          <div className="panel stat" key={k}>
            <span className={"square s" + i}>
              <Icon />
            </span>
            <div>
              <small>{k}</small>
              <h2>{v}</h2>
            </div>
          </div>
        ))}
      </div>
      <Activity p={p} go={go} />
      {t && (
        <div className="panel row">
          <div>
            <small>
              {missed.length ? "Based on missed questions" : "Next lesson"}
            </small>
            <h2>{title(t)}</h2>
          </div>
          <button className="primary" onClick={() => go("Lesson", t.key)}>
            Study now <ArrowRight />
          </button>
        </div>
      )}
      <section className="panel">
        <h2>Performance by domain</h2>
        <p>
          {bank.filter((q) => last(p, q.id)).length} of {bank.length} distinct
          questions attempted · {p.labs.length} drills validated ·{" "}
          {Object.values(p.projects).filter((s) => s.complete).length} projects
          completed
        </p>
        {exam.domains.map((d) => {
          let part = all.filter((t) => t.domain === d.title);
          return (
            <details key={d.id}>
              <summary>
                {d.title} · {score(p, d.id + ".")}
              </summary>
              {part.map((t) => (
                <button
                  key={t.key}
                  className="pickdomain"
                  onClick={() => go("Lesson", t.key)}
                >
                  <span className="letter">
                    {p.passed.includes(t.key) ? <Check /> : t.key}
                  </span>
                  <span>
                    {title(t)}
                    <small>
                      {p.answers.filter((a) => a.key === t.key).length} attempts
                      ·{" "}
                      {p.answers
                        .filter((a) => a.key === t.key)
                        .reduce((n, a) => n + a.time, 0)}
                      s
                    </small>
                  </span>
                  <small>{score(p, t.key)}</small>
                </button>
              ))}
            </details>
          );
        })}
        <small className="disclaimer">
          Accuracy includes repeat attempts. A correct exam check earns a lesson
          pass. AWS uses a separate scaled score.
        </small>
      </section>
      <section className="panel">
        <h2>Study history</h2>
        {!history.length && (
          <p>Spend ten seconds in a lesson to start your history.</p>
        )}
        {history.map(([k, v]) => (
          <p key={k}>
            {k} · {Math.floor(v / 60)}m {v % 60}s ·{" "}
            {p.answers.filter((a) => a.stamp === k && a.correct).length} correct
            <progress max={p.minutes * 60} value={v} />
          </p>
        ))}
      </section>
    </>
  );
}
