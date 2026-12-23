import assert from "node:assert/strict";
import { projects, projectFor } from "./src/projects/catalog.ts";
import { defaultsFor, passing, validate } from "./src/projects/engine.ts";
import { models } from "./src/models.ts";
export const steps = {
  delivery: [
    { alias: 1, certificate: 1 },
    { key: 2, ttl: 60 },
    { secondary: 2, fail: 1 },
    { pattern: 1, cache: 1, forward: 1 },
  ],
  launch: [
    { listener: 2, health: 1, port: 2 },
    { min: 4, max: 9, target: 45 },
    { zones: 2, max: 12, target: 40 },
    { threshold: 75, notify: 2 },
  ],
  network: [
    { entry: 1, listener: 1 },
    { subnet: 1, ip: 0 },
    { source: 2, acl: 1, reply: 1 },
    { route: 2, out: 1, aclIn: 1, aclOut: 1 },
  ],
  archive: [
    { who: 2, access: 1, scope: 2 },
    { block: 1, versions: 1, expire: 2 },
    { data: 3, bucket: 1, delivery: 1 },
    { method: 2, revision: 1 },
  ],
  orders: [
    { source: 1, visibility: 30 },
    { batch: 10, workers: 11 },
    { dlq: 2, attempts: 5, partial: 1, report: 1 },
    { key: 1, condition: 1 },
  ],
  cutover: [
    { mode: 1, rate: 1100 },
    { switch: 2, ttl: 60 },
    { multi: 1, reads: 2 },
    { cross: 1, period: 15, restore: 45 },
  ],
  finance: [
    { tag: 2, activate: 1 },
    { hours: 8, days: 20 },
    { cover: 4 },
    { threshold: 95, notify: 2, case: 2 },
  ],
  release: [
    { version: 1, gate: 1 },
    { canary: 5, window: 3 },
    { metric: 1, threshold: 10, breaches: 2 },
    { stop: 1, rollback: 1, page: 1 },
  ],
  stream: [
    { parts: 2 },
    { shards: 5 },
    { workers: 5, writes: 2 },
    { split: 1, fit: 1, future: 0 },
  ],
  assistant: [
    { tenant: 2, auth: 1 },
    { rank: 1, top: 4 },
    { threshold: 75, citations: 1 },
    { team: 2, actions: 1, logs: 1 },
  ],
};
for (const id of Object.keys(models)) assert(projectFor(id), id);
for (const pr of projects) {
  let values = defaultsFor(pr);
  assert.equal(pr.nodes.length, 4);
  assert.equal(pr.steps.length, 4);
  assert(!validate(pr, {}));
  for (let i = 0; i < 4; i++) {
    assert(
      !passing(pr.run(values, i), i),
      pr.id + " stage " + i + " should require changes",
    );
    values = { ...values, ...steps[pr.id][i] };
    assert(validate(pr, values));
    const r = pr.run(values, i);
    assert(
      passing(r, i),
      pr.id +
        " " +
        JSON.stringify(
          r.checks
            .slice(0, i + 1)
            .flat()
            .filter((c) => !c[1]),
        ),
    );
    assert.equal(r.plot.series.length, r.plot.ticks.length);
  }
  const regression = {
    ...values,
    ...Object.fromEntries(pr.nodes[0].fields.map((f) => [f.key, f.initial])),
  };
  assert(!passing(pr.run(regression, 3), 3));
  for (const f of pr.nodes.flatMap((n) => n.fields)) {
    assert(!validate(pr, { ...values, [f.key]: f.max + 1 }));
    for (const x of [f.min, f.max]) {
      const run = pr.run({ ...values, [f.key]: x }, 3);
      assert(run.plot.series.every((n) => Number.isFinite(n) && n >= 0));
      assert(!JSON.stringify(run).match(/undefined|NaN|Infinity/));
    }
  }
}
console.log(
  "Ten project replays and 40 stages verified, including prior-stage regressions and field bounds.",
);
