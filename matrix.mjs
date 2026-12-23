import fs from "node:fs";
const read = (p) => fs.readFileSync(".cache/" + p, "utf8");
const exams = [];
for (let d of fs.readdirSync(".cache").filter((d) => /\d$/.test(d))) {
  let s = read(d + "/" + d + ".md"),
    info = read(d + ".txt"),
    [, name, code] = s.match(/^# (AWS Certified .+) \((\w+-C\d+)\)/m);
  let level =
    name.split(" - ")[1] ||
    (code.startsWith("AIB") ? "Business" : "Foundational");
  let domains = [
    ...s.matchAll(
      /^\+ \[Content Domain (\d): (.+?) \((\d+)%.*?\]\((.+?\.md)\)/gm,
    ),
  ].map(([, id, title, w, file]) => {
    let body = read(d + "/" + file);
    let tasks = body
      .split(/^## Task (?:Statement )?/m)
      .slice(1)
      .map((t) => {
        let [, key, label, rest] = t.match(/^([\d.]+): (.+)\n([\s\S]*)/);
        let skills = rest
          .split("\n")
          .filter((l) => l.startsWith("+ "))
          .map((l) => l.slice(2).trim());
        return { key, label, skills };
      });
    return { id, title, weight: +w, tasks };
  });
  let page =
    s.match(
      /https:\/\/aws.amazon.com\/certification\/certified-[\w-]+\//,
    )?.[0] ||
    "https://aws.amazon.com/certification/certified-" +
      d.replace(/-\d+$/, "") +
      "/";
  let scope = fs.readdirSync(".cache/" + d).find((x) => x.includes("in-scope"));
  let exam = {
    name,
    code,
    level,
    page,
    guide:
      "https://docs.aws.amazon.com/aws-certification/latest/" +
      d +
      "/" +
      d +
      ".html",
    verified: new Date().toISOString().slice(0, 10),
    status: /AIB|MLA/.test(code) ? "Beta" : "Active",
    minutes: +info.match(/duration (\d+) minutes/i)?.[1],
    count: +info.match(/format (\d+) questions/i)?.[1],
    usd: +info.match(/cost \$?(\d+) USD/i)?.[1],
    pass: +s.match(/passing score is (\d+)/i)?.[1],
    formats: [
      "Multiple choice",
      "Multiple response",
      "Ordering",
      "Matching",
    ].filter((v) => s.toLowerCase().includes(v.toLowerCase() + ":")),
    experience:
      s.match(/## Target candidate description\s*<[^\n]+\s*([^\n]+)/i)?.[1] ||
      "",
    scope: scope
      ? read(d + "/" + scope)
          .split("\n")
          .filter((l) => /^\+ [A-Z]/.test(l))
          .map((x) => x.slice(2))
      : [],
    domains,
  };
  exams.push(exam);
  if (code === "MLA-C02") {
    exam.status = "Beta · registration code ME1-C02";
    let pdf = read("ml.txt")
      .split("\nAppendix")[0]
      .replace(/^Version .*$/gm, "");
    exams.push({
      ...exam,
      code: "MLA-C01",
      guide:
        "https://d1.awsstatic.com/training-and-certification/docs-machine-learning-engineer-associate/AWS-Certified-Machine-Learning-Engineer-Associate_Exam-Guide.pdf",
      status: "Active through Jan 13, 2027",
      count: 65,
      minutes: 130,
      usd: 150,
      experience:
        "One year using SageMaker and other AWS ML services recommended.",
      scope: [],
      domains: pdf
        .split(/^Domain /m)
        .slice(1)
        .map((v, i) => ({
          id: String(i + 1),
          title: v.split("\n")[0].slice(3).trim(),
          weight: [28, 26, 22, 24][i],
          tasks: v
            .split("Task Statement ")
            .slice(1)
            .map((t) => ({
              key: t.slice(0, 3),
              label: t.slice(5).split(".")[0].replace(/\s+/g, " ") + ".",
              skills: t
                .split("")
                .slice(1)
                .map((x) => x.replace(/\s+/g, " ").trim()),
            })),
        })),
    });
  }
}
for (let e of exams)
  console.log(
    e.code,
    e.minutes,
    e.count,
    e.usd,
    e.pass,
    e.formats.length,
    e.experience.length,
    e.scope.length,
    e.domains.reduce((a, d) => a + d.weight, 0),
    e.domains
      .flatMap((d) => d.tasks)
      .filter((t) => !t.skills.length)
      .map((x) => x.key),
  );
fs.writeFileSync("src/catalog.json", JSON.stringify(exams, null, 2));
