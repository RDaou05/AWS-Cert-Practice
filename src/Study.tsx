import { Scaling } from "./Demo";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Lightbulb,
  ChevronLeft,
  Shuffle,
  MousePointerClick,
  Flag,
  BookOpen,
  Target,
  RotateCcw,
} from "lucide-react";
import { type Props, type Task, day, unique } from "./data";
import {
  concepts,
  bankFor,
  order,
  title,
  shuffle,
  correct,
  type Question,
} from "./bank";
import { Answers } from "./Quiz";
import { ProjectCallout } from "./Studio";
import { Lab } from "./Lab";
import { Glossary } from "./Compare";
function Match({ options, finish }: { options: string[]; finish: () => void }) {
  const [keys] = useState(() => shuffle(options)),
    [prompts] = useState(() => shuffle(options)),
    [choice, select] = useState(""),
    [matched, add] = useState<string[]>([]),
    [feedback, show] = useState("");
  return (
    <>
      <h2>Match each requirement</h2>
      <p>Pick a requirement on the left and the best fit on the right.</p>
      <div className="pairs">
        <div>
          {prompts.map((k) => (
            <button
              key={k}
              disabled={matched.includes(k)}
              className={choice === k ? "picked" : ""}
              onClick={() => {
                select(k);
                show("");
              }}
            >
              {matched.includes(k) && <Check />}
              {concepts[k].clue}
            </button>
          ))}
        </div>
        <div>
          {keys.map((k) => (
            <button
              key={k}
              disabled={!choice || matched.includes(k)}
              onClick={() => {
                if (choice === k) {
                  add([...matched, k]);
                  select("");
                  show("");
                  if (matched.length + 1 === options.length) finish();
                } else show(concepts[k].why);
              }}
            >
              {matched.includes(k) && <Check />}
              {concepts[k].title}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite">
        {feedback || matched.length + " of " + keys.length + " matched"}
      </p>
    </>
  );
}
function Cards({ options }: { options: string[] }) {
  const [current, set] = useState(0),
    [flipped, flip] = useState(false);
  let item = concepts[options[current]];
  return (
    <div className="concept">
      <button className="studycard" onClick={() => flip(!flipped)}>
        <small>
          {flipped ? "What to remember" : "Key decision"} · {current + 1} /{" "}
          {options.length}
        </small>
        <h2>{flipped ? item.title : item.clue}</h2>
        {flipped && <p>{item.why}</p>}
        <span>
          <RotateCcw /> {flipped ? "Flip back" : "Reveal concept"}
        </span>
      </button>
      <div className="row">
        <button
          disabled={!current}
          onClick={() => {
            set(current - 1);
            flip(false);
          }}
        >
          Back
        </button>
        {options.map((k, i) => (
          <button
            aria-label={"Card " + (i + 1)}
            key={k}
            className={i === current ? "dot active" : "dot"}
            onClick={() => {
              set(i);
              flip(false);
            }}
          />
        ))}
        <button
          disabled={current === options.length - 1}
          onClick={() => {
            set(current + 1);
            flip(false);
          }}
        >
          Next
        </button>
      </div>
    </div>
  );
}
export default function Study(props: Props & { t: Task }) {
  let { p, t, all, exam, save, go } = props,
    l = t.lesson;
  const [questions] = useState(() =>
    order(
      bankFor(exam.code).filter((q) => q.key === t.key),
      p,
    ).map((q) => ({ ...q, options: shuffle(q.options) })),
  );
  const [idx, change] = useState(0),
    [answer, pick] = useState<string[]>([]),
    [checked, reveal] = useState(false),
    [matched, finish] = useState(false),
    [hint, show] = useState(false),
    [start, time] = useState(Date.now);
  const core = Array.from(new Set(questions.flatMap((q) => q.answer)));
  let q: Question = questions[idx],
    opts = Array.from(
      new Set([...core, ...(questions[idx]?.options || [])]),
    ).slice(0, Math.max(4, core.length)),
    steps = [
      ["Concepts", BookOpen],
      ["Match", Shuffle],
      ...(l ? [["Experiment", MousePointerClick] as const] : []),
      ["Exam check", Target],
    ] as const;
  const end = steps.length - 1,
    [pos, jump] = useState(Math.min(p.steps[t.key] || 0, end));
  function move(n: number) {
    jump(n);
    save({ steps: { ...p.steps, [t.key]: n } });
    time(Date.now());
    window.scrollTo(0, 0);
  }
  function check() {
    reveal(true);
    save({
      answers: [
        ...p.answers,
        {
          key: t.key,
          id: q.id,
          correct: correct(q, answer),
          time: Math.round((Date.now() - start) / 1000),
          stamp: day(),
        },
      ],
    });
  }
  function again() {
    change((idx + 1) % questions.length);
    pick([]);
    reveal(false);
    show(false);
    time(Date.now());
    window.scrollTo(0, 0);
  }
  let next = all[all.indexOf(t) + 1],
    passed = checked && correct(q, answer);
  function done() {
    save({
      passed: unique(p.passed, t.key),
      done: unique(p.done, t.key),
      steps: { ...p.steps, [t.key]: 0 },
    });
    go(next ? "Lesson" : "Learn", next?.key);
  }
  if (!q) return <p>Study materials unavailable for this task.</p>;
  return (
    <section className="reader">
      <button
        className="link"
        onClick={() => go("Exam guide", t.key.split(".")[0])}
      >
        <ChevronLeft />
        {t.domain}
      </button>
      <h1>
        {t.key} · {title(t)}
      </h1>
      <div className="steps">
        {steps.map(([name, Icon], i) => (
          <button
            key={name}
            className={pos === i ? "active" : ""}
            onClick={() => move(i)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      {pos === 2 && l ? (
        <>
          <ProjectCallout props={props} model={l.id} />
          <h3>Quick drill</h3>
          <Lab {...props} />
        </>
      ) : (
        <div className="panel">
          {pos === 0 ? (
            <>
              <div className="objective">
                <Flag />
                <div>
                  <small>Exam objective {t.key}</small>
                  <h3>{t.label}</h3>
                </div>
              </div>
              {l && <p>{l.intro}</p>}
              {l?.id === "cloud" && <Scaling />}
              <Cards key={idx} options={opts} />
              {l && (
                <details>
                  <summary>How it works</summary>
                  <p>{l.detail}</p>
                  <p>{l.limit}</p>
                </details>
              )}
            </>
          ) : pos === 1 ? (
            <Match
              key={idx}
              options={questions[idx].options}
              finish={() => finish(true)}
            />
          ) : (
            <>
              <div className="row">
                <h2>Exam check</h2>
                <small>
                  {exam.code} · {idx + 1} / {questions.length}
                </small>
              </div>
              {checked && (
                <div className={passed ? "success" : "caution"} role="status">
                  {passed
                    ? "Correct. You can complete this lesson."
                    : "Look at the highlighted requirement. " +
                      q.answer.map((k) => concepts[k].why).join(" ")}
                </div>
              )}
              <Answers
                q={q}
                value={answer}
                pick={pick}
                reveal={checked}
                help={hint}
              />
              {!checked ? (
                <div className="row">
                  <button className="link" onClick={() => show(!hint)}>
                    <Lightbulb />
                    {hint ? "Hide clue" : "Show clue"}
                  </button>
                  <button
                    className="primary"
                    disabled={answer.length !== q.answer.length}
                    onClick={check}
                  >
                    Check answer
                  </button>
                </div>
              ) : (
                <div className="row">
                  <button onClick={again}>
                    {questions.length === 1 ? "Try again" : "Another question"}
                  </button>
                  {passed ? (
                    <button className="primary" onClick={done}>
                      Complete lesson <Check />
                    </button>
                  ) : (
                    <button onClick={() => move(0)}>Review concepts</button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {pos < end && (
        <div className="row">
          <button
            onClick={() => (pos === 0 ? go("Curriculum") : move(pos - 1))}
          >
            <ChevronLeft />
            Back
          </button>
          <button className="primary" onClick={() => move(pos + 1)}>
            {pos === 1 && !matched
              ? "Skip to"
              : pos === 2 && !p.labs.includes(t.key)
                ? "Skip to"
                : "Next ·"}{" "}
            {steps[pos + 1][0]} <ArrowRight />
          </button>
        </div>
      )}
      <div className="extras">
        <div className="row">
          <button className="link" onClick={() => go("Flashcards", t.key)}>
            Review flashcards <ArrowRight />
          </button>
          <button className="link" onClick={() => go("Quick quiz", t.key)}>
            Practice this objective · {questions.length}{" "}
            {questions.length === 1 ? "question" : "questions"}
            <ArrowRight />
          </button>
        </div>
        <details>
          <summary>Exam skills and notes</summary>
          {t.skills.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
          <textarea
            aria-label="Notes"
            placeholder="Write a study note"
            value={p.notes[t.key] || ""}
            onChange={(e) =>
              save({ notes: { ...p.notes, [t.key]: e.target.value } })
            }
          />
          {l && <a href={l.url}>Service docs ↗</a>}{" "}
          <a href={exam.guide}>Exam guide ↗</a>
        </details>
        <Glossary />
      </div>
    </section>
  );
}
