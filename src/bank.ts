import bank from "./bank.json" with { type: "json" };
import type { Task, Progress, Exam } from "./data";
export const concepts: Record<
  string,
  { title: string; clue: string; why: string }
> = bank.concepts;
type Raw = {
  id: string;
  keys: Record<string, string>;
  prompt: string;
  answer: string[];
  options: string[];
};
const raw: Raw[] = bank.questions.map((q) => ({
  ...q,
  keys: Object.fromEntries(
    Object.entries(q.keys).filter(
      (pair): pair is [string, string] => typeof pair[1] === "string",
    ),
  ),
}));
export type Question = Raw & { key: string };
export const bankFor = (code: string) =>
  raw.filter((q) => q.keys[code]).map((q) => ({ ...q, key: q.keys[code] }));
export function shuffle<T>(a: T[]) {
  let b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function last(p: Progress, id: string) {
  return p.answers.filter((a) => a.id === id).at(-1);
}
export function order(bank: Question[], p: Progress) {
  function rank(q: Question) {
    let prev = last(p, q.id);
    return prev ? (prev.correct ? 2 : 1) : 0;
  }
  return shuffle(bank).sort((a, b) => rank(a) - rank(b));
}
export function weighted(bank: Question[], exam: Exam, limit: number) {
  let buckets = exam.domains.map((d) => ({
    weight: d.weight,
    used: 0,
    items: bank.filter((q) => q.key.startsWith(d.id + ".")),
  }));
  const items: Question[] = [];
  while (items.length < limit) {
    const priority = (x: (typeof buckets)[number]) =>
      (x.weight * (items.length + 1)) / 100 - x.used;
    let best = buckets
      .filter((b) => b.items.length)
      .sort((x, y) => priority(y) - priority(x))[0];
    if (!best) break;
    items.push(best.items.shift()!);
    best.used++;
  }
  return shuffle(items);
}
export const title = (t: Task) => t.heading || t.lesson?.title || t.label;
export const correct = (q: Question, v: string[]) =>
  q.answer.length === v.length && q.answer.every((k) => v.includes(k));
export const idOf = (s: string) => s.split(".")[0];
export const minutes = (t: Task) => (t.lesson ? 6 : 3);

import independent from "./recall.json" with { type: "json" };
export type Card = { id: string; key: string; front: string; back: string };
export function pool(exam: Exam): Card[] {
  const questions = bankFor(exam.code),
    keys = new Map<string, string>();
  for (const q of questions)
    for (const id of q.answer) if (!keys.has(id)) keys.set(id, q.key);
  const extra: Card[] = exam.code === "CLF-C02" ? independent : [];
  const terms = Array.from(keys, ([k, key]) => ({
    id: "term-" + k,
    key,
    front: concepts[k].clue,
    back: concepts[k].title + " · " + concepts[k].why,
  }));
  // Keep the source IDs for existing schedules. Mix applied and vocabulary
  // cards in task order so a short session includes both kinds of prompts.
  return exam.domains.flatMap((d) =>
    d.tasks.flatMap((t) => {
      const applied = extra.filter((c) => c.key === t.key),
        vocab = terms.filter((c) => c.key === t.key);
      return Array.from(
        { length: Math.max(applied.length, vocab.length) },
        (_, i) => [applied[i], vocab[i]].filter(Boolean),
      ).flat();
    }),
  );
}
export function collection(exam: Exam, p: Progress): Card[] {
  return [
    ...pool(exam),
    ...p.custom.map(([id, front, back]) => ({
      id,
      front,
      back,
      key: "custom",
    })),
  ];
}
export function deck(exam: Exam, p: Progress) {
  const results = new Map(p.answers.map((a) => [a.id, a.correct]));
  const misses = bankFor(exam.code).filter((q) => results.get(q.id) === false);
  const conceptsMissed = new Set(
    misses.flatMap((q) => q.answer.map((k) => "term-" + k)),
  );
  const topicsMissed = new Set(misses.map((q) => q.key));
  function priority(card: Card) {
    if (conceptsMissed.has(card.id)) return 3;
    if (topicsMissed.has(card.key)) return 2;
    return p.cards[card.id] ? 1 : 0;
  }
  return collection(exam, p)
    .filter((c) => !(p.cards[c.id]?.due > Date.now()))
    .sort((a, b) => priority(b) - priority(a));
}
