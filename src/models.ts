export type Values = Record<string, number>;
type Config = Record<string, [number, number, number]>;
type Model = {
  title: string;
  controls: Config;
  run: (v: Values) => string[];
  goal: string;
  pass: (v: Values) => boolean;
  reason: string;
};
export const models: Record<string, Model> = {};
function add(
  ids: string,
  title: string,
  controls: Config,
  run: Model["run"],
  goal: string,
  pass: Model["pass"],
  reason: string,
) {
  const model = { title, controls, run, goal, pass, reason };
  for (let id of ids.split(" ")) models[id] = model;
}
add(
  "cloud",
  "EC2 Auto Scaling",
  {
    Traffic: [150, 0, 600],
    Target: [70, 30, 100],
    Maximum: [5, 1, 10],
    Failure: [0, 0, 1],
  },
  ({ Traffic: t, Target: p, Maximum: m, Failure: f }) => {
    let n = Math.max(0, Math.min(m, Math.max(1, Math.ceil(t / p))) - f);
    return [
      t + " req/s",
      "Load balancer",
      n + " healthy EC2",
      Math.min(100, Math.ceil(t / (n || 0.01))) + "% CPU",
      Math.max(0, t - n * 100) + " dropped/s",
      "Fixed pair drops " + Math.max(0, t - 200) + "/s",
    ];
  },
  "Serve 400 req/s with one failed target and at most 80% CPU.",
  (v) =>
    v.Traffic === 400 && v.Failure === 1 && v.Maximum >= 6 && v.Target < 80,
  "Each instance handles 100 req/s at full load. Target is desired CPU percent. We round capacity up, cap it, then remove a failed target before replacement. Real scaling takes time.",
);
add(
  "availability",
  "Zone failover",
  { "Zone A outage": [0, 0, 1], "Zone B enabled": [0, 0, 1] },
  (v) => [
    "Viewer",
    "Load balancer",
    v["Zone A outage"] ? "A offline" : "A healthy",
    v["Zone B enabled"] ? "B healthy" : "B absent",
    !v["Zone A outage"] || v["Zone B enabled"] ? "Online" : "Offline",
    "Single-zone " + (v["Zone A outage"] ? "offline" : "online"),
  ],
  "Keep serving during an A outage.",
  (v) => !!(v["Zone A outage"] && v["Zone B enabled"]),
  "Both designs have two targets. Splitting them across zones leaves one available after health checks converge. Assume one target can serve all requests.",
);
add(
  "iam",
  "IAM policy evaluation",
  {
    "Identity allow": [0, 0, 1],
    "Boundary allows": [1, 0, 1],
    "Explicit deny": [0, 0, 1],
  },
  (v) => [
    "Role",
    "s3:GetObject",
    v["Identity allow"] ? "Grant" : "No grant",
    v["Boundary allows"] ? "Within boundary" : "Outside boundary",
    v["Explicit deny"]
      ? "Explicit deny"
      : v["Boundary allows"] && v["Identity allow"]
        ? "Allowed"
        : "Implicit deny",
  ],
  "Grant a read within the boundary.",
  (v) => !!(v["Identity allow"] && v["Boundary allows"] && !v["Explicit deny"]),
  "This same-account model considers one identity grant, one boundary and an optional deny. An explicit deny wins. A boundary alone cannot authorize a read.",
);
add(
  "network",
  "VPC connectivity",
  {
    "Public IPv4": [1, 0, 1],
    "Gateway route": [1, 0, 1],
    "HTTPS security group": [0, 0, 1],
    "Inbound ACL": [1, 0, 1],
    "Return ACL": [1, 0, 1],
  },
  (v) => {
    let a = Object.keys(v),
      i = a.findIndex((k) => !v[k]);
    return [
      "Internet",
      ...a.slice(0, i < 0 ? a.length : i),
      i < 0 ? "200 OK" : "Blocked · " + a[i],
    ];
  },
  "Restore direct IPv4 HTTPS access.",
  (v) => Object.values(v).every(Boolean),
  "Assume the gateway is attached and the host is listening. Allow inbound port 443 and outbound ephemeral client ports at the subnet ACL. The security group tracks replies.",
);
add(
  "cost",
  "Monthly cost",
  { Hours: [160, 0, 730], Instances: [2, 1, 10], Budget: [50, 10, 500] },
  ({ Hours: h, Instances: n, Budget: b }) => [
    n * h + " hours",
    "On-Demand $" + (n * h * 0.1).toFixed(2),
    "Commit $" + (n * 43.8).toFixed(2),
    "Spot $" + (h * n * 0.04).toFixed(2),
    n * h * 0.1 > b ? "On-Demand over budget" : "Within budget",
  ],
  "Fit two instances running 240 hours each into $50 on demand.",
  (v) => v.Hours === 240 && v.Instances === 2 && v.Budget === 50,
  "Illustrative USD rates, Dec 2026. On-Demand $0.10/h, Spot $0.04/h with interruption risk, commitment $0.06/h for all 730 hours per instance. Excludes storage and network.",
);
add(
  "alarm",
  "CloudWatch alarms",
  { Threshold: [80, 1, 100], Latest: [70, 0, 100], Required: [2, 1, 3] },
  (v) => {
    let a = [95, 40, v.Latest],
      n = a.filter((x) => x > v.Threshold).length;
    return [
      ...a.map((x) => x + "%"),
      n + " breaches",
      n >= v.Required ? "ALARM" : "OK",
    ];
  },
  "Require two breaches above 80% and trigger an alarm.",
  (v) => v.Required === 2 && v.Threshold === 80 && v.Latest > 80,
  "Each sample represents one period average. Only values strictly above the threshold count. All three periods have data.",
);
add(
  "storage",
  "S3 version history",
  { Versioning: [0, 0, 1], Overwrites: [1, 0, 5], Delete: [0, 0, 1] },
  (v) => [
    "photo.jpg",
    v.Versioning
      ? 1 + v.Overwrites + " versions"
      : v.Delete
        ? "0 versions"
        : "1 version",
    v.Delete ? (v.Versioning ? "Delete marker" : "Removed") : "Readable",
    v.Delete && v.Versioning ? "Recoverable" : "No marker",
  ],
  "Keep three recoverable versions after deletion.",
  (v) => !!v.Versioning && !!v.Delete && v.Overwrites === 2,
  "Versioning applies before the first upload. Delete here omits a version ID. Removing the marker restores visibility if versions remain.",
);
add(
  "database",
  "RDS availability",
  { "Writer outage": [0, 0, 1], "Multi-AZ": [0, 0, 1], Replicas: [0, 0, 4] },
  (v) => [
    "Application",
    v["Writer outage"]
      ? v["Multi-AZ"]
        ? "Standby promoted"
        : "Writes offline"
      : "Writer ready",
    v.Replicas + " read replicas",
    "Single-AZ " + (v["Writer outage"] ? "down" : "ready"),
  ],
  "Recover writes automatically after writer failure and offload reads.",
  (v) => Object.values(v).every(Boolean),
  "Classic Multi-AZ DB instance model after failover. The standby is reserved for recovery. A separate asynchronous replica can offload stale-tolerant reads.",
);
add(
  "queue",
  "Event processing",
  { Incoming: [35, 0, 100], Workers: [2, 0, 10], Timeout: [5, 1, 10] },
  (v) => {
    let n = v.Timeout < 3 ? 0 : v.Workers * 10;
    return [
      "SQS · " + v.Incoming + "/min",
      "Lambda × " + v.Workers,
      v.Timeout < 3 ? "Timeout" : "Processed " + Math.min(n, v.Incoming),
      Math.max(0, v.Incoming - n) + " pending after 1 min",
    ];
  },
  "Process 60 messages per minute with six workers.",
  (v) => v.Incoming === 60 && v.Workers === 6 && v.Timeout >= 3,
  "Each worker receives ten tasks per minute. Each task needs three seconds of handler time. Timed-out tasks return after visibility expires. Retries and polling delay are omitted.",
);
add(
  "training",
  "Model evaluation",
  { Threshold: [60, 0, 100] },
  (v) => {
    let a = [95, 75, 51, 30],
      b = [80, 44, 10];
    return [
      "7 cases",
      a.filter((x) => x >= v.Threshold).length + " true alerts",
      b.filter((x) => x >= v.Threshold).length + " false alerts",
      a.filter((x) => x < v.Threshold).length + " missed",
    ];
  },
  "Capture at least three positives with only one false alert.",
  (v) => v.Threshold > 44 && v.Threshold <= 51,
  "Positive examples score 95, 75, 51, 30. Negatives score 80, 44, 10. A score at or above the threshold triggers review.",
);
add(
  "edge",
  "CloudFront caching",
  { "TTL seconds": [10, 0, 60], Requests: [60, 1, 120] },
  (v) => [
    "One viewer/s",
    "One cache key",
    Math.ceil(v.Requests / Math.max(1, v["TTL seconds"])) + " origin reads",
  ],
  "Serve 60 identical requests with two origin reads.",
  (v) => v.Requests === 60 && Math.ceil(60 / v["TTL seconds"]) === 2,
  "A cold cache receives one identical request each second. After expiry the next request refills the cache. Assume cacheable responses without eviction.",
);
add(
  "rag",
  "Retrieval budget",
  { Passages: [2, 1, 10], Tokens: [800, 200, 2000] },
  (v) => [
    "Query",
    v.Passages + " retrieved",
    Math.min(v.Passages, Math.floor(v.Tokens / 200)) + " fit",
    v.Passages >= 3 && v.Tokens >= 600
      ? "Evidence included"
      : "Evidence missing",
  ],
  "Include rank three with no discarded passages.",
  (v) => v.Passages >= 3 && v.Tokens >= 200 * v.Passages,
  "Each passage uses 200 tokens. Evidence ranks third. The context budget shown is what remains after reserving instructions and output.",
);
add(
  "deploy",
  "Canary releases",
  { "Canary percent": [20, 1, 100], "Error percent": [10, 0, 100] },
  (v) => [
    "10,000 visits",
    v["Canary percent"] * 100 + " on new build",
    v["Canary percent"] * v["Error percent"] + " failures",
    "Full rollout " + 100 * v["Error percent"] + " failures",
  ],
  "Expose at least 5% of traffic with at most 60 failures at a 10% error rate.",
  (v) =>
    v["Error percent"] === 10 &&
    v["Canary percent"] >= 5 &&
    v["Canary percent"] <= 6,
  "Only the new release fails here. Compare expected failures before widening exposure.",
);
add(
  "ingest",
  "Partitioning",
  { Shards: [4, 1, 16], Workers: [8, 1, 16], "Hot key percent": [10, 0, 100] },
  (v) => [
    "1,000 records",
    Math.min(v.Shards, v.Workers) + " parallel slots",
    "Busiest ≥ " +
      Math.max(10 * v["Hot key percent"], Math.ceil(1000 / v.Shards)) +
      " records",
  ],
  "Use eight workers with at least eight shards and no single key above 12%.",
  (v) => v.Shards >= 8 && v.Workers === 8 && v["Hot key percent"] <= 12,
  "One exclusive task per shard. A single key stays together. The busiest shard must carry at least the average or the largest key, whichever is higher.",
);
add(
  "stack",
  "CloudFormation",
  { Queues: [1, 1, 5] },
  (v) => [
    "Stack",
    ...Array.from({ length: v.Queues }, (_, i) => "Queue" + (i + 1)),
  ],
  "Declare two queues.",
  (v) => v.Queues === 2,
  "Only Resources containing AWS::SQS::Queue with simple logical IDs are modeled. This preview never deploys.",
);
add(
  "dns",
  "Route 53 Resolver",
  {
    "Private route": [1, 0, 1],
    "Suffix forwarded": [1, 0, 1],
    "Endpoint A": [1, 0, 1],
    "Endpoint B": [0, 0, 1],
    "Zone associated": [1, 0, 1],
  },
  (v) => [
    "Corporate DNS",
    !v["Suffix forwarded"]
      ? "No forwarding rule"
      : !v["Private route"]
        ? "No route"
        : !(v["Endpoint A"] || v["Endpoint B"])
          ? "Endpoint unavailable"
          : !v["Zone associated"]
            ? "Private record unavailable"
            : "Private IP returned",
  ],
  "Resolve the private name while endpoint A is down.",
  (v) => !v["Endpoint A"] && Object.values(v).reduce((a, b) => a + b) === 4,
  "An uncached query requires a matching rule, network reachability, a reachable endpoint and the private zone. Assume both DNS transports are allowed and no public record exists.",
);
add(
  "strategy",
  "AI pilot economics",
  {
    "Review minutes": [8, 0, 15],
    "Inference cents": [50, 0, 200],
    Cases: [500, 100, 1000],
  },
  (v) => [
    "Baseline $" + v.Cases * 5,
    "Review $" + v.Cases * v["Review minutes"] * 0.5,
    "Net savings $" +
      (
        v.Cases *
        (5 - v["Review minutes"] * 0.5 - v["Inference cents"] / 100)
      ).toFixed(2),
  ],
  "Save at least $1,000 on 500 cases with inference at 50 cents per case.",
  (v) =>
    v.Cases === 500 && v["Inference cents"] === 50 && v["Review minutes"] <= 5,
  "Fictional Dec 2026 example. Ten minutes per manual case at $0.50 per minute. Subtract review labor and inference. Quality and privacy checks are still required.",
);
add(
  "guard",
  "Tool authorization",
  {
    "Content accepted": [1, 0, 1],
    "Valid schema": [1, 0, 1],
    "Owner verified": [0, 0, 1],
    Confirmed: [0, 0, 1],
  },
  (v) => [
    "Tool request",
    Object.keys(v).find((x) => !v[x])
      ? "Stopped at " + Object.keys(v).find((x) => !v[x])
      : "Authorized action",
  ],
  "Pass all four independent checks.",
  (v) => Object.values(v).every(Boolean),
  "This application requires all four checks. The content filter and schema do not establish ownership.",
);
add(
  "etl",
  "AWS Glue replay",
  { Rows: [100, 10, 200], Repeated: [20, 0, 100], Merge: [0, 0, 1] },
  (v) => [
    "Input " + v.Rows,
    "Replayed " + Math.min(v.Rows, v.Repeated),
    "Output " + (v.Rows + (v.Merge ? 0 : Math.min(v.Rows, v.Repeated))),
  ],
  "Replay 50 rows from a batch of 100 without duplicates.",
  (v) => v.Rows === 100 && v.Repeated === 50 && !!v.Merge,
  "Replay count is bounded by input size. A merge updates by unique transaction ID. Append creates duplicates.",
);
add(
  "features",
  "Feature normalization",
  { Future: [100, 10, 200], "Include holdout": [1, 0, 1] },
  (v) => [
    "Training 10, 20, 30",
    "Holdout " + v.Future,
    "Fitted mean " + (v["Include holdout"] ? (60 + v.Future) / 4 : 20),
  ],
  "Keep the fitted mean at 20 with a future observation of 200.",
  (v) => !v["Include holdout"] && v.Future === 200,
  "Mean centering subtracts the training mean from each value. Future observations must not alter that mean.",
);
add(
  "runtime",
  "Lambda concurrency",
  {
    Requests: [120, 1, 250],
    Milliseconds: [250, 50, 1000],
    Reserved: [40, 1, 140],
  },
  (v) => {
    let n = Math.ceil((v.Requests * v.Milliseconds) / 1000);
    return [
      "API Gateway",
      n + " concurrent needed",
      n > v.Reserved ? "Throttling risk" : "Within reservation",
      v.Reserved > 70 ? "Connection risk" : "Within pool cap",
    ];
  },
  "Serve 120 requests/s at 500 ms with at most 70 database connections.",
  (v) =>
    v.Requests === 120 &&
    v.Milliseconds === 500 &&
    v.Reserved >= 60 &&
    v.Reserved <= 70,
  "Assume constant arrivals, one connection per invocation and no account-level contention. Round average concurrency up for planning.",
);
add(
  "logging",
  "Audit delivery",
  {
    "Write data events": [0, 0, 1],
    "Bucket selected": [1, 0, 1],
    "Archive permits delivery": [0, 0, 1],
  },
  (v) => [
    "DeleteObject",
    !v["Write data events"] || !v["Bucket selected"]
      ? "Event excluded"
      : v["Archive permits delivery"]
        ? "Archived"
        : "Delivery blocked",
  ],
  "Capture and archive a deletion event.",
  (v) => Object.values(v).every(Boolean),
  "A matching selector is required before delivery permissions matter. Assume a running trail and no other delivery failures.",
);
add(
  "recovery",
  "Disaster recovery",
  {
    "Copy interval": [30, 1, 120],
    Restore: [75, 0, 180],
    Detection: [10, 1, 60],
  },
  (v) => [
    "Worst data age " + v["Copy interval"] + " min",
    "Recovery " + (v.Restore + v.Detection + 10) + " min",
    v["Copy interval"] <= 15 ? "RPO met" : "RPO missed",
    v.Restore + v.Detection <= 50 ? "RTO met" : "RTO missed",
  ],
  "Meet a 15 minute RPO and 60 minute RTO.",
  (v) => v["Copy interval"] <= 15 && v.Restore + v.Detection <= 50,
  "Copies complete instantly at fixed intervals here. Detection, restore and ten minutes for cutover run in sequence.",
);
add(
  "migration",
  "Cutover rehearsal",
  {
    "Writes per minute": [80, 10, 120],
    "Replication per minute": [65, 10, 150],
    "Recovery tested": [0, 0, 1],
  },
  (v) => {
    let lag = Math.max(
      0,
      100 + (v["Writes per minute"] - v["Replication per minute"]) * 5,
    );
    return [
      "Source · 100 pending",
      "5 minutes later",
      lag + " left to copy",
      lag
        ? "Delay cutover"
        : !v["Recovery tested"]
          ? "Test rollback"
          : "Ready to freeze writes",
    ];
  },
  "Clear the backlog within five minutes at 80 writes per minute and verify recovery.",
  (v) =>
    v["Writes per minute"] === 80 &&
    v["Replication per minute"] >= 100 &&
    !!v["Recovery tested"],
  "Each minute, new writes add to the backlog and replication removes records. Even with zero lag, stop new writes and reconcile records before switching over.",
);
add(
  "compute",
  "EC2 capacity planning",
  { Demand: [400, 50, 800], Target: [90, 30, 100], Limit: [4, 1, 16] },
  (v) => {
    let needed = Math.ceil(v.Demand / v.Target),
      n = Math.min(v.Limit, needed);
    return [
      v.Demand + " req/s",
      needed + " requested",
      n + " launched",
      Math.ceil(v.Demand / n) + "% demand per host",
      v.Limit < needed ? "Limit reached" : "Target met",
    ];
  },
  "Serve 400 requests per second at a 65% target without hitting the limit.",
  (v) => v.Demand === 400 && v.Target === 65 && v.Limit >= 7,
  "One modeled instance serves 100 requests per second at full load. Divide total demand by the target rate per instance and round up. Above 100% demand, requests queue or fail.",
);
add(
  "region",
  "Placing regional subnets",
  {
    "Second subnet in zone B": [0, 0, 1],
    "Zone A offline": [0, 0, 1],
    "Regional outage": [0, 0, 1],
  },
  (v) => {
    let n = v["Regional outage"]
      ? 0
      : v["Zone A offline"]
        ? v["Second subnet in zone B"]
        : 2;
    return [
      "Regional VPC",
      v["Second subnet in zone B"] ? "A and B" : "Both in A",
      n + " reachable subnets",
      n ? "Connected" : "No path",
    ];
  },
  "Keep one subnet reachable when zone A fails.",
  (v) =>
    !!v["Second subnet in zone B"] &&
    !!v["Zone A offline"] &&
    !v["Regional outage"],
  "Each subnet belongs to one zone. A multi-zone deployment in one Region still depends on that Region. Assume each subnet has a healthy application target unless its zone fails.",
);
add(
  "help",
  "Support case triage",
  {
    "Checked AWS Health": [0, 0, 1],
    "Attached request ID": [0, 0, 1],
    "Included secret key": [1, 0, 1],
    "Documented impact": [0, 0, 1],
  },
  (v) => [
    "Service incident",
    v["Checked AWS Health"] ? "Events checked" : "Check for events",
    v["Included secret key"]
      ? "Remove credentials"
      : v["Attached request ID"] && v["Documented impact"]
        ? "Case ready"
        : "Evidence missing",
  ],
  "Prepare a private technical case with impact, a request ID and an event check. Remove sensitive data.",
  (v) =>
    Object.values(v).reduce((a, b) => a + b, 0) === 3 &&
    !v["Included secret key"],
  "Assume an eligible support plan. Request IDs help correlate events and impact helps establish severity. This preparation checklist never submits a case.",
);
add(
  "shared",
  "Who owns the control?",
  {
    "Customer patches guest": [0, 0, 1],
    "Customer manages data access": [0, 0, 1],
    "Customer patches hypervisor": [1, 0, 1],
  },
  (v) => [
    "EC2 guest",
    v["Customer patches guest"] ? "Guest covered" : "Guest patch gap",
    v["Customer manages data access"] ? "Data access assigned" : "Access gap",
    v["Customer patches hypervisor"]
      ? "Host owner incorrect"
      : "Provider maintains host",
  ],
  "Select only the customer responsibilities for a self-managed EC2 application.",
  (v) =>
    !!v["Customer patches guest"] &&
    !!v["Customer manages data access"] &&
    !v["Customer patches hypervisor"],
  "The customer maintains the guest OS and permissions on customer data. AWS maintains the physical infrastructure and hypervisor.",
);
add(
  "audit",
  "Tracing object reads",
  {
    "Management events": [1, 0, 1],
    "S3 read data events": [0, 0, 1],
    "Target bucket selected": [0, 0, 1],
  },
  (v) => [
    "Two API calls",
    v["Management events"] ? "Policy change logged" : "Missing policy change",
    v["S3 read data events"] && v["Target bucket selected"]
      ? "GetObject logged"
      : "Missing object read",
  ],
  "Record both a policy change and a read of the protected object on this trail.",
  (v) => Object.values(v).every(Boolean),
  "Management event selection covers the policy change. The object request needs the read data event class and a matching resource selector. Data events can incur charges on AWS.",
);
add(
  "detection",
  "Routing GuardDuty findings",
  {
    "Region enabled": [1, 0, 1],
    "Event pattern matches": [0, 0, 1],
    "Target authorized": [0, 0, 1],
    "Consumer running": [1, 0, 1],
  },
  (v) => [
    "Sample activity",
    !v["Region enabled"]
      ? "No detector"
      : !v["Event pattern matches"]
        ? "Finding unmatched"
        : !v["Target authorized"]
          ? "Delivery failed"
          : !v["Consumer running"]
            ? "Pending in queue"
            : "Responder received finding",
  ],
  "Deliver a finding through EventBridge to a queue and its response worker.",
  (v) => Object.values(v).every(Boolean),
  "Follow the chain from detection through rule matching and delivery permissions to consumption. This exercise assumes the sample generates a finding in an enabled Region.",
);
add(
  "lambda",
  "Retry-safe order writes",
  {
    Attempts: [3, 1, 8],
    "Stable order key": [0, 0, 1],
    "Conditional insert": [0, 0, 1],
  },
  (v) => [
    "One checkout",
    v.Attempts + " attempts",
    !v["Stable order key"]
      ? v.Attempts + " records"
      : !v["Conditional insert"]
        ? v.Attempts + " successful writes to one key"
        : "One successful insert",
  ],
  "Allow exactly one successful insert across three attempts without overwriting the record.",
  (v) =>
    v.Attempts === 3 && !!v["Stable order key"] && !!v["Conditional insert"],
  "All attempts must address the same key and reject writes when the item exists. Other side effects such as payment still require their own idempotency strategy.",
);
add(
  "business",
  "AI review workload",
  {
    Cases: [100, 20, 200],
    "Escalation percent": [30, 5, 100],
    Reviewers: [1, 1, 10],
  },
  (v) => {
    let n = Math.ceil((v.Cases * v["Escalation percent"]) / 100);
    return [
      v.Cases + " cases",
      n + " need review",
      v.Reviewers * 10 + " review slots",
      Math.max(0, n - v.Reviewers * 10) + " delayed",
    ];
  },
  "Process 100 cases with 30% escalation using the smallest team that avoids delays.",
  (v) => v.Cases === 100 && v["Escalation percent"] === 30 && v.Reviewers === 3,
  "Each reviewer handles ten escalations in this shift. Changing a threshold to reduce workload can also increase missed cases. Keep the required escalation rate fixed.",
);
add(
  "stream",
  "Kinesis hot partition",
  {
    Events: [1000, 100, 2000],
    Shards: [4, 1, 10],
    "Largest key percent": [70, 10, 100],
  },
  (v) => {
    let load = Math.max(
      Math.ceil(v.Events / v.Shards),
      Math.ceil((v.Events * v["Largest key percent"]) / 100),
    );
    return [
      v.Events + " events/s",
      v.Shards + " shards",
      "Busiest ≥ " + load + "/s",
      load > 250 ? "Over capacity" : "Fits if balanced",
    ];
  },
  "Keep the busiest shard at or below 250 records/s with 1,000 events/s and four shards assuming ideal distribution.",
  (v) => v.Events === 1000 && v.Shards === 4 && v["Largest key percent"] <= 25,
  "This example assumes a fictional capacity of 250 events per second. A single partition key stays together. Actual hash distribution, record sizes and service quotas also matter.",
);
add(
  "budget",
  "Forecast alerts",
  {
    Spend: [150, 10, 500],
    Day: [15, 1, 30],
    Budget: [200, 50, 800],
    "Send notification": [0, 0, 1],
  },
  (v) => {
    let forecast = (v.Spend / v.Day) * 30;
    return [
      "$" + v.Spend + " so far",
      "$" + forecast.toFixed(0) + " projected",
      forecast > v.Budget
        ? v["Send notification"]
          ? "Notification sent"
          : "No recipient"
        : "Within budget",
    ];
  },
  "Notify the owner about a projected overrun at day 15 with $150 spent and a $200 budget.",
  (v) =>
    v.Spend === 150 &&
    v.Day === 15 &&
    v.Budget === 200 &&
    !!v["Send notification"],
  "This illustrative forecast uses a constant daily spend over 30 days. AWS uses its own forecast model. Notifications do not cap resource usage.",
);
add(
  "economics",
  "Scheduling development servers",
  {
    Servers: [3, 1, 10],
    "Hours per day": [24, 1, 24],
    "Days per month": [30, 1, 30],
  },
  (v) => {
    let used = v.Servers * v["Hours per day"] * v["Days per month"];
    return [
      "Baseline " + 720 * v.Servers + " h",
      "Scheduled " + used + " h",
      "Save $" + ((720 * v.Servers - used) * 0.1).toFixed(2),
    ];
  },
  "Schedule three servers for eight hours on each of twenty workdays.",
  (v) =>
    v.Servers === 3 && v["Hours per day"] === 8 && v["Days per month"] === 20,
  "Fictional Dec 2026 compute rate of $0.10 per hour over a 30-day month. Persistent storage and commitment charges can continue after shutdown.",
);
