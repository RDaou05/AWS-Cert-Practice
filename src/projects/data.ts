import {
  type Project,
  check as test,
  number as num,
  choice as pick,
  toggle as on,
  node,
  usd,
} from "./engine.ts";
export const archive: Project = {
  id: "archive",
  title: "Recover a deleted invoice",
  brief:
    "An invoice vanished after a release. Restrict the export role, preserve versions, capture an audit trail and restore the correct revision.",
  minutes: 20,
  level: "Intermediate",
  models: ["storage", "logging", "shared", "audit", "iam", "detection"],
  docs: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/DeletingObjectVersions.html",
  scenario:
    "Each replay uploads v1, writes v2 and v3, then simulates an accidental delete by a separate administrator. The original June amount is in v2. Permissions model one role in one account, without additional policies. Audit delivery is simplified to a successful or failed archive write. All records are fictional.",
  nodes: [
    node(
      "Export role",
      "IAM",
      "This job reads June invoice objects using temporary credentials. Another principal owns uploads and deletions.",
      pick("who", "Trusted caller", [
        "No caller",
        "All account workloads",
        "Invoice function",
      ]),
      pick("access", "Object actions", [
        "None",
        "GetObject",
        "GetObject + PutObject",
      ]),
      pick("scope", "Resource path", [
        "All buckets",
        "reports/*",
        "reports/june/*",
      ]),
    ),
    node(
      "Billing reports",
      "S3",
      "Protect the backing bucket before the next export. Simple delete requests omit a version ID.",
      on("block", "Block all public access"),
      on("versions", "Versioning"),
      pick(
        "expire",
        "Expire noncurrent versions",
        ["1 day", "30 days", "90 days"],
        "Investigators need a sixty-day recovery window.",
      ),
    ),
    node(
      "Audit trail",
      "CloudTrail",
      "The organization trail already records bucket configuration changes. Add evidence of activity on individual objects.",
      pick("data", "Data event selector", [
        "None",
        "Read only",
        "Write only",
        "Read and write",
      ]),
      pick("bucket", "Monitored prefix", [
        "reports/may/",
        "reports/june/",
        "Other bucket",
      ]),
      on("delivery", "Allow log delivery to audit archive"),
    ),
    node(
      "Recovery job",
      "Restore",
      "The administrator deleted june/042.csv without specifying a version. Restore the approved amount as the current revision while keeping history.",
      pick("method", "Action", [
        "None",
        "Remove marker only",
        "Copy a prior version to current",
        "Permanently purge all versions",
      ]),
      pick("revision", "Source version", [
        "v1 · $95",
        "v2 · $115",
        "v3 · $900",
      ]),
    ),
  ],
  steps: [
    [
      "Scope the role",
      "Only the invoice function may read June invoices. Reject writes and access to unrelated exports.",
      "Check both trust and permissions. Restrict the object resource to the exact June prefix.",
      "A trust policy identifies the caller. The role permissions determine which actions that caller can take.",
    ],
    [
      "Preserve history",
      "Block public access. Keep all three revisions available for at least 60 days after a simple delete.",
      "Set the bucket policy controls before replay. Check the noncurrent version lifecycle window.",
      "With versioning enabled a simple delete creates a delete marker. Lifecycle expiration can still permanently remove older revisions.",
    ],
    [
      "Trace the deletion",
      "Capture both the last read and the deletion of june/042.csv. Verify delivery to the separate log archive.",
      "Management events alone miss object operations. Check the selector, prefix and destination permission.",
      "Object-level evidence requires the relevant data events. A matching selector cannot fix a failed delivery.",
    ],
    [
      "Restore the approved amount",
      "Restore $115 as current while preserving v1, v2 and v3. Inspect the trace for the effect of removing only the delete marker.",
      "Copy the approved revision to the same key. Merely removing the marker reveals the most recent upload.",
      "Copying v2 forward creates a new current object. Removing the marker alone would expose v3, the incorrect amount.",
    ],
  ],
  run(v) {
    const read = v.who && v.access && v.scope === 2,
      delivered = v.bucket === 1 && v.delivery,
      events = delivered ? [0, 1, 1, 2][v.data] : 0;
    const amount =
      !v.versions || !v.method || v.method === 3
        ? 0
        : v.method === 1
          ? 900
          : [95, 115, 900][v.revision];
    const history = v.versions && v.method !== 3 ? 3 : 0,
      days = [1, 30, 90][v.expire];
    return {
      metrics: [
        [
          "June read",
          read ? "Allowed" : v.who && v.access ? "Too broad" : "Denied",
        ],
        ["Originals", history + "/3"],
        ["Log evidence", events + "/2"],
        ["Current object", amount ? "$" + amount : "404"],
      ],
      plot: {
        label: "Stored data versions",
        series: [
          1,
          v.versions ? 2 : 1,
          v.versions ? 3 : 1,
          v.versions ? 3 : 0,
          history + Number(!!history && v.method === 2),
        ],
        ticks: ["PUT", "v2", "v3", "DEL", "Restore"],
      },
      events: [
        "PUT #1 → $95",
        "PUT #2 → $115",
        "PUT #3 → $900",
        v.versions
          ? "DELETE → delete marker · GET returns 404"
          : "DELETE → sole copy removed",
        delivered
          ? "Audit archive · " + events + " matching event types"
          : "Audit archive · delivery or prefix mismatch",
        amount ? "GET → $" + amount : "GET → 404 NoSuchKey",
      ],
      checks: [
        [
          test(
            "One trusted function",
            v.who === 2,
            ["None", "Trust too broad", "Invoice function"][v.who],
            0,
          ),
          test(
            "Read only",
            v.access === 1,
            ["No read", "Read only", "Writes allowed"][v.access],
            0,
          ),
          test(
            "June objects only",
            v.scope === 2,
            v.scope === 2 ? "June" : "Cross-prefix access",
            0,
          ),
        ],
        [
          test(
            "Public access blocked",
            v.block,
            v.block ? "Enabled" : "Disabled",
            1,
          ),
          test(
            "Preserve three revisions",
            v.versions,
            v.versions ? "3 retained" : "0 retained",
            1,
          ),
          test("Recovery window ≥ 60 days", days >= 60, days + " days", 1),
        ],
        [
          test(
            "Read and write evidence",
            v.data === 3 && v.bucket === 1,
            events + " of 2 archived",
            2,
          ),
          test(
            "Archive accepts logs",
            v.delivery,
            v.delivery ? "Accepted" : "Delivery denied",
            2,
          ),
        ],
        [
          test(
            "Correct current amount",
            amount === 115,
            amount ? "$" + amount : "Object missing",
            3,
          ),
          test(
            "Retain original versions",
            history === 3,
            history + " originals",
            3,
          ),
        ],
      ],
    };
  },
};
export const cutover: Project = {
  id: "cutover",
  title: "Move a live order database",
  brief:
    "Move a busy store to RDS. Clear replication lag, cut over without losing writes and test the recovery plan against a regional interruption.",
  minutes: 26,
  level: "Advanced",
  models: ["database", "migration", "recovery"],
  docs: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html",
  scenario:
    "The source starts 3,000 changes ahead and adds 800 per minute. The migration window is 10 minutes. After cutover a classic RDS Multi-AZ DB instance pair handles writes and separate replicas share reporting. The regional drill uses independent recovery copies. All latencies, capacity and costs are illustrative.",
  nodes: [
    node(
      "Change capture",
      "DMS",
      "The initial copy is complete. Changes continue to arrive during the migration window.",
      pick("mode", "Migration task", ["Full load only", "Ongoing replication"]),
      num("rate", "Replication capacity / min", 500, 1600, 800),
    ),
    node(
      "Cutover",
      "DNS",
      "Coordinate source writes and redirect the application only after final verification.",
      pick("switch", "Cutover policy", [
        "Immediate",
        "Wait for lag, keep writing",
        "Pause writes, drain and verify",
      ]),
      num(
        "ttl",
        "DNS TTL (seconds)",
        15,
        600,
        300,
        "The client honors TTL and reconnects automatically.",
      ),
    ),
    node(
      "Database fleet",
      "RDS",
      "The reporting team needs 420 independent reads/s. A replica handles 250 reads/s. The classic standby is reserved for recovery.",
      on("multi", "Multi-AZ DB instance"),
      num("reads", "Read replicas", 0, 5, 0),
    ),
    node(
      "Recovery copies",
      "Backup",
      "A recovery copy is usable at the end of each interval. Recovery time includes detection, restore and a reconnect.",
      on("cross", "Copy to recovery Region"),
      num("period", "Copy interval (min)", 5, 60, 30),
      num(
        "restore",
        "Restore duration (min)",
        20,
        90,
        70,
        "Base restore 70 min. Faster pre-provisioned capacity costs $2 per minute saved per day.",
      ),
    ),
  ],
  steps: [
    [
      "Catch up",
      "Clear the change backlog by minute 10 while the store is open.",
      "Only throughput above 800/min drains the 3,000 pending writes. Use ongoing replication.",
      "A full copy alone becomes stale. The difference between capture capacity and incoming writes determines when you can switch.",
    ],
    [
      "Cut over",
      "Quiesce writes, verify the final state and switch clients in 90 seconds. Reserve 30 seconds for verification.",
      "The switch can take the full cache lifetime plus verification. Read the DNS inspector.",
      "A zero-lag sample is temporary. Pause the source, drain any remaining changes and verify before redirecting writes.",
    ],
    [
      "Fail the writer",
      "Keep a writer available after automatic failover and offload 420 reporting reads/s. Stay within $200/day at $60 per primary or standby and $35 per replica.",
      "Choose the classic standby for writes. Count only read replicas toward reporting capacity.",
      "A read replica is not the automatic standby in this deployment model. Size each role separately.",
    ],
    [
      "Lose the Region",
      "With 10 minutes of detection time, meet a 15-minute RPO and a 60-minute RTO. Keep extra restore capacity below $60/day.",
      "Add a cross-Region copy. Add detection, restore and TTL in minutes for RTO. Only pay for the acceleration needed.",
      "Multi-AZ addresses a local failure. A regional event needs an independent copy and a measured recovery plan.",
    ],
  ],
  run(v) {
    let lag = 3000;
    const series = [
      lag,
      ...Array.from(
        { length: 10 },
        () => (lag = Math.max(0, lag + 800 - (v.mode ? v.rate : 0))),
      ),
    ];
    const spend = 60 * (1 + v.multi) + 35 * v.reads,
      time = 10 + v.restore + v.ttl / 60,
      extra = 2 * Math.max(0, 70 - v.restore);
    return {
      metrics: [
        ["Pending writes", String(lag)],
        ["DB / day", usd(spend)],
        ["RPO", v.cross ? v.period + " min" : "No copy"],
        ["RTO", v.cross ? time.toFixed(1) + " min" : "Unavailable"],
      ],
      plot: {
        label: "Unapplied source changes",
        series,
        ticks: series.map((_, i) => "m" + i),
      },
      events: [
        "Replication · " +
          (v.mode ? v.rate - 800 : -800) +
          " net changes cleared/min",
        "Final lag · " + lag,
        "Switch · " +
          (v.switch === 2 && !lag ? "verified" : "consistency at risk"),
        "Writer failure · " + (v.multi ? "standby promoted" : "unavailable"),
        "Reporting capacity · " + 250 * v.reads + " reads/s",
        "Region recovery · " +
          (v.cross ? time.toFixed(1) + " min" : "no external copy"),
      ],
      checks: [
        [
          test(
            "Capture changes",
            v.mode,
            v.mode ? "Running" : "Static snapshot",
            0,
          ),
          test("Clear lag by minute 10", !lag, lag + " pending", 0),
        ],
        [
          test(
            "Consistent cutover",
            v.switch === 2,
            v.switch === 2 ? "Verification planned" : "Race with live writes",
            1,
          ),
          test("Switch ≤ 90s", v.ttl <= 60, v.ttl + 30 + "s", 1),
        ],
        [
          test(
            "Automatic failover",
            v.multi,
            v.multi ? "Standby promoted" : "No standby",
            2,
          ),
          test(
            "420 reporting reads/s",
            v.reads * 250 >= 420,
            v.reads * 250 + " reads/s",
            2,
          ),
          test("DB ≤ $200/day", spend <= 200, usd(spend), 2),
        ],
        [
          test(
            "Regional RPO ≤ 15m",
            v.cross && v.period <= 15,
            v.cross ? v.period + "m" : "Local copies only",
            3,
          ),
          test("RTO ≤ 60m", time <= 60, time.toFixed(1) + "m", 3),
          test("Extra cost < $60/day", extra < 60, usd(extra), 3),
        ],
      ],
    };
  },
};
export const stream: Project = {
  id: "stream",
  title: "Repair a delayed data pipeline",
  minutes: 25,
  level: "Advanced",
  models: ["stream", "ingest", "etl", "features"],
  brief:
    "A customer is flooding one shard. Repartition the stream, catch up on the backlog and produce a clean, replay-safe training export.",
  docs: "https://docs.aws.amazon.com/kinesis/latest/APIReference/API_PutRecord.html",
  scenario:
    "A synthetic provisioned stream has a conservative engineering limit of 500 small records/s per shard. The busiest original customer supplies 60% of the traffic. Subkeys are evenly spread in this idealized model. One consumer worker handles a single shard at 450 records/s. A test export replays 200 records from 1,000 unique events.",
  nodes: [
    node(
      "Producers",
      "Events",
      "Customer ordering can be relaxed to per-device ordering. A composite key splits large customers into smaller streams.",
      pick("parts", "Partition key", [
        "Customer",
        "Customer + 2 buckets",
        "Customer + 4 buckets",
        "Device (uniform)",
      ]),
    ),
    node(
      "Event stream",
      "Kinesis",
      "The remaining records spread evenly. Total budget allows at most six shards.",
      num("shards", "Provisioned shards", 1, 12, 3),
    ),
    node(
      "Consumers",
      "Workers",
      "One worker processes one partition. Excess workers sit idle.",
      num("workers", "Parallel workers", 1, 12, 2),
      pick("writes", "Write mode", [
        "Append",
        "Merge by device",
        "Merge by event ID",
      ]),
    ),
    node(
      "Training export",
      "Dataset",
      "Prepare a time-based evaluation. Later events must remain unseen while fitting statistics.",
      pick("split", "Split records", ["Random", "Chronological"]),
      pick("fit", "Fit transformations on", [
        "All events",
        "Training period only",
      ]),
      on("future", "Include next-day outcome as feature", "", 1),
    ),
  ],
  steps: [
    [
      "Break up the hot key",
      "Reduce the largest key share to 20% or less while preserving per-device order.",
      "Compare composite and device partition keys. An individual key maps to one shard.",
      "A busy key can saturate a single shard even when aggregate throughput looks safe.",
    ],
    [
      "Provision shards",
      "Admit 2,100 events/s with at most six shards and no partition above the 500/s engineering limit.",
      "Divide the peak by the shard count and compare that with the single-key rate. The larger value controls admission.",
      "Demand per shard has a floor even when the key distribution is even.",
    ],
    [
      "Replay a failed batch",
      "Process peak traffic with no idle workers. Reprocess the batch without duplicating or losing distinct events.",
      "A worker handles 450/s. Match parallelism to the shard count and use an identifier unique to an event.",
      "Checkpoint recovery may repeat old records. A deterministic merge key makes a rerun safe.",
    ],
    [
      "Protect evaluation data",
      "Hold back future events, fit preprocessing using the training period alone and exclude the future outcome.",
      "Look at the event timestamp available at prediction time. A held-out period should have no role in estimating training statistics.",
      "Good pipeline throughput cannot compensate for data leakage. Build and test features using the information actually available at inference.",
    ],
  ],
  run(v) {
    const share = [0.6, 0.3, 0.15, 0.01][v.parts],
      rate = Math.ceil(Math.max(2100 * share, 2100 / v.shards)),
      active = Math.min(v.workers, v.shards),
      count = [1200, 350, 1000][v.writes];
    const series = [500, 1000, 1400, 2100, 1800, 900].map((load) =>
      Math.ceil(Math.max(load * share, load / v.shards)),
    );
    return {
      metrics: [
        ["Largest key", share * 100 + "%"],
        ["Busiest shard", rate + "/s"],
        ["Consumer slots", String(active)],
        ["Output rows", String(count)],
      ],
      plot: {
        label: "Peak shard load (records/s)",
        series,
        ticks: series.map((_, i) => "m" + (i + 1)),
      },
      events: [
        "Busiest key · " + 2100 * share + "/s",
        "At peak · " + rate + " records/s on hottest shard",
        "Read capacity · " + active * 450 + "/s",
        "Replay 200 · " + count + " rows stored",
        v.split && v.fit && !v.future
          ? "Evaluation window isolated"
          : "Leakage risk in training export",
      ],
      checks: [
        [
          test(
            "Largest key ≤ 20%",
            share <= 0.2,
            share * 100 + "% of stream",
            0,
          ),
        ],
        [
          test("Within shard limit", rate <= 500, rate + "/s", 1),
          test(
            "Budget ≤ 6 shards",
            v.shards <= 6,
            v.shards + " provisioned",
            1,
          ),
        ],
        [
          test(
            "Process every partition",
            active === v.shards && rate <= 450,
            active + " active, peak " + rate + "/s",
            2,
          ),
          test(
            "No idle workers",
            v.workers === active,
            v.workers - active + " idle",
            2,
          ),
          test(
            "Exactly 1,000 unique records",
            count === 1000,
            count + " rows",
            2,
          ),
        ],
        [
          test(
            "Forward-looking holdout",
            v.split,
            v.split ? "Time split" : "Random split",
            3,
          ),
          test(
            "Fit on training set",
            v.fit,
            v.fit ? "Isolated" : "Holdout included",
            3,
          ),
          test(
            "No future features",
            !v.future,
            v.future ? "Outcome included" : "Excluded",
            3,
          ),
        ],
      ],
    };
  },
};
