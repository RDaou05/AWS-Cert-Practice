import { createHash } from "node:crypto";
import fs from "node:fs";
import exams from "./src/catalog.json" with { type: "json" };
import assert from "node:assert/strict";
const source = /^concepts/,
  rows = (dict) =>
    fs
      .readdirSync("content")
      .filter((f) => f.endsWith(".txt") && source.test(f) === dict)
      .flatMap((file) =>
        fs
          .readFileSync("content/" + file, "utf8")
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => line.split("|")),
      );
const concepts = {};
for (const [id, title, clue, why] of rows(true)) {
  assert(id && !concepts[id] && title && clue && why, id);
  concepts[id] = { title, clue, why };
}
const questions = [],
  seen = new Set();
for (const [mapping, prompt, right, wrong] of rows(false)) {
  const answer = right.split(" "),
    options = answer.concat(wrong.split(" "));
  assert(
    prompt.includes("**") &&
      prompt.split("**").length === 3 &&
      !seen.has(prompt),
    prompt,
  );
  seen.add(prompt);
  assert(
    [1, 2].includes(answer.length) &&
      options.length === answer.length + 3 &&
      new Set(options).size === options.length,
    prompt,
  );
  options.forEach((k) => assert(concepts[k], k + " " + prompt));
  let keys = {};
  for (let link of mapping.split(",")) {
    let [prefix, key] = link.split(" ");
    let matches = exams.filter((x) => x.code.startsWith(prefix));
    assert(matches.length, prefix);
    for (let e of matches) {
      assert(
        e.domains.some((d) => d.tasks.some((t) => t.key === key)),
        link,
      );
      assert(!keys[e.code]);
      keys[e.code] = key;
    }
  }
  questions.push({
    id: createHash("sha256").update(prompt).digest("hex").slice(0, 12),
    keys,
    prompt,
    answer,
    options,
  });
}
for (let e of exams) {
  let rows = questions.filter((q) => q.keys[e.code]);
  console.log(
    e.code,
    rows.length,
    "questions. Missing:",
    e.domains
      .flatMap((d) => d.tasks)
      .filter((t) => !rows.some((q) => q.keys[e.code] === t.key))
      .map((t) => t.key)
      .join(" "),
  );
}
console.log(
  questions.length,
  "scenarios",
  Object.keys(concepts).length,
  "decisions",
);
fs.writeFileSync("src/bank.json", JSON.stringify({ concepts, questions }));
assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
