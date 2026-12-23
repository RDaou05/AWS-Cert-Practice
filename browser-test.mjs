import { chromium } from "playwright";
import assert from "node:assert/strict";
import bank from "./src/bank.json" with { type: "json" };
import exams from "./src/catalog.json" with { type: "json" };
const browser = await chromium.launch({ channel: "chrome" }),
  p = await browser.newPage();
p.setDefaultTimeout(4000);
let errors = [];
p.on("pageerror", (e) => errors.push(e));
async function click(name) {
  const target = p.getByRole("button", { name, exact: true }).first();
  const nav = p.locator('aside [aria-label="' + name + '"]');
  if (
    (await nav.count()) &&
    !(await p.locator(".mobile-open").count()) &&
    (await p.locator(".phone-menu").isVisible())
  )
    await p.locator(".phone-menu").click();
  if (
    [
      "Infrastructure",
      "Comparisons",
      "Service explorer",
      "Knowledge map",
      "Coverage matrix",
      "Roadmap",
      "All certifications",
    ].includes(name) &&
    !(await nav.count())
  ) {
    if (
      (await p.locator(".phone-menu").isVisible()) &&
      !(await p.locator(".mobile-open").count())
    )
      await p.locator(".phone-menu").click();
    await p.locator("button[title=Resources]").click();
  }
  await target.click();
}
let visible = (t) => p.getByText(t, { exact: true }).first().waitFor();
const buttonText = async (t) =>
  p.locator("button").filter({ hasText: t }).first().click();
const base = "http://127.0.0.1:5173/";
async function question() {
  let text = await p.locator(".stem").first().innerText();
  let q = bank.questions.find((q) => q.prompt.replaceAll("**", "") === text);
  assert(q, text);
  return q;
}
async function solve() {
  let q = await question();
  for (let key of q.answer)
    await p
      .locator(".answers button")
      .filter({ hasText: bank.concepts[key].title })
      .first()
      .click();
  await click("Check answer");
  await p.locator(".right").first().waitFor();
  assert.equal(await p.locator(".wrong").count(), 0);
}
try {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(base);
  await visible("272 cards");
  await p.locator(".domainrow").nth(3).hover();
  await p.locator(".donut").getByText("34%").waitFor();
  await p.locator(".domainrow").nth(3).click();
  await p.getByLabel("Check objective 3.1").check();
  await p.reload();
  assert(await p.getByLabel("Check objective 3.1").isChecked());
  await p.locator(".tasktitle button").first().click();
  await p.locator(".taskactions").first().getByText("Flashcards").click();
  assert.equal(await p.getByLabel("Filter by objective").inputValue(), "3.1");
  const front = await p.locator(".flash span").innerText();
  await p.keyboard.press("Space");
  await p.locator(".flipped").waitFor();
  await p.keyboard.press("3");
  await p.locator(".sessionbar b").getByText("2").waitFor();
  await p.reload();
  await p.locator(".flash").waitFor();
  assert.notEqual(await p.locator(".flash span").innerText(), front);
  await click("Browse");
  await p.locator(".cardsearch").fill("CloudFormation");
  assert(await p.locator(".deckcontent details").count());
  await click("Rapid match");
  assert.equal(await p.locator(".rapid .cards button").count(), 6);
  await click("Overview");
  await click("Start learning");
  await p.getByLabel("Requests per second").fill("500");
  await visible("300 dropped/s");
  await p.getByLabel("Automatic scaling").check();
  await visible("All served");
  await click("Match");
  let keys = await p.locator(".pairs>div:first-child button").allTextContents();
  for (let clue of keys) {
    let id = Object.keys(bank.concepts).find(
      (k) => bank.concepts[k].clue === clue,
    );
    await click(clue);
    await click(bank.concepts[id].title);
  }
  await visible(keys.length + " of " + keys.length + " matched");
  await click("Experiment");
  await click("Validate lab");
  await p.getByText(/Goal not met/).waitFor();
  await p.locator("input[type=range]").first().fill("400");
  await p.locator("input[type=range]").nth(2).fill("6");
  await p.getByLabel("Failure").check();
  await click("Validate lab");
  await p.getByText(/Goal met/).waitFor();
  await click("Exam check");
  await solve();
  await click("Complete lesson");
  await p.reload();
  await p.getByText(/1.2 · Well-Architected pillars/).waitFor();
  await click("Overview");
  await visible("1 of 19 lessons passed");
  await click("Practice exams");
  await buttonText("Cloud Concepts");
  await buttonText("Security and Compliance");
  assert.equal(await p.locator(".pickdomain.picked").count(), 2);
  await buttonText("Cloud Concepts");
  await buttonText("Security and Compliance");
  await buttonText("Select two");
  await buttonText("Practice 10");
  assert.equal((await question()).answer.length, 2);
  await click("Bookmark");
  await click("Flag");
  await solve();
  await click("Next");
  await click("Submit set");
  await click("Submit now");
  await visible("1 / 10 correct");
  await click("New set");
  await visible("Missed · 9");
  await buttonText("Mock exam");
  await visible("Question 1 of 65");
  await p.locator(".answers button").first().click();
  assert.equal(
    await p.locator(".answers .right,.answers .wrong,mark").count(),
    0,
  );
  await click("Next");
  await click("Previous");
  await click("Submit set");
  await click("Submit now");
  await p.locator("details.panel").first().waitFor();
  assert.equal(await p.locator("details.panel").count(), 65);
  await click("Virtual labs");
  await click("Architecture builder");
  await click("ELB");
  await click("Lambda");
  await p.locator(".node").first().click();
  await click("Connect");
  await p.locator(".node").last().click();
  await click("Run traffic");
  await p.getByText(/Pattern matched/).waitFor();
  await click("Flashcards");
  await click("Reveal answer");
  await p.locator(".rating button").last().click();
  await click("Settings");
  await click("Use dark mode");
  await p.setViewportSize({ width: 390, height: 844 });
  async function overflow(label) {
    await p.waitForTimeout(70);
    if (
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    )
      errors.push("overflow " + label);
  }
  for (let tab of [
    "Overview",
    "Exam guide",
    "Curriculum",
    "Practice exams",
    "Flashcards",
    "Virtual labs",
    "Simulators",
    "Architecture builder",
    "Infrastructure",
    "Scenarios",
    "Comparisons",
    "Service explorer",
    "My progress",
    "Study planner",
    "Knowledge map",
    "Coverage matrix",
    "Roadmap",
    "All certifications",
    "Settings",
  ]) {
    await click(tab);
    await overflow(tab);
  }
  await click("Use light mode");
  for (let e of exams) {
    await p.locator(".selectcourse").click();
    await p.locator("dialog .list button").filter({ hasText: e.code }).click();
    await p.locator(".hero").waitFor();
    await overflow(e.code);
    await p.locator(".domainrow").last().click();
    await p.locator(".skillbody").first().waitFor();
    await overflow(e.code + " guide");
    await p.locator(".taskactions button").nth(1).click();
    await p.locator(".flash").waitFor();
    await overflow(e.code + " flashcards");
    await click("Overview");
    await p.locator(".hero .primary").click();
    await click("Exam check");
    let q = await question();
    assert(q.keys[e.code]);
    await overflow(e.code + " check");
    await solve();
    await click("Overview");
    await click("Practice exams");
    await buttonText("Quick quiz");
    assert((await question()).keys[e.code]);
    await click("Overview");
  }
  await p.locator(".selectcourse").click();
  await p.locator("dialog .list button").filter({ hasText: "CLF-C02" }).click();
  await click("Scenarios");
  for (let [id, k] of ["asg", "sqs", "trail", "budgets"].entries()) {
    await click(bank.concepts[k].title);
    await click(id === 3 ? "Review design" : "Next decision");
  }
  await visible("4 of 4 requirements met");
  await p.clock.install();
  await click("Practice exams");
  await buttonText("Mock exam");
  await visible("Question 1 of 65");
  await p.clock.fastForward(5402000);
  await visible("0 / 65 correct");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  console.log(errors);
  await browser.close();
}
