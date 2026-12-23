import { chromium } from "playwright";
import { steps } from "./project-test.mjs";
import { projects } from "./src/projects/catalog.ts";
import { defaultsFor } from "./src/projects/engine.ts";
import exams from "./src/catalog.json" with { type: "json" };
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const url = process.env.CM_URL || "http://127.0.0.1:5173/";
const p = await browser.newPage({ reducedMotion: "reduce" });
p.setDefaultTimeout(3500);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function size(width) {
  await p.setViewportSize({ width, height: 900 });
}
async function fits(name) {
  const extra = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  if (extra > 0) errors.push(name + " overflow " + extra);
}
try {
  await size(1440);
  await p.goto(url);
  await click("Full curriculum");
  await p.locator(".compactunit").first().waitFor();
  assert.equal(await p.locator(".compactunit").count(), 19);
  await click("Show all skills");
  assert.equal(await p.locator(".unitdetails:visible li").count(), 135);
  await click("Collapse all");
  await click("Detailed");
  await p.locator(".labline button").first().click();
  await p.locator(".studio").waitFor();
  await click("Run test");
  await p.getByText("3 checks need attention").waitFor();
  await p.getByLabel("Forward HTTPS to").selectOption("2");
  await p.getByLabel("Health check path").selectOption("1");
  await p.locator(".chain button").nth(1).click();
  await p.getByLabel("Inbound from ALB").selectOption("2");
  await click("Run test");
  await click("Next stage");
  await p.reload();
  await p.getByText("Stage 2 of 4").waitFor();
  await click("Play traffic");
  await click("Pause traffic");
  await click("Run history");
  await p.locator(".testarea details").first().waitFor();
  await click("Restart project");
  await click("Restart");
  await click("Challenge");
  assert.equal(await p.getByText("Show hint").count(), 0);
  await click("Guided");
  await click("All projects");
  await click("Quick drills");
  await p.locator(".labtile").first().click();
  await p.getByText("Validate lab").waitFor();
  for (const [i, project] of projects.entries()) {
    await size(i % 2 ? 375 : 1300);
    await p.goto(url + "#Virtual%20Labs/" + project.id);
    await p
      .locator("h1")
      .getByText(project.title, { exact: true })
      .or(p.getByRole("heading", { name: project.title, exact: true }))
      .first()
      .waitFor();
    let values = defaultsFor(project);
    for (let k = 0; k < 4; k++) {
      await fits(project.id + " stage " + k);
      await click("Configuration");
      const config = p.getByLabel("Simulation configuration");
      if (!k) {
        await config.fill("{}");
        await click("Apply configuration");
        await p.getByText(/Check the field/).waitFor();
      }
      Object.assign(values, steps[project.id][k]);
      await config.fill(JSON.stringify(values));
      await click("Apply configuration");
      await click("Run test");
      await p.getByText("Stage passed", { exact: true }).waitFor();
      await fits(project.id + " result " + k);
      if (k === 2 && project.id === "launch")
        await p.screenshot({ path: "/tmp/project-result.png", fullPage: true });
      await click(k === 3 ? "Finish project" : "Next stage");
    }
    await p.getByText("Project complete", { exact: true }).waitFor();
    await p.reload();
    await p.getByText("Project complete", { exact: true }).waitFor();
    await fits(project.id + " end");
    console.log(project.id + " passed");
  }
  await size(390);
  for (const exam of exams) {
    await p.locator(".selectcourse").click();
    await p
      .locator("dialog .list button")
      .filter({ hasText: exam.code })
      .click();
    await click("Full curriculum");
    await p.locator(".compactunit").first().waitFor();
    assert.equal(
      await p.locator(".compactunit").count(),
      exam.domains.flatMap((d) => d.tasks).length,
    );
    await fits(exam.code + " outline");
    await click("Show all skills");
    assert.equal(
      await p.locator(".unitdetails:visible li").count(),
      exam.domains.flatMap((d) => d.tasks.flatMap((t) => t.skills)).length,
    );
    await fits(exam.code + " skills");
  }
  assert.deepEqual(errors, []);
  console.log("All projects, saved state and curriculum checks passed.");
} finally {
  await browser.close();
}
