import {
  type Project,
  check as test,
  number as num,
  choice as pick,
  toggle as on,
  node,
  usd,
} from "./engine.ts";
export const finance: Project = {
  id: "finance",
  title: "Cut a runaway cloud bill",
  minutes: 20,
  level: "Intermediate",
  models: ["cost", "budget", "economics", "help"],
  docs: "https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html",
  brief:
    "Trace unassigned spending across two accounts. Schedule development servers, compare commitments and catch a surprise invoice before month end.",
  scenario:
    "A 30-day model uses illustrative rates. Four production servers run all 720 hours. Six development servers are needed for 8 hours on 20 weekdays. On-demand costs $0.10 per instance-hour. The commitment covers that same compute for $0.065 per instance-hour for the whole month, even when idle. This simplifies hourly spend commitments. A separate $250 service appears in the overrun test.",
  nodes: [
    node(
      "Cost allocation",
      "Billing",
      "Both accounts are linked to the management account. The finance team groups spending by environment.",
      pick("tag", "Tag applied to both fleets", [
        "None",
        "Owner",
        "Environment",
      ]),
      on("activate", "Activate Environment for cost allocation"),
    ),
    node(
      "Development",
      "EC2",
      "All six developers need one machine each for the full shift. Stop the machines outside that window.",
      num("hours", "Run hours per active day", 1, 24, 24),
      num("days", "Active days", 1, 30, 30),
    ),
    node(
      "Commitment",
      "Pricing",
      "Cover steady compute. Extra commitment continues to incur charges overnight.",
      num(
        "cover",
        "Equivalent servers covered",
        0,
        10,
        0,
        "The production fleet runs continuously. Development overlaps with production.",
      ),
    ),
    node(
      "Cost alerts",
      "Budgets",
      "The approved monthly budget is $350. Route a forecast alert when projected spending crosses the threshold.",
      num("threshold", "Forecast threshold (%)", 50, 150, 120),
      pick("notify", "Recipient", ["None", "Engineering", "Finance"]),
      pick("case", "Billing case attachment", [
        "Raw credentials",
        "Invoice only",
        "Request ID + impact, secrets removed",
      ]),
    ),
  ],
  steps: [
    [
      "Attribute spending",
      "Group production and development charges by environment in the consolidated report.",
      "Tag both fleets and activate the matching cost allocation tag. Assume reporting data has refreshed.",
      "A resource tag is only useful for allocation once it is active in billing reports.",
    ],
    [
      "Schedule development",
      "Cover all 20 workdays and eight hours per shift. Keep development below $105 at the on-demand rate.",
      "The development cost is six times the hours, days and $0.10. Minimize unnecessary runtime.",
      "Stopping unused compute cuts hours without reducing the capacity available during work.",
    ],
    [
      "Choose a commitment",
      "Bring the combined normal bill below $300. Keep commitment utilization at least 95%.",
      "Compare four always-on machines against the intermittent development fleet. Watch the unused hour count.",
      "Commitments make sense for predictable baseline demand. Short-lived demand can be cheaper at the on-demand rate.",
    ],
    [
      "Catch the overrun",
      "Alert finance at or before 100% of budget with no normal-month alert. Prepare a useful billing case without credentials.",
      "Compare forecast percentages in the replay. Pick a threshold between normal spend and the budget.",
      "A forecast alert gives time to investigate. It cannot halt spending. A private case should include impact and a reference.",
    ],
  ],
  run(v) {
    const hours = v.days * v.hours,
      dev = 6 * hours * 0.1,
      unused = Math.max(0, v.cover - 4) * (720 - hours),
      util = v.cover ? 100 * (1 - unused / (v.cover * 720)) : 0;
    const base =
        v.cover * 720 * 0.065 +
        Math.max(0, 4 - v.cover) * 72 +
        (6 - Math.max(0, v.cover - 4)) * hours * 0.1,
      incident = base + 250,
      threshold = (350 * v.threshold) / 100;
    return {
      metrics: [
        ["Normal month", usd(base)],
        ["Savings", usd(720 - base)],
        ["Utilization", util.toFixed(1) + "%"],
        ["Overrun", usd(incident)],
      ],
      plot: {
        label: "Monthly cost by commitment (USD)",
        ticks: Array.from({ length: 11 }, (_, i) => String(i)),
        series: Array.from({ length: 11 }, (_, i) =>
          Math.round(
            i * 720 * 0.065 +
              Math.max(0, 4 - i) * 72 +
              (6 - Math.max(0, i - 4)) * hours * 0.1,
          ),
        ),
      },
      events: [
        "Allocation · " +
          (v.tag === 2 && v.activate ? "Environment" : "Unassigned"),
        "Development · " + hours * 6 + " hours at list rate " + usd(dev),
        "Unused commitment · " + unused + " instance-hours",
        "Normal forecast · " + Math.round(base / 3.5) + "% of budget",
        "Extra service · " + usd(incident) + " forecast",
        "Notification · " +
          (v.notify && incident >= threshold
            ? ["None", "Engineering", "Finance"][v.notify]
            : "None"),
      ],
      checks: [
        [
          test(
            "Environment assigned",
            v.tag === 2,
            v.tag === 2 ? "Two fleets" : "Missing tag",
            0,
          ),
          test(
            "Tag activated",
            v.activate,
            v.activate ? "Included" : "Inactive",
            0,
          ),
        ],
        [
          test(
            "All shifts covered",
            v.days >= 20 && v.hours >= 8,
            v.days + " days × " + v.hours + " hours",
            1,
          ),
          test("Development below $105", dev < 105, usd(dev), 1),
        ],
        [
          test("Monthly cost below $300", base < 300, usd(base), 2),
          test("Utilization ≥ 95%", util >= 95, util.toFixed(1) + "%", 2),
        ],
        [
          test(
            "Quiet on normal spend",
            threshold > base,
            usd(threshold) + " threshold",
            3,
          ),
          test(
            "Warn finance in time",
            v.notify === 2 && threshold <= 350 && incident >= threshold,
            v.threshold +
              "% · " +
              ["Unassigned", "Engineering", "Finance"][v.notify],
            3,
          ),
          test(
            "Useful, redacted evidence",
            v.case === 2,
            ["Sensitive attachment", "Missing context", "Redacted"][v.case],
            3,
          ),
        ],
      ],
    };
  },
};
export const release: Project = {
  id: "release",
  title: "Roll back a broken release",
  minutes: 25,
  level: "Advanced",
  models: ["alarm", "deploy", "stack"],
  docs: "https://docs.aws.amazon.com/codedeploy/latest/userguide/primary-components.html",
  brief:
    "Deploy a new Lambda version through an alias. Detect a sustained error spike, roll back safely and avoid a false alarm on the healthy release.",
  scenario:
    "Each minute brings 10,000 requests. Only canary traffic sees the candidate errors. Compare two six-minute traces. The release is promoted after the observation window unless the deployment stops first. The alarm evaluates a rolling three-minute window, with missing samples treated as non-breaching. Error rates and response times are illustrative.",
  nodes: [
    node(
      "Build artifact",
      "Pipeline",
      "Promote the same immutable artifact that passed staging tests.",
      pick("version", "Deployment target", [
        "Latest mutable code",
        "Published version 42",
      ]),
      pick("gate", "Pre-traffic hook", [
        "Bypass",
        "Smoke test",
        "Ignore failures",
      ]),
    ),
    node(
      "Traffic shift",
      "Deploy",
      "The alias starts at version 41. It shifts part of traffic to 42 before final promotion.",
      num("canary", "Candidate traffic (%)", 1, 100, 50),
      num("window", "Observation window (min)", 1, 6, 1),
    ),
    node(
      "Release health",
      "Alarm",
      "Evaluate candidate error rate, not counts. Bad run 1%, 16%, 18%, 20%, 15%, 16%. Healthy run 1%, 12%, 1%, 2%, 1%, 1%.",
      pick("metric", "Metric scope", ["Whole alias", "Candidate version"]),
      num("threshold", "Alarm above (%)", 1, 40, 25),
      num("breaches", "Breaches in 3 minutes", 1, 3, 3),
    ),
    node(
      "Rollback",
      "Recovery",
      "A deployment can stop without restoring traffic. Configure restoration and page the owner.",
      on("stop", "Stop on alarm"),
      on("rollback", "Redeploy last good version"),
      on("page", "Notify release owner"),
    ),
  ],
  steps: [
    [
      "Prepare a release",
      "Deploy the published candidate only after a successful smoke test.",
      "An immutable version is required for a predictable rollback. Use a pre-traffic validation hook.",
      "An alias can move between published versions without replacing client configuration.",
    ],
    [
      "Limit exposure",
      "Send at least 500 and at most 1,000 requests per minute to the candidate. Observe for at least three minutes.",
      "The alias receives 10,000 requests each minute. Evaluate the sample size before promotion.",
      "Small canaries reduce impact. An extremely small sample might hide a regression.",
    ],
    [
      "Detect the regression",
      "Watch the candidate. Raise the alarm by minute three of the bad run, while allowing a healthy release with a single transient spike.",
      "Use the two traces. A 10% threshold with two breaching periods distinguishes persistent problems from a spike.",
      "Alias-wide error rates dilute a small canary. Version-specific signals make the failure visible.",
    ],
    [
      "Restore service",
      "Automatically return to version 41 and notify the owner. Keep total failed requests in the bad replay ≤ 200.",
      "Configure stop and rollback separately. The sample size affects the number of failures before detection.",
      "Restoration and early detection work together. Reducing the traffic fraction can save requests while preserving a meaningful sample.",
    ],
  ],
  run(v) {
    function replay(rates: number[]) {
      let alarm = 0,
        restored = false,
        halted = false;
      const breaches: boolean[] = [];
      const series = rates.map((rate, i) => {
        const share = restored ? 0 : i < v.window || halted ? v.canary : 100;
        breaches.push((v.metric ? rate : (rate * share) / 100) > v.threshold);
        if (!alarm && breaches.slice(-3).filter(Boolean).length >= v.breaches) {
          alarm = i + 1;
          halted = !!v.stop && alarm <= v.window;
          restored = halted && !!v.rollback;
        }
        return rate * share;
      });
      return {
        alarm,
        restored,
        series,
        failed: series.reduce((a, b) => a + b, 0),
      };
    }
    const bad = replay([1, 16, 18, 20, 15, 16]),
      good = replay([1, 12, 1, 2, 1, 1]);
    return {
      metrics: [
        ["Sample / min", String(v.canary * 100)],
        ["Bad alarm", bad.alarm ? "m" + bad.alarm : "None"],
        ["Failures", String(bad.failed)],
        ["Recovered", bad.restored ? "v41" : "No"],
      ],
      events: [
        "Dry run · " +
          (v.version && v.gate === 1
            ? "v42 smoke verified"
            : "preflight blocked"),
        ...bad.series.map(
          (r, i) =>
            "m" +
            (i + 1) +
            " · " +
            r +
            " failed requests" +
            (i + 1 === bad.alarm ? " · ALARM" : ""),
        ),
        bad.restored ? "Alias → v41" : "Traffic still exposed",
        good.alarm ? "Healthy replay also alarmed" : "Healthy replay quiet",
      ],
      plot: {
        label: "Bad release · failed requests / minute",
        series: bad.series,
        ticks: bad.series.map((_, i) => "m" + (i + 1)),
      },
      checks: [
        [
          test("Pin release", v.version, v.version ? "v42" : "Mutable", 0),
          test(
            "Run smoke gate",
            v.gate === 1,
            v.gate === 1 ? "Verified" : "Bypassed",
            0,
          ),
        ],
        [
          test(
            "Sample 500–1,000",
            v.canary >= 5 && v.canary <= 10,
            v.canary * 100 + " requests",
            1,
          ),
          test("Observe ≥ 3 minutes", v.window >= 3, v.window + "m", 1),
        ],
        [
          test("Version metric", v.metric, v.metric ? "Candidate" : "Alias", 2),
          test(
            "Detect by minute 3",
            bad.alarm && bad.alarm <= 3,
            bad.alarm ? "m" + bad.alarm : "Silent",
            2,
          ),
          test(
            "No false alarm",
            !good.alarm,
            good.alarm ? "False alarm" : "Quiet",
            2,
          ),
        ],
        [
          test(
            "Restore and page",
            bad.restored && v.page,
            bad.restored
              ? v.page
                ? "Owner paged"
                : "Owner unaware"
              : "Still exposed",
            3,
          ),
          test(
            "≤ 200 failures",
            bad.failed <= 200,
            bad.failed + " failures",
            1,
          ),
        ],
      ],
    };
  },
};
export const assistant: Project = {
  id: "assistant",
  title: "Ground a support assistant",
  minutes: 24,
  level: "Advanced",
  models: ["training", "rag", "business", "strategy", "guard"],
  brief:
    "Ship a retrieval-based assistant for two stores. Separate their data, find the right policy, route uncertain answers to people and control review cost.",
  docs: "https://docs.aws.amazon.com/bedrock/latest/userguide/rerank-use.html",
  scenario:
    "The fictional retrieval set contains eight 300-token passages. Only the North store policy is authorized. A reply needs both returns and exceptions. The evaluation cohort is ten labeled cases, each representing 100 tickets/month. Human handling costs $3/ticket, model and retrieval costs are illustrative. No model or external API runs.",
  nodes: [
    node(
      "Knowledge base",
      "Access",
      "North store staff may retrieve only North documents. Enforce the scope in the retrieval request.",
      pick("tenant", "Retrieval filter", ["No filter", "South", "North"]),
      on("auth", "Validate staff identity"),
    ),
    node(
      "Retrieval",
      "Search",
      "Reranking moves relevant passages up before the context window clips results. The evidence trace shows the actual selection.",
      num("top", "Results retrieved", 1, 8, 2),
      on("rank", "Rerank for relevance"),
      num("tokens", "Context budget (tokens)", 300, 2400, 600),
    ),
    node(
      "Decision",
      "Review",
      "Confidence and reference labels are shown in the trace. Auto-answer when confidence is at or above the selected threshold.",
      num("threshold", "Auto-answer threshold (%)", 0, 100, 50),
      on("citations", "Require citations before sending"),
    ),
    node(
      "Operations",
      "Support",
      "One reviewer handles 200 tickets/month and costs $600 per month. An action that changes an order requires approval.",
      num("team", "Human reviewers", 0, 6, 1),
      pick("actions", "Refund actions", ["Automatic", "Staff approval"]),
      on("logs", "Remove personal data from logs"),
    ),
  ],
  steps: [
    [
      "Separate tenants",
      "Validate the staff identity and retrieve exclusively from the North store. A returned South document fails the test.",
      "Check the identity before filtering retrieval. A text instruction cannot partition the corpus.",
      "An authorized user can still receive the wrong context unless the retrieval request is scoped to their permitted documents.",
    ],
    [
      "Ground the response",
      "Place both returns and exceptions in the context. Keep the token budget at or below 900.",
      "Inspect the passage order. Retrieve enough candidates before reranking. Three passages fit in 900 tokens.",
      "Reranking can move a relevant candidate into the context window. It cannot recover a document excluded from retrieval.",
    ],
    [
      "Calibrate escalation",
      "Include citations. Automatically answer at least six of ten evaluation cases with zero incorrect auto-answers.",
      "Look at the highest score among wrong answers and the lowest among correct ones. The threshold includes exact matches.",
      "The decision threshold trades review volume against incorrect automation. Real deployments need larger independent evaluation sets.",
    ],
    [
      "Staff the queue",
      "Keep monthly operations below $1,800, clear the human queue, require staff approval for refunds and remove personal data from logs.",
      "Each review case in the sample represents 100 monthly tickets. Count the cases routed to people before sizing the team.",
      "Track cost per resolved case and quality together. Keep sensitive actions under explicit authorization, even with a confident response.",
    ],
  ],
  run(v) {
    const docs = [
      "South rates",
      "North welcome",
      "North returns",
      "South returns",
      "North hours",
      "North exceptions",
      "North shipping",
      "South FAQ",
    ];
    const candidates = docs
      .filter(
        (d) => !v.tenant || d.startsWith(v.tenant === 2 ? "North" : "South"),
      )
      .slice(0, v.top);
    const relevant = (d: string) =>
      Number(["North returns", "North exceptions"].includes(d));
    if (v.rank) candidates.sort((a, b) => relevant(b) - relevant(a));
    const context = candidates.slice(0, Math.floor(v.tokens / 300)),
      hits = context.filter(relevant).length;
    const scores = [97, 87, 72, 90, 55, 80, 61, 78, 35, 96],
      wrong = [2, 4, 6, 8];
    const auto = scores.filter((x) => x >= v.threshold).length,
      bad = wrong.filter((i) => scores[i] >= v.threshold).length,
      manual = 100 * (10 - auto),
      bill = 600 * v.team + 150 + v.top * 20 + v.tokens * 0.1 + v.rank * 45;
    return {
      metrics: [
        ["Evidence", hits + "/2"],
        ["False replies", String(bad)],
        ["Review / mo", String(manual)],
        ["Monthly cost", usd(bill)],
      ],
      plot: {
        label: "Evaluation confidence (%)",
        series: scores,
        ticks: scores.map((_, i) => "#" + (i + 1)),
      },
      events: [
        "Retrieval preview · " + candidates.join(", "),
        "Context · " + context.join(", "),
        ...scores.map(
          (s, i) =>
            "#" +
            (i + 1) +
            " · " +
            s +
            "% · " +
            (wrong.includes(i) ? "wrong" : "correct") +
            " · " +
            (s >= v.threshold ? "automatic" : "human"),
        ),
        "Monthly model estimate · $150 + $20 per requested result + $0.10 per budgeted token + $45 if reranked",
      ],
      checks: [
        [
          test("Staff verified", v.auth, v.auth ? "Verified" : "Missing", 0),
          test(
            "North only",
            v.tenant === 2 && context.every((x) => x.startsWith("North")),
            v.tenant === 2 ? "Scoped" : "Scope mismatch",
            0,
          ),
        ],
        [
          test("Both passages present", hits === 2, hits + " relevant", 1),
          test("Context ≤ 900", v.tokens <= 900, v.tokens + " tokens", 1),
        ],
        [
          test(
            "Cited answers",
            v.citations,
            v.citations ? "Required" : "Optional",
            2,
          ),
          test("At least six auto-answers", auto >= 6, auto + " automatic", 2),
          test("Zero false replies", !bad, bad + " incorrect", 2),
        ],
        [
          test(
            "Enough reviewers",
            v.team * 200 >= manual,
            v.team * 200 + " slots for " + manual,
            3,
          ),
          test("Under $1,800", bill < 1800, usd(bill), 3),
          test(
            "Protected actions and logs",
            v.actions && v.logs,
            !v.actions
              ? "Approval missing"
              : !v.logs
                ? "Raw logs"
                : "Protected",
            3,
          ),
        ],
      ],
    };
  },
};
