import assert from "node:assert/strict";
import exams from "./src/catalog.json" with { type: "json" };
import paths from "./src/paths.json" with { type: "json" };
import { lessons } from "./src/course.ts";
import { models } from "./src/models.ts";
const expected = {
  ANS: 16,
  AIB: 13,
  AIF: 14,
  AIP: 20,
  CLF: 19,
  DEA: 17,
  DVA: 12,
  DOP: 19,
  MLA: 12,
  SCS: 16,
  SAA: 14,
  SAP: 21,
  SOA: 13,
};
let links = new Set(),
  questions = new Set(),
  total = 0,
  mapped = 0;
assert.deepEqual(exams.map((e) => e.code).sort(), Object.keys(paths).sort());
for (let e of exams) {
  assert(
    e.count && e.minutes && e.pass && e.usd && e.formats.length && e.experience,
  );
  links.add(e.guide);
  links.add(e.page);
  assert.equal(
    e.domains.reduce((s, d) => s + d.weight, 0),
    100,
  );
  let keys = [];
  for (let d of e.domains) {
    assert(d.tasks.length);
    d.tasks.forEach((t, i) => {
      assert.equal(t.key, d.id + "." + (i + 1));
      assert(t.label && t.skills.length);
      keys.push(t.key);
    });
  }
  assert.equal(keys.length, expected[e.code.slice(0, 3)]);
  let entries = Object.entries(paths[e.code]);
  for (let [k, v] of entries) assert(keys.includes(k) && lessons[v]);
  assert(entries.length);
  total += keys.length;
  mapped += entries.length;
  console.log(
    e.code,
    entries.length,
    "with labs,",
    keys.length - entries.length,
    "drills only, full depth pending",
  );
}
for (let l of Object.values(lessons)) {
  assert(Object.values(l).every((x) => x && x.trim()));
  assert(
    !questions.has(l.q) &&
      l.yes !== l.no &&
      l.why.length > 20 &&
      l.detail.length > 100,
  );
  questions.add(l.q);
  links.add(l.url);
  let m = models[l.id],
    defaults = Object.fromEntries(
      Object.entries(m.controls).map(([k, [v]]) => [k, v]),
    );
  assert(m.run(defaults).length && m.goal && m.reason);
}
for (let url of links)
  assert(
    /^https:\/\/(docs.aws.amazon.com|aws.amazon.com|d1.awsstatic.com)\//.test(
      url,
    ),
  );
assert.equal(total, 218);
assert(models.cloud.pass({ Traffic: 400, Failure: 1, Target: 70, Maximum: 6 }));
assert(
  !models.cloud.pass({ Traffic: 400, Failure: 1, Target: 70, Maximum: 5 }),
);
assert(
  !models.iam.pass({
    "Identity allow": 1,
    "Boundary allows": 1,
    "Explicit deny": 1,
  }),
);
console.log({
  total,
  mapped,
  lessons: questions.size,
  models: new Set(Object.values(models)).size,
});
if (process.argv.includes("--release"))
  assert.fail("Unverified curriculum depth and insufficient question coverage");
if (process.argv.includes("--links")) {
  let { execFile } = await import("node:child_process"),
    { promisify } = await import("node:util");
  await Promise.all(
    Array.from(links, (url) =>
      promisify(execFile)("curl", [
        "-fsSL",
        "--retry",
        "1",
        "--max-time",
        "30",
        url,
        "-o",
        "/dev/null",
      ]),
    ),
  );
}
const solutions = {
  migration: [80, 100, 1],
  compute: [400, 65, 7],
  region: [1, 1, 0],
  help: [1, 1, 0, 1],
  shared: [1, 1, 0],
  audit: [1, 1, 1],
  detection: [1, 1, 1, 1],
  lambda: [3, 1, 1],
  business: [100, 30, 3],
  stream: [1000, 4, 25],
  budget: [150, 15, 200, 1],
  economics: [3, 8, 20],
  cloud: [400, 70, 6, 1],
  availability: [1, 1],
  iam: [1, 1, 0],
  network: [1, 1, 1, 1, 1],
  cost: [240, 2, 50],
  alarm: [80, 81, 2],
  storage: [1, 2, 1],
  database: [1, 1, 1],
  queue: [60, 6, 3],
  training: [50],
  edge: [30, 60],
  rag: [3, 600],
  deploy: [5, 10],
  ingest: [8, 8, 10],
  stack: [2],
  dns: [1, 1, 0, 1, 1],
  strategy: [5, 50, 500],
  guard: [1, 1, 1, 1],
  etl: [100, 50, 1],
  features: [200, 0],
  runtime: [120, 500, 60],
  logging: [1, 1, 1],
  recovery: [15, 40, 10],
};
assert.equal(
  Object.keys(solutions).length,
  new Set(Object.values(models)).size,
);
for (let [id, values] of Object.entries(solutions)) {
  let m = models[id],
    v = {};
  Object.entries(m.controls).forEach(([k, [, min, max]], i) => {
    assert(values[i] >= min && values[i] <= max);
    v[k] = values[i];
  });
  assert(m.pass(v), id);
  assert(!/undefined|NaN/.test(m.run(v).join(" ")));
}
import { bankFor, weighted, correct, order } from "./src/bank.ts";
import scenarios from "./src/cases.json" with { type: "json" };
import topics from "./src/topics.json" with { type: "json" };
import { concepts } from "./src/bank.ts";
for (let e of exams) {
  let pool = bankFor(e.code),
    prefix = e.code.slice(0, 3);
  assert(pool.length >= 20);
  assert(pool.some((q) => q.answer.length === 2));
  for (let d of e.domains)
    for (let t of d.tasks) {
      assert(
        pool.some((q) => q.key === t.key),
        e.code + t.key,
      );
      assert(topics[prefix][Number(d.id) - 1][Number(t.key.split(".")[1]) - 1]);
    }
  for (let [label, text, ...options] of scenarios[prefix].slice(2)) {
    assert(
      label &&
        text &&
        options.length === 3 &&
        options.every((k) => concepts[k]),
      e.code,
    );
  }
  for (let q of pool) {
    assert(correct(q, q.answer));
    assert(!correct(q, []));
    assert(!correct(q, [q.options.at(-1)]));
    if (q.answer.length === 2) {
      assert(!correct(q, q.answer.slice(0, 1)));
      assert(correct(q, q.answer.slice().reverse()));
    }
  }
  const set = weighted(pool, e, Math.min(pool.length, e.count));
  assert.equal(
    new Set(set.map((q) => q.id)).size,
    Math.min(pool.length, e.count),
  );
  if (prefix === "CLF") {
    assert.equal(set.length, 65);
    for (let d of e.domains)
      assert(
        Math.abs(
          set.filter((q) => q.key.startsWith(d.id + ".")).length -
            (e.count * d.weight) / 100,
        ) < 1,
      );
  }
  const ranked = order(pool, {
    answers: [
      { id: pool[0].id, correct: false },
      { id: pool[1].id, correct: true },
    ],
  });
  assert.equal(ranked.at(-1), pool[1]);
  assert.equal(ranked.at(-2), pool[0]);
}

import { pool as studyCards, deck } from "./src/bank.ts";
for (const exam of exams) {
  const cards = studyCards(exam);
  const tasks = exam.domains.flatMap((d) => d.tasks.map((t) => t.key));
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
  assert.equal(
    new Set(cards.map((c) => c.front.trim().toLowerCase())).size,
    cards.length,
  );
  assert.deepEqual(new Set(cards.map((c) => c.key)), new Set(tasks));
  assert(cards.every((c) => c.front.trim() && c.back.trim()));
  if (exam.code === "CLF-C02") {
    assert(cards.length >= 272);
    for (let key of tasks)
      assert(
        cards.filter((c) => c.key === key && c.id.startsWith("clf-")).length >=
          6,
      );
  }
  const p = {
    custom: [],
    answers: [],
    cards: { [cards[0].id]: { due: Date.now() + 100000, level: 1 } },
  };
  assert.equal(deck(exam, p).length, cards.length - 1);
  assert(!deck(exam, p).some((c) => c.id === cards[0].id));
}
console.log(
  "Card identifiers, prompts, objective coverage and due queues verified.",
);

import { objectives, tips } from "./src/practitioner.ts";
const clfKeys = exams
  .find((e) => e.code === "CLF-C02")
  .domains.flatMap((d) => d.tasks.map((t) => t.key));
assert.deepEqual(Object.keys(objectives), clfKeys);
for (const key of clfKeys) {
  assert(tips[key]);
  assert.equal(objectives[key].length, 3);
}
