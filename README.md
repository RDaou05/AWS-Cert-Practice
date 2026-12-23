# CloudMaster

CloudMaster is a local-first AWS study application under development. The default path is AWS Certified Cloud Practitioner. The app distinguishes introductory material, passed lesson checks, validated exercises and correct checks. None of the courses has been reviewed as sufficient for an exam.

## Run locally

Use Node 24 or 25 and npm. Chrome is needed for the browser test only.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. Start the first lesson, raise incoming traffic, enable automatic scaling and watch the fleet adjust. In Experiment, simulate a failed instance and validate the result. Complete the exam check to advance. The command palette opens with Command-K or Control-K. In Settings, export a JSON copy of browser data before clearing site data. There is no account, synchronization or import flow. Browser origins, ports and profiles have separate storage. Simultaneous tabs can overwrite one another. Study time measures foreground study pages in ten-second intervals and can include idle time.

React and TypeScript run entirely in the browser. Vite produces static files, with activity views loaded on demand. This keeps local setup independent of databases, authentication services, AWS accounts and AI subscriptions. All operations are simulations. The terminal recognizes only its displayed commands. JSON editors map supported inputs to local model settings. Never enter credentials or sensitive information.

## Test and publish

```sh
npm test
node validate.mjs --links
node browser-test.mjs
node projects-browser.mjs
npm run build
npm run preview
```

Run the browser test with the development server on 127.0.0.1 port 5173. It launches an isolated Chrome session, tests the scaling demo, matching, lab, multi-select answers, mock submission, persistence, architecture builder and recall. It checks mobile widths and verifies exam-specific questions for all 14 versions. The link check uses curl and requires network access. A successful HTTP response does not certify content correctness. The build runs strict TypeScript checks. Vite may report ignored React client directives from Lucide in this client-only build.

For static hosting, publish the contents of dist at the root of an HTTPS origin. Serve index.html with revalidation and hashed assets with long-lived caching. Routes use URL fragments. For a subdirectory, supply the matching Vite --base path when building. Check the deployed origin on desktop and mobile before distributing. No server secrets or environment variables are needed.

## Catalog and coverage

The snapshot was collected December 20, 2026 UTC from the [AWS catalog](https://aws.amazon.com/certification/) and [AWS guide index](https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html). Individual URLs, candidate descriptions, task statements, skill lists and in-scope lists in src/catalog.json come from AWS. The respective guide and registration page are authoritative. Confirm redistribution rights for source material before public release.

The [Machine Learning Engineer exam page](https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/) lists concurrent versions. The beta guide uses MLA-C02 and the registration table uses ME1-C02. The older MLA-C01 uses a separate AWS PDF. Guide minimum scores do not predict beta results. Review beta status, prices, regional availability, accommodations and transitions manually before scheduling.

To regenerate in a clean checkout, use curl, Python 3 and pypdf in addition to Node. The importer caches downloads under .cache. Use a fresh checkout for each new snapshot so cached files cannot receive a new verification date.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install pypdf
sh refresh.sh
git diff -- src/catalog.json
```

fetch.mjs reads guide links and domain files. specs.mjs retrieves certification pages. matrix.mjs combines task headings, skills and exam metadata. Check output against each linked original, especially changed headings, beta tables, PDF extraction, experience, exam dates and retired exams. Preserve historical versions and progress keys before changing the registry. Review exam-specific exceptions in matrix.mjs. Update the expected counts in validate.mjs only after reconciliation.

## Curriculum and project labs

Open **Full curriculum** from the overview. Outline shows the complete sequence for the selected exam. Use Detailed to see objectives and study activities, or Show all skills for the underlying AWS skill statements. The printer control includes the full course even when filters are active. Progress for each exam version stays in this browser.

Virtual labs opens ten projects. Use the exam filter for projects associated with that course. Links in the syllabus show where a single project ties together several topics. A project is a controlled local replay, with fixed assumptions, simulated data and illustrative prices. It never asks for credentials or sends requests to AWS.

1. Choose a project, then open a resource in the workbench. Each stage has an outcome to achieve. Guided mode provides hints and identifies failing resources. Challenge mode leaves the diagnosis to you.
2. Inspect the metrics and event trace as you change settings. The checkout project includes a minute-by-minute traffic replay with a simulated zone failure. The assumptions below each project explain the model.
3. Run a test. All requirements through the current stage must pass together. After passing, advance to the next workload. Finish the fourth stage to record completion. Inspect the last 40 snapshots in Run history, or copy local settings from Configuration. Loading settings still requires a test.
4. The Quick drills tab has smaller single-topic exercises, including the simulated terminal. Drills, project completions, self-checks and lesson passes are separate.

Project definitions live in `src/projects`. Test fixtures in `project-test.mjs` check working settings and regressions. `projects-browser.mjs` runs the interface through all 40 stages, tests persistence and checks every exam's curriculum in an isolated browser. It defaults to localhost. To test a local preview, set `CM_URL` to the preview origin with a trailing slash.

## Study workspace

Select a domain on the overview chart to open its exam guide. The progress view counts passed lessons and distinct reviewed cards. Checkboxes in the guide track your own confidence. They never award a lesson pass. Use Curriculum to resume a lesson or launch a domain quiz.

The [Cloud Practitioner guide](https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html) anchors the 19 objectives, with three study targets and an example decision for each in `src/practitioner.ts`. Expand the full exam skills to check the underlying scope. The support objective also links to the [current plan comparison](https://aws.amazon.com/premiumsupport/plans/). Product names and plan benefits can change between guide updates.

| CLF-C02 domain | Exam weight | Objectives | Built-in cards |
| --- | ---: | ---: | ---: |
| Cloud Concepts | 24% | 4 | 53 |
| Security and Compliance | 30% | 4 | 58 |
| Cloud Technology and Services | 34% | 8 | 117 |
| Billing, Pricing, and Support | 12% | 3 | 44 |

The deck mixes 86 existing vocabulary cards with 186 original recall prompts in `src/recall.json`. Other versions use their own concept decks. Card counts reflect topic breadth. Exam weights drive timed practice. Card IDs preserve previous schedules when prompts are reordered. Keep the ID stable when editing a card and assign a new ID to each new concept.

Under Flashcards, filter by domain or objective, then choose a review size. Due and new cards prioritize concepts missed on questions. Study all includes scheduled cards. Use Space to flip and 1, 2 or 3 to rate the answer. Again schedules a review in a minute. Hard and Easy start at one and three days, with intervals doubling on successive successes up to 90 days. Browse lets you search either side and start with a chosen prompt. Rapid match is a separate six-term game.

## Practice and lesson flow

Select the course title to switch certification. The curriculum follows official domain and task order. A completed check advances a lesson. Passing the check is separate from validating an experiment. Progress counts for the current version only. Earlier reading completions, logs, notes and saved resource settings remain in storage. Legacy reading completions do not count as passed checks. Flashcard schedules and bookmarks for retired binary checks do not transfer to the new item IDs.

The curriculum offers a short concept drill, independent matching and an exam check for all 218 tasks. The 83 extended lesson mappings add guided experiments. The coverage matrix lists the underlying AWS skill statements. Each certification family also has a four-stage case under Scenarios. The two ML Engineer versions share their case.

Practice uses original scenarios. The bank has 266 distinct stems with curated cross-exam mappings. Each question has four options for one answer or five for two. All selections must match for credit. A clue highlights the decisive constraint in practice. The timed mode hides explanations until submission. Leaving an active quiz discards unsubmitted work. Timed CLF-C02 sets draw 65 questions from 91 with a 90-minute timer and approximately weighted domains. Other tracks use shorter timed sets of 20–57 items at the corresponding pace. Some tasks have only one scenario. Repeating those drills repeats the question. Accuracy includes repeated attempts and is not a scaled score.

## Extending the course

1. Add terms to content/concepts*.txt as `id|title|requirement|reason`. Keep requirement clues distinct because they drive matching. Add original questions to a separate .txt file in content as `CLF 1.1|A situation with **one key constraint**. Which choice fits?|correctID|wrongA wrongB wrongC`. For select-two, give two space-separated correct IDs and three distractors. Multiple mappings use comma-separated exam prefixes or codes and task IDs. Review the specificity and plausibility of every distractor.
2. Run `npm run bank` to regenerate src/bank.json. Item IDs derive from the prompt, so changing a stem creates a new item. The app builds review cards from correct concepts. Revise the short objective headings in src/topics.json and per-family cases in src/cases.json alongside new guides. Test with `npm test` and `node browser-test.mjs`.
3. For an extended lesson, add a unique structured record in src/lessons.v1.json and map the exam code and task key to the lesson ID in src/paths.json. The legacy binary checks in that file are retained as source notes and are no longer used in the practice or lesson engines. Task IDs are storage keys. Avoid repurposing them.
4. Register a model in src/models.ts with numeric control defaults and limits, a result function, a challenge, a validation predicate and assumptions. Add a solvable configuration in validate.mjs and test failures. Lab.tsx renders the controls. Build.tsx handles directed architecture challenges separately.
5. Inspect the exam guide and coverage matrix in the browser. Review every skill against the intended level with a subject expert. Structural validation cannot verify teaching depth. The --release flag intentionally blocks a completeness claim while the curriculum and exam engine remain incomplete.

See [implementation checklist](CHECKLIST.md) for limits and [artwork notes](ARTWORK.md) for the hero image.
