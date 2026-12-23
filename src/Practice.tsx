import { useEffect, useState } from "react";
import * as I from "lucide-react";
import { type Props } from "./data";
import { type Card, collection, deck, shuffle, title } from "./bank";
import { colors } from "./Home";
import { Recall } from "./Recall";

export function Cards({
  exam,
  p,
  save,
  all,
  scope,
}: Props & { scope: string }) {
  const [mode, change] = useState("Review"),
    [adding, add] = useState(false),
    [query, search] = useState(""),
    [filter, choose] = useState(
      exam.domains.some(
        (d) => d.id === scope || d.tasks.some((t) => t.key === scope),
      )
        ? scope
        : "",
    ),
    [dueOnly, due] = useState(true),
    [limit, size] = useState(10),
    [front, setFront] = useState(""),
    [back, setBack] = useState("");
  const [time, tick] = useState(Date.now);
  useEffect(() => {
    let t = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);
  const cards = collection(exam, p);
  const selected = (card: Card) =>
    !filter || card.key === filter || card.key.startsWith(filter + ".");
  const group = cards.filter(selected),
    queue = deck(exam, p),
    ready = queue.filter(selected);
  const [rev, reset] = useState(0);
  const [start, first] = useState("");
  function select(k: string) {
    choose(k);
    first("");
    due(true);
    reset((x) => x + 1);
    search("");
  }
  const tabs = ["Review", "Browse", "Rapid match"];

  const options = [
    ["", "All cards"],
    ...exam.domains.map((d) => [d.id, d.title]),
    ...(p.custom.length ? [["custom", "My cards"]] : []),
  ];
  const found = group.filter((c) =>
    (c.front + " " + c.back + " " + c.key)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="deck">
      <div className="sectionhead">
        <h1>Flashcards</h1>
        <button onClick={() => add(!adding)}>
          {adding ? <I.X /> : <I.Plus />}
          {adding ? "Cancel" : "Add a card"}
        </button>
      </div>
      {adding && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (!front.trim() || !back.trim()) return;
            save({
              custom: [
                ...p.custom,
                [String(Date.now()), front.trim(), back.trim()],
              ],
            });
            setFront("");
            setBack("");
            add(false);
            select("custom");
            change("Review");
          }}
        >
          <div className="controls">
            <label>
              Front
              <input
                required
                value={front}
                aria-label="Front"
                onChange={(e) => setFront(e.target.value)}
              />
            </label>
            <label>
              Back
              <input
                required
                value={back}
                aria-label="Back"
                onChange={(e) => setBack(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={!front.trim() || !back.trim()}
            >
              Add card
            </button>
          </div>
        </form>
      )}
      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={t === mode}
            onClick={() => {
              change(t);
              first("");
            }}
          >
            {t}
          </button>
        ))}
        <small>
          <span>{cards.length} cards</span>
          <span> · {exam.code}</span>
        </small>
      </div>
      {mode === "Rapid match" ? (
        <Recall exam={exam} />
      ) : (
        <div className="split">
          <div className="index">
            <small>Decks</small>
            {options.map(([id, label], i) => (
              <button
                key={id}
                className={filter === id ? "active" : ""}
                onClick={() => select(id)}
              >
                {id && id !== "custom" ? (
                  <i style={{ background: colors[i - 1] }} />
                ) : (
                  <I.Layers />
                )}
                <span>{label}</span>
                <b>
                  {
                    cards.filter(
                      (c) => !id || c.key === id || c.key.startsWith(id + "."),
                    ).length
                  }
                </b>
              </button>
            ))}
            <div className="checkcount">
              <b>
                {cards.filter((c) => p.cards[c.id]).length} / {cards.length}{" "}
                reviewed
              </b>
              <progress
                value={cards.filter((c) => p.cards[c.id]).length}
                max={cards.length}
              />
              <small>{queue.length} due or new</small>
            </div>
          </div>
          <div className="deckcontent">
            <div className="row">
              <select
                aria-label="Filter by objective"
                value={filter}
                onChange={(e) => select(e.target.value)}
              >
                {options.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
                {exam.domains.map((d) => (
                  <optgroup key={d.id} label={d.title}>
                    {all
                      .filter(
                        (t) =>
                          t.domain === d.title &&
                          cards.some((c) => c.key === t.key),
                      )
                      .map((t) => (
                        <option key={t.key} value={t.key}>
                          {t.key} · {title(t)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              {mode === "Review" ? (
                <>
                  <select
                    aria-label="Review queue"
                    value={dueOnly ? "due" : "all"}
                    onChange={(e) => {
                      first("");
                      due(e.target.value === "due");
                    }}
                  >
                    <option value="due">Due &amp; new ({ready.length})</option>
                    <option value="all">Study all ({group.length})</option>
                  </select>
                  <select
                    aria-label="Cards per session"
                    value={limit}
                    onChange={(e) => size(+e.target.value)}
                  >
                    {[10, 20, 40, 9999].map((n) => (
                      <option value={n} key={n}>
                        {n === 9999 ? "Full deck" : n + " cards"}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <small>{found.length} cards</small>
              )}
            </div>
            {mode === "Review" ? (
              <Review
                key={[rev, filter, limit, dueOnly, start].join("/")}
                {...{ p, save, all, limit, start }}
                cards={dueOnly ? ready : group}
                restart={() => {
                  first("");
                  reset((x) => x + 1);
                }}
                force={() => {
                  first("");
                  due(false);
                  reset((x) => x + 1);
                }}
                now={time}
              />
            ) : (
              <>
                <input
                  className="cardsearch"
                  type="search"
                  placeholder="Search questions and answers"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {!found.length && <p>No matching cards in this deck.</p>}
                {found.map((c) => (
                  <details key={c.id}>
                    <summary>{c.front}</summary>
                    <p>{c.back}</p>
                    <div className="row">
                      <small>
                        {c.key === "custom" ? "My cards" : "Objective " + c.key}{" "}
                        ·{" "}
                        {p.cards[c.id]
                          ? p.cards[c.id].due <= time
                            ? "Due"
                            : "Next review " +
                              new Date(p.cards[c.id].due).toLocaleDateString()
                          : "New"}
                      </small>
                      <button
                        onClick={() => {
                          first(c.id);
                          due(false);
                          change("Review");
                          window.scrollTo(0, 0);
                        }}
                      >
                        Study from here <I.ArrowRight />
                      </button>
                    </div>
                  </details>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Review({
  cards,
  all,
  p,
  save,
  limit,
  start,
  restart,
  force,
  now,
}: Pick<Props, "p" | "save" | "all"> & {
  cards: Card[];
  limit: number;
  start: string;
  restart: () => void;
  force: () => void;
  now: number;
}) {
  const [reviewed, track] = useState<string[]>([]);
  const [session, set] = useState(() => {
    const pos = cards.findIndex((c) => c.id === start);
    return (
      pos < 0 ? cards : [...cards.slice(pos), ...cards.slice(0, pos)]
    ).slice(0, limit);
  });
  const [i, index] = useState(0),
    [answer, flip] = useState(false),
    [reverse, rev] = useState(false),
    [again, count] = useState(0);
  const card = session[i],
    task = all.find((t) => t.key === card?.key);
  const days = (n: number) =>
    Math.min(90, n * 2 ** (p.cards[card.id]?.level || 0));
  function rate(n: number) {
    if (!card || !answer) return;
    save({
      cards: {
        ...p.cards,
        [card.id]: {
          level: n ? (p.cards[card.id]?.level || 0) + 1 : 0,
          due: Date.now() + (days(n) * 86400000 || 60000),
        },
      },
    });
    if (!n) count(again + 1);
    track((prev) => [...prev, card.id]);
    index(i + 1);
    flip(false);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !card ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.repeat ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,select,dialog,form"))
      )
        return;
      if (e.key === " ") {
        e.preventDefault();
        flip(!answer);
      } else if (answer && ["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        rate([0, 1, 3][+e.key - 1]);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const next = Object.values(p.cards)
    .map((c) => c.due)
    .filter((t) => t > Date.now())
    .sort((a, b) => a - b)[0];
  const seen = new Set(reviewed);
  const remaining = cards.filter(
    (c) => !seen.has(c.id) || p.cards[c.id]?.due <= now,
  );
  if (!card)
    return (
      <div className="panel sessionend">
        <I.CircleCheck />
        <h2>{i ? "Session complete" : "No cards due"}</h2>
        <p>
          {i ? i + " reviewed · " + again + " marked to repeat. " : ""}
          {remaining.length
            ? remaining.length + " cards available."
            : next
              ? "Next scheduled review across decks · " +
                new Date(next).toLocaleString()
              : ""}
        </p>
        {remaining.length ? (
          <button
            className="primary"
            onClick={() => {
              if (!session.length) return restart();
              set(remaining.slice(0, limit));
              index(0);
              count(0);
            }}
          >
            Next session <I.ArrowRight />
          </button>
        ) : (
          <button onClick={force}>Study all cards</button>
        )}
      </div>
    );
  return (
    <>
      <div className="sessionbar">
        <small>
          Card <b>{i + 1}</b> of {session.length}
        </small>
        <progress max={session.length} value={i + 1} />
        <button
          title="Shuffle remaining cards"
          aria-label="Shuffle remaining cards"
          className="icon"
          onClick={() => {
            set([...session.slice(0, i), ...shuffle(session.slice(i))]);
            flip(false);
          }}
        >
          <I.Shuffle />
        </button>
        <button
          title="Reverse cards"
          aria-label="Reverse cards"
          aria-pressed={reverse}
          className={"icon" + (reverse ? " active" : "")}
          onClick={() => {
            rev(!reverse);
            flip(false);
          }}
        >
          <I.ArrowLeftRight />
        </button>
      </div>
      <button
        className={"flash" + (answer ? " flipped" : "")}
        onClick={() => flip(!answer)}
        aria-label={
          "Flip card. " + (answer !== reverse ? card.back : card.front)
        }
      >
        <small>{task ? task.key + " · " + title(task) : "My cards"}</small>
        <span key={card.id + answer + reverse}>
          {answer !== reverse ? card.back : card.front}
        </span>
        <small>
          <I.RotateCw /> {answer ? "Show prompt" : "Click to flip"}
        </small>
      </button>
      <div className="rating">
        {answer ? (
          ["Again", "Hard", "Easy"].map((s, j) => {
            let n = [0, 1, 3][j];
            return (
              <button key={s} onClick={() => rate(n)}>
                <kbd>{j + 1}</kbd>
                {s}
                <small>{n ? days(n) + "d" : "1m"}</small>
              </button>
            );
          })
        ) : (
          <button className="primary" onClick={() => flip(true)}>
            Reveal answer <kbd aria-hidden="true">Space</kbd>
          </button>
        )}
      </div>
      <small className="tip">
        {answer
          ? "Choose when to see this card again."
          : "Try answering aloud before you flip."}
      </small>
    </>
  );
}
