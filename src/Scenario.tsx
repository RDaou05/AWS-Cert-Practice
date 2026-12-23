import { useState } from "react";
import cases from "./cases.json";
import { concepts, shuffle } from "./bank";
import type { Exam } from "./data";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
export function Scenario({ exam }: { exam: Exam }) {
  const [name, intro, ...raw] =
    cases[exam.code.slice(0, 3) as keyof typeof cases];
  const [steps] = useState(() =>
    (raw as string[][]).map(([label, text, key, ...others]) => ({
      label,
      text,
      key,
      choices: shuffle([key, ...others]),
    })),
  );
  const [path, set] = useState<string[]>([]),
    [i, open] = useState(0),
    s = steps[i],
    result = path[i],
    passed = steps.filter((x, j) => path[j] === x.key);
  return (
    <div className="reader">
      <div className="panel">
        <small>{exam.code} · Case study</small>
        <h2>{name}</h2>
        <p>{intro}</p>
        <div className="casepath">
          {steps.map((x, j) => (
            <button
              key={j}
              disabled={j > path.length}
              className={
                i === j
                  ? "active"
                  : !path[j]
                    ? ""
                    : x.key === path[j]
                      ? "good"
                      : "weak"
              }
              onClick={() => open(j)}
            >
              <small>0{j + 1}</small>
              {x.label}
              {x.key === path[j] && <Check />}
            </button>
          ))}
        </div>
        {s ? (
          <>
            <h3>{s.text}</h3>
            {s.choices.map((k) => (
              <button
                key={k}
                className={"pickdomain " + (k === result ? "picked" : "")}
                onClick={() =>
                  set([...path.slice(0, i), k, ...path.slice(i + 1)])
                }
              >
                {concepts[k].title}
              </button>
            ))}
            {result && (
              <>
                <p className={s.key === result ? "success" : "caution"}>
                  {s.key === result
                    ? "Requirement met. "
                    : "Try a different approach. "}
                  {concepts[result].why}
                </p>
                <button className="primary" onClick={() => open(i + 1)}>
                  {i === 3 ? "Review design" : "Next decision"}
                  <ArrowRight />
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <h2>{passed.length} of 4 requirements met</h2>
            {steps.map((x, j) => (
              <details key={j} open={x.key !== path[j]}>
                <summary>
                  {x.label} · {concepts[path[j]].title}
                </summary>
                {concepts[x.key].title} · {concepts[x.key].why}
              </details>
            ))}
            <button
              onClick={() => {
                set([]);
                open(0);
              }}
            >
              <RotateCcw />
              Start again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
