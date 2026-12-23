import { useState } from "react";
import { concepts, bankFor, shuffle } from "./bank";
import type { Exam } from "./data";
export function Recall({ exam }: { exam: Exam }) {
  function deal() {
    return shuffle(
      Array.from(new Set(bankFor(exam.code).flatMap((x) => x.answer))),
    ).slice(0, 6);
  }
  const [round, newRound] = useState(deal),
    [current, next] = useState(0),
    [missed, miss] = useState(0),
    [picked, set] = useState("");
  const target = round[current],
    correct = target === picked;
  return (
    <div className="panel rapid">
      {target ? (
        <>
          <small>Round {current + 1} / 6</small>
          <h2>{concepts[target].clue}</h2>
          <div className="cards">
            {[...round].sort().map((k) => (
              <button
                key={k}
                disabled={correct || round.slice(0, current).includes(k)}
                className={picked === k ? "picked" : ""}
                onClick={() => {
                  set(k);
                  if (k !== target) miss(missed + 1);
                }}
              >
                {concepts[k].title}
              </button>
            ))}
          </div>
          {picked && (
            <p className={correct ? "good" : "weak"}>
              {correct ? "Correct. " : "Try again. "}
              {concepts[picked].why}
            </p>
          )}
          {correct && (
            <button
              className="primary"
              onClick={() => {
                next(current + 1);
                set("");
              }}
            >
              Continue
            </button>
          )}
        </>
      ) : (
        <>
          <h2>Six matched · {missed} retries</h2>
          <button
            onClick={() => {
              newRound(deal());
              next(0);
              miss(0);
            }}
          >
            Play again
          </button>
        </>
      )}
    </div>
  );
}
