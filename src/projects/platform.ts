import {
  type Project,
  check as test,
  number as num,
  choice as pick,
  toggle as on,
  node,
  usd,
} from "./engine.ts";
export const launch: Project = {
  id: "launch",
  title: "Keep checkout online",
  brief:
    "A ticket sale starts in six minutes. Build a load-balanced fleet, absorb the rush and survive the loss of a zone.",
  level: "Intermediate",
  minutes: 25,
  models: ["cloud", "compute", "availability", "region"],
  docs: "https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html",
  scenario:
    "Replay one-minute samples. A healthy instance handles 100 requests/s at full utilization. Target tracking uses the previous minute of demand. New capacity arrives one interval later. The fault lasts two minutes before replacement. Instance cost is an illustrative $0.10/hour. Load balancer charges are excluded.",
  nodes: [
    node(
      "Public listener",
      "ALB",
      "The load balancer terminates HTTPS and forwards to healthy targets.",
      pick(
        "listener",
        "Forward HTTPS to",
        ["No target", "orders-v1", "checkout-v2"],
        "The release manifest names checkout-v2.",
      ),
      pick(
        "health",
        "Health check path",
        ["/", "/health", "/checkout"],
        "GET / returns 302, /health returns 200, /checkout requires login. The matcher expects 200.",
      ),
    ),
    node(
      "Launch template",
      "EC2",
      "The application image serves HTTP on port 8080. Only the load balancer should reach it.",
      pick("port", "Inbound from ALB", ["443", "80", "8080"]),
      pick(
        "zones",
        "Subnets",
        ["Zone A only", "Zone B only", "Zones A + B"],
        "The ALB spans both zones. EC2 placement follows this selection.",
      ),
    ),
    node(
      "Scaling group",
      "ASG",
      "Adjust the pre-warmed fleet and its ceiling. A higher floor costs more every quiet minute.",
      num("min", "Minimum instances", 1, 14, 2),
      num("max", "Maximum instances", 2, 20, 4),
      num(
        "target",
        "Target utilization (%)",
        40,
        90,
        80,
        "Required instances = previous requests/s divided by target, rounded up.",
      ),
    ),
    node(
      "Operations",
      "Alarm",
      "Publish an alert to the on-call topic when utilization reaches the threshold.",
      num("threshold", "CPU alarm (%)", 50, 100, 95),
      pick("notify", "Alarm destination", [
        "No action",
        "Finance email",
        "On-call SNS",
      ]),
    ),
  ],
  steps: [
    [
      "Route requests",
      "Reach checkout-v2 through HTTPS. Get a healthy target and serve the opening 100 requests/s.",
      "Check the ALB destination, its 200 response path and the port on the EC2 side.",
      "The public listener and backend can use different ports. A healthy process behind an incorrect health check still receives no traffic.",
    ],
    [
      "Absorb the sale",
      "Pass the normal sale replay with zero dropped requests and at most 85% utilization. Keep the floor at five or fewer instances.",
      "The rise from 320 to 480 requests/s needs six ready instances. Scale earlier by lowering the target, then check the ceiling.",
      "Scaling reacts to measured load. A warm floor absorbs early spikes while the fleet catches up.",
    ],
    [
      "Lose a zone",
      "Zone A goes down at minute six. Keep serving every request and stay at or below 90% load, even before replacements arrive.",
      "Split the fleet. At 480 requests/s, six survivors need twelve instances before the loss. Zone A holds the odd extra instance.",
      "Capacity in another zone matters only if the survivors can carry the traffic. Compare the healthy count with the previous test.",
    ],
    [
      "Prove the operating plan",
      "Route the incident alert to on-call. Fire during the outage and stay quiet during normal service. Keep the maximum fleet cost at or below $1.30/hour.",
      "Compare normal and outage peaks. The threshold must be above the normal peak and no higher than the fault peak. A group of 13 still has only six survivors.",
      "The maximum bounds exposure. The floor, target and response delay determine day-to-day behavior. The alarm should distinguish a real incident from healthy demand.",
    ],
  ],
  run(v, stage) {
    const ok = v.listener === 2 && v.health === 1 && v.port === 2,
      valid = v.min <= v.max;
    const load = [100, 160, 240, 320, 480, 480, 480, 300, 150, 100];
    function simulate(fault: boolean) {
      return load.map((d, i) => {
        const size = Math.min(
          v.max,
          Math.max(v.min, Math.ceil((load[i - 1] || load[0]) / v.target)),
        );
        const healthy =
          !ok || !valid
            ? 0
            : fault && (i === 5 || i === 6)
              ? v.zones === 2
                ? Math.floor(size / 2)
                : v.zones
                  ? size
                  : 0
              : size;
        return {
          size,
          healthy,
          lost: Math.max(0, d - healthy * 100),
          cpu: healthy ? Math.min(100, Math.ceil(d / healthy)) : 0,
        };
      });
    }
    const normal = simulate(false),
      fail = simulate(true),
      a = stage === 0 ? normal.slice(0, 1) : stage === 1 ? normal : fail;
    const peak = (s: typeof normal) => Math.max(...s.map((r) => r.cpu)),
      lost = (s: typeof normal) => s.reduce((sum, r) => sum + r.lost * 60, 0);
    const high = peak(normal),
      incident = peak(fail),
      alarmed = fail.slice(5, 7).some((r) => r.cpu >= v.threshold);
    return {
      fleet: a.map((r, i) => ({
        ...r,
        demand: load[i],
        offline: stage > 1 && (i === 5 || i === 6),
      })),
      metrics: [
        ["Dropped requests", lost(a).toLocaleString("en-US")],
        ["Peak CPU", peak(a) + "%"],
        ["Peak fleet", Math.max(...a.map((r) => r.size)) + " EC2"],
        ["Ceiling / hr", usd(v.max * 0.1)],
      ],
      plot: {
        label: "CPU utilization (%)",
        series: a.map((r) => r.cpu),
        ticks: a.map((_, i) => "m" + (i + 1)),
      },
      events: [
        v.listener === 2
          ? "HTTPS → checkout-v2"
          : v.listener
            ? "HTTPS → orders-v1 · wrong service"
            : "HTTPS listener · no destination",
        v.port === 2
          ? v.health === 1
            ? "GET /health → HTTP 200"
            : v.health === 2
              ? "GET /checkout → HTTP 401"
              : "GET / → HTTP 302"
          : "Backend connection timed out",
        ...a.map(
          (r, i) =>
            "m" +
            (i + 1) +
            (stage > 1 && (i === 5 || i === 6) ? " AZ-A DOWN" : "") +
            " · " +
            load[i] +
            " req/s · " +
            r.healthy +
            "/" +
            r.size +
            " healthy · " +
            r.cpu +
            "% CPU · " +
            r.lost +
            " lost/s" +
            (v.notify === 2 && r.cpu >= v.threshold ? " · PAGE" : ""),
        ),
      ],
      checks: [
        [
          test(
            "Forward to checkout-v2",
            v.listener === 2,
            ["No route", "orders-v1", "checkout-v2"][v.listener],
            0,
          ),
          test(
            "Match HTTP 200",
            v.health === 1,
            ["302 redirect", "200 OK", "401 unauthorized"][v.health],
            0,
          ),
          test(
            "Reach the backend",
            v.port === 2,
            v.port === 2 ? "Port 8080" : "Port mismatch",
            1,
          ),
          test(
            "Valid fleet range",
            valid,
            v.min + "–" + v.max + " instances",
            2,
          ),
        ],
        [
          test(
            "No loss under normal load",
            !lost(normal),
            lost(normal) + " dropped",
            2,
          ),
          test("Normal peak ≤ 85%", high <= 85 && ok, high + "% peak", 2),
          test("Floor ≤ 5", v.min <= 5, v.min + " minimum", 2),
        ],
        [
          test(
            "Independent zone placement",
            v.zones === 2,
            v.zones === 2 ? "Two zones" : "Single zone",
            1,
          ),
          test("No incident loss", !lost(fail), lost(fail) + " dropped", 2),
          test(
            "Outage peak ≤ 90%",
            incident <= 90 && ok,
            incident + "% peak",
            2,
          ),
        ],
        [
          test(
            "Alert on-call during outage",
            v.notify === 2 && alarmed,
            v.notify !== 2
              ? "No on-call route"
              : alarmed
                ? "Page sent"
                : "Threshold not reached",
            3,
          ),
          test(
            "No false alarms",
            high < v.threshold,
            high + "% normal peak",
            3,
          ),
          test(
            "Limit idle risk",
            v.max <= 13,
            usd(v.max * 0.1) + "/hr ceiling",
            2,
          ),
        ],
      ],
    };
  },
};
export const network: Project = {
  id: "network",
  title: "Restore a private application",
  brief:
    "Repair a broken HTTPS path through a VPC. Keep the app private and provide a separate path for outbound updates.",
  level: "Intermediate",
  minutes: 22,
  models: ["network"],
  docs: "https://docs.aws.amazon.com/vpc/latest/userguide/infrastructure-security.html",
  scenario:
    "IPv4 model with an attached internet gateway, an internet-facing ALB in public subnets and an app in a separate subnet. The client uses HTTPS. The ALB opens its own connection to the app on 8080. Each test checks an independent layer. NAT gateways are assumed available in public subnets.",
  nodes: [
    node(
      "Public subnets",
      "VPC",
      "The public route table serves two load balancer subnets. Its local VPC route is implicit.",
      pick("entry", "0.0.0.0/0 target", [
        "Local routes only",
        "Internet gateway",
        "NAT gateway",
      ]),
      pick(
        "listener",
        "ALB listener",
        ["HTTP :80", "HTTPS :443"],
        "A valid certificate is provided.",
      ),
    ),
    node(
      "App subnet",
      "Route",
      "Keep the app off the public internet. The local route covers traffic from the load balancer.",
      pick(
        "subnet",
        "App subnet",
        ["10.0.1.0/24", "10.0.10.0/24", "10.1.0.0/24"],
        "VPC 10.0.0.0/16. Public subnets already occupy 10.0.1.0/24 and 10.0.2.0/24.",
      ),
      on("ip", "Assign public IPv4", "", 1),
      pick("route", "App default route", [
        "Local routes only",
        "Internet gateway",
        "Public NAT gateway",
      ]),
    ),
    node(
      "Traffic filters",
      "Network",
      "An app security group tracks return traffic. The app subnet ACL is stateless and must allow replies independently.",
      pick("source", "Allow app TCP 8080 from", [
        "No source",
        "All IPv4",
        "ALB security group",
      ]),
      on("acl", "ACL inbound 8080 from ALB subnets"),
      on("reply", "ACL outbound 1024–65535 to ALB subnets"),
    ),
    node(
      "Patch service",
      "Egress",
      "The update mirror uses HTTPS. The ACL must also admit returning packets to client ports.",
      pick("out", "SG egress", ["None", "TCP 443", "All traffic"]),
      on("aclOut", "ACL outbound HTTPS to mirror"),
      on("aclIn", "ACL inbound ephemeral replies from mirror"),
    ),
  ],
  steps: [
    [
      "Bring up ingress",
      "Route public IPv4 traffic to the internet-facing load balancer and terminate TLS.",
      "Only one gateway accepts unsolicited public ingress. The listener needs the supplied certificate.",
      "A default route to the internet gateway makes a subnet public. TLS termination belongs at the HTTPS listener.",
    ],
    [
      "Isolate the app",
      "Select a non-overlapping subnet inside the VPC. Remove public addressing and any direct internet gateway route.",
      "Compare the first two octets with the /16 range and the third octet with the public subnets.",
      "The internal leg uses private addresses. It does not need a public address on the instance.",
    ],
    [
      "Trace a request",
      "Allow only the ALB to reach TCP 8080 and make the stateless ACL work in both directions.",
      "The ALB initiates a second connection. Return packets target the ephemeral port used by that connection.",
      "Stateful security groups track responses. Stateless network ACLs check each packet independently.",
    ],
    [
      "Patch without exposure",
      "Reach an external HTTPS mirror using the public NAT gateway. Restrict security group egress to the required port and handle replies.",
      "Use the app route table, then check both ACL directions and the egress group. Leave inbound app rules narrow.",
      "NAT supports outbound connections from private IPv4 addresses. It does not create a public listener on the instance.",
    ],
  ],
  run(v, stage) {
    const paths = [
      ["Public route", v.entry === 1, 0],
      ["TLS handshake", v.listener === 1, 0],
      ["Free private CIDR", v.subnet === 1, 1],
      ["No public IP", !v.ip, 1],
      ["No direct IGW", v.route !== 1, 1],
      ["Only ALB source", v.source === 2, 2],
      ["Inbound app packet", v.acl, 2],
      ["Reply to ALB", v.reply, 2],
      ["NAT route", v.route === 2, 1],
      ["HTTPS only", v.out === 1, 3],
      ["Patch outbound", v.aclOut, 3],
      ["Mirror reply", v.aclIn, 3],
    ] as const;
    const checks = paths.map(([k, x, n]) =>
        test(k, x, x ? "Pass" : "Review rule", n),
      ),
      a = [
        checks.slice(0, 2),
        checks.slice(2, 5),
        checks.slice(5, 8),
        checks.slice(8),
      ];
    const active = a.slice(0, stage + 1).flat(),
      first = active.find((c) => !c[1]);
    const can = (n: number) => checks.slice(0, n).every((c) => c[1]);
    return {
      checks: a,
      metrics: [
        ["TLS", can(2) ? "Ready" : "Blocked"],
        ["App path", can(8) ? "HTTP 200" : "Incomplete"],
        ["Updates", can(12) ? "Online" : "Offline"],
        ["Public app IP", v.ip ? "Assigned" : "None"],
      ],
      events: [
        ...active.map((c) => c[0] + " · " + c[2]),
        first
          ? "First failed policy check · " + first[0]
          : "All required checks passed",
      ],
      plot: {
        label: "Independent policy checks passed per layer",
        ticks: ["TLS", "Subnet", "App", "Mirror"],
        series: a.map((s) => s.filter((c) => c[1]).length),
      },
    };
  },
};
export const orders: Project = {
  id: "orders",
  title: "Drain the order backlog",
  brief:
    "Connect an SQS queue to Lambda and DynamoDB. Keep up with a flash sale, isolate a bad message and safely replay duplicate orders.",
  level: "Advanced",
  minutes: 25,
  models: ["queue", "lambda", "runtime"],
  docs: "https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html",
  scenario:
    "The replay models a standard queue and steady workers. Each batch runs for two seconds. A full 60-second interval has 30 batches per worker. The queue starts empty. The retry test injects one invalid record into one full batch and delivers 20 order IDs twice. Ignore polling ramp, storage latency and costs.",
  nodes: [
    node(
      "Order intake",
      "SQS",
      "Messages remain hidden while the worker runs. A redrive policy limits repeated failures.",
      num("visibility", "Visibility timeout (s)", 1, 180, 10),
      pick("dlq", "Dead-letter target", ["None", "returns-dlq", "orders-dlq"]),
      num("attempts", "Max receives", 1, 10, 8),
    ),
    node(
      "Event mapping",
      "Trigger",
      "Connect the queue and limit the records delivered to one invocation.",
      pick("source", "Source", ["Disconnected", "orders", "refunds"]),
      num("batch", "Batch size", 1, 10, 2),
      on("partial", "Report individual batch failures"),
    ),
    node(
      "Order handler",
      "Lambda",
      "Each worker handles one batch at a time. The table accepts up to 60 writes/s.",
      num("timeout", "Timeout (s)", 1, 20, 5),
      num("workers", "Concurrent workers", 1, 20, 3),
      on("report", "Return failed message IDs"),
    ),
    node(
      "Order ledger",
      "DynamoDB",
      "Choose the key and condition for inserting each order.",
      pick("key", "Partition key", ["Request UUID", "Order ID", "Customer ID"]),
      pick("condition", "Write rule", ["Overwrite", "Only if key absent"]),
    ),
  ],
  steps: [
    [
      "Wire the trigger",
      "Consume orders. Allow a two-second invocation with one second of margin and set visibility to at least six function timeouts.",
      "Choose the orders event source. If timeout is five seconds, hide messages for at least thirty.",
      "A too-short visibility interval can expose work while it is still being processed. The sixfold margin follows Lambda guidance for this zero-window example.",
    ],
    [
      "Drain the backlog",
      "Process the six-minute burst with no backlog after minute six. Use batches of at least four and stay within 60 table writes/s.",
      "Multiply batch size by workers, then divide by two. The peak can exceed throughput if the quieter minutes clear the backlog.",
      "Queue depth represents deferred work. Adding workers can make the downstream table the new bottleneck.",
    ],
    [
      "Contain a bad record",
      "Quarantine a malformed order after five attempts. Keep healthy records from being retried with it.",
      "Configure the orders dead-letter queue. Both the handler and event source must support partial failures.",
      "Partial responses narrow retries to failed records. The DLQ holds repeatedly failing work for inspection.",
    ],
    [
      "Replay duplicates",
      "Protect the ledger from 20 duplicate deliveries. Keep one immutable entry for every unique order.",
      "A request UUID changes on retry. A customer can have several orders. Protect the stable key with a conditional insert.",
      "At-least-once delivery can repeat successful side effects. Use the business identifier and a conditional write, then handle duplicates as already processed.",
    ],
  ],
  run(v) {
    const connected =
        v.source === 1 && v.timeout >= 2 && v.visibility >= v.timeout,
      rate = connected ? (v.batch * v.workers) / 2 : 0;
    let left = 0;
    const series = [800, 2700, 5400, 4800, 1200, 900].map(
      (n) => (left = Math.max(0, left + n - Math.min(60, rate) * 60)),
    );
    const retry = v.partial && v.report ? 0 : (v.batch - 1) * (v.attempts - 1);
    const badKey =
      v.key === 0
        ? "20 extra entries"
        : v.key === 2
          ? "Orders collide"
          : v.condition
            ? "20 duplicates skipped"
            : "20 overwrites";
    return {
      metrics: [
        ["Handler rate", rate + "/s"],
        ["Backlog", left + " orders"],
        ["Good retries", String(retry)],
        ["DLQ", v.dlq === 2 ? "orders" : "Unbound"],
      ],
      plot: {
        label: "Queued orders at minute end",
        series,
        ticks: series.map((_, i) => "m" + (i + 1)),
      },
      events: [
        connected ? "Worker subscribed to orders" : "Consumer unavailable",
        ...series.map((x, i) => "m" + (i + 1) + " · " + x + " orders waiting"),
        "Poison test · " + retry + " unnecessary good-record retries",
        "Ledger replay · " + badKey,
      ],
      checks: [
        [
          test(
            "Read orders",
            v.source === 1,
            connected ? "Connected" : "Check mapping and timeouts",
            1,
          ),
          test(
            "Execution headroom",
            v.timeout >= 3,
            v.timeout + "s timeout",
            2,
          ),
          test(
            "Visibility ≥ 6 × timeout",
            v.visibility >= v.timeout * 6,
            v.visibility + "s / " + v.timeout * 6 + "s required",
            0,
          ),
        ],
        [
          test("Batch ≥ 4", v.batch >= 4, v.batch + " records", 1),
          test("Empty at minute six", !left, left + " queued", 2),
          test(
            "Table limit respected",
            rate <= 60,
            rate + " offered writes/s",
            2,
          ),
        ],
        [
          test(
            "Quarantine invalid orders",
            v.dlq === 2 && v.attempts === 5,
            "Target " +
              ["none", "returns", "orders"][v.dlq] +
              " after " +
              v.attempts,
            0,
          ),
          test(
            "Return IDs",
            v.report,
            v.report ? "Per record" : "Whole batch",
            2,
          ),
          test("Handle failed IDs", v.partial, retry + " excess retries", 1),
        ],
        [
          test("Stable order key", v.key === 1, badKey, 3),
          test(
            "Reject overwrites",
            v.condition,
            v.condition ? "Conditional" : "Unconditional",
            3,
          ),
        ],
      ],
    };
  },
};
export const delivery: Project = {
  id: "delivery",
  title: "Rescue a global storefront",
  minutes: 22,
  level: "Advanced",
  models: ["edge", "dns"],
  docs: "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/high_availability_origin_failover.html",
  brief:
    "Configure a storefront distribution, preserve translated pages, reduce origin traffic and rehearse failover to a backup origin.",
  scenario:
    "One edge location receives one GET per second for 120 seconds. English and French requests alternate. Every request has a different campaign ID. The cache starts empty, responses use the configured TTL and the primary returns 503 from second 60. The backup has identical content. Error caching, retries and propagation delays are omitted.",
  nodes: [
    node(
      "Storefront DNS",
      "Route 53",
      "Point shop.example.test at the distribution. Its certificate and alternate name must cover the storefront.",
      pick("alias", "Alias target", [
        "Old load balancer",
        "CloudFront distribution",
      ]),
      pick("certificate", "Certificate name", [
        "origin.example.test",
        "shop.example.test",
      ]),
    ),
    node(
      "Cache policy",
      "CloudFront",
      "Responses vary by the lang query parameter. The campaign query parameter is used for analytics only.",
      pick("key", "Query strings in cache key", ["None", "All", "lang only"]),
      num(
        "ttl",
        "Object TTL (seconds)",
        0,
        120,
        5,
        "The content team publishes price changes once per minute.",
      ),
    ),
    node(
      "Origin group",
      "Origins",
      "The primary origin responds normally for the first minute. A second Region hosts a synchronized copy.",
      pick("secondary", "Secondary origin", [
        "None",
        "Same primary host",
        "Backup Region",
      ]),
      on("fail", "Fail over on HTTP 503"),
    ),
    node(
      "Checkout path",
      "Behavior",
      "Checkout responses contain per-user data. Use a dedicated uncached behavior for this path.",
      pick("pattern", "Path pattern", [
        "/products/*",
        "/checkout/*",
        "/static/*",
      ]),
      pick("cache", "Checkout caching", ["Use default policy", "Disabled"]),
      on("forward", "Forward session cookie"),
    ),
  ],
  steps: [
    [
      "Publish distribution",
      "Resolve the store name through CloudFront with a matching certificate.",
      "Check the alias and select the viewer hostname.",
      "Viewer TLS validates the public name even when the origin uses a different hostname.",
    ],
    [
      "Cut origin traffic",
      "Serve both languages correctly. Keep prices fresh within 60 seconds and require no more than six fetches in the healthy two-minute test.",
      "Use lang without the unique campaign parameter. Compare the TTL with the refresh interval.",
      "A missing variation serves the wrong response. Excessive variation creates a different key for every request.",
    ],
    [
      "Fail the primary",
      "Handle every catalog GET during the primary outage. Use a distinct secondary origin and trigger failover for the observed status.",
      "A cached response hides the fault until a miss. Check the status code and the origin group.",
      "On a qualifying miss CloudFront can try the secondary. A later miss can try the primary again.",
    ],
    [
      "Protect checkout",
      "Preserve customer sessions on /checkout/* without caching personalized responses.",
      "Match the exact path prefix. Set caching and cookie forwarding separately.",
      "Choose different behaviors for static catalog data and personalized endpoints. A catalog failover test says nothing about write operations.",
    ],
  ],
  run(v, stage) {
    const ready = v.alias && v.certificate,
      backup = v.secondary === 2 && v.fail;
    function replay(fault: boolean) {
      const cache = new Map<string, { expires: number; lang: string }>();
      let wrong = 0,
        misses = 0,
        lost = 0,
        secondary = 0;
      const hits = Array<number>(8).fill(0);
      for (let i = 0; i < 120; i++) {
        const lang = i % 2 ? "fr" : "en",
          k = v.key === 0 ? "all" : v.key === 1 ? String(i) : lang,
          item = cache.get(k);
        if (item && item.expires > i) {
          if (item.lang !== lang) wrong++;
          hits[Math.floor(i / 15)]++;
          continue;
        }
        misses++;
        if (fault && i >= 60) {
          if (!backup) {
            lost++;
            continue;
          }
          secondary++;
        }
        cache.set(k, { expires: i + v.ttl, lang });
      }
      return { wrong, misses, lost, secondary, hits };
    }
    const healthy = replay(false),
      fault = replay(true),
      r = stage >= 2 ? fault : healthy;
    return {
      metrics: [
        ["Viewer", ready ? "TLS ready" : "Mismatch"],
        ["Cache misses", String(r.misses)],
        ["Wrong language", String(r.wrong)],
        ["503 errors", String(r.lost)],
      ],
      plot: {
        label: "Cache hits per 15 seconds",
        ticks: r.hits.map((_, i) => (i + 1) * 15 + "s"),
        series: r.hits,
      },
      events: [
        "Viewer · " + (ready ? "HTTPS ready" : "DNS or TLS failed"),
        "Independent origin replay · " + r.misses + " misses",
        stage >= 2
          ? "Primary down at 60s · " + r.secondary + " backup responses"
          : "Primary healthy throughout test",
        "Checkout · " +
          (v.pattern === 1 && v.cache ? "uncached" : "default caching"),
      ],
      checks: [
        [
          test(
            "Distribution alias",
            v.alias,
            v.alias ? "Published" : "Legacy endpoint",
            0,
          ),
          test(
            "Viewer certificate",
            v.certificate,
            v.certificate ? "Valid" : "Wrong host",
            0,
          ),
        ],
        [
          test(
            "Correct variation",
            !healthy.wrong && v.key === 2,
            healthy.wrong + " incorrect responses",
            1,
          ),
          test("TTL ≤ 60s", v.ttl <= 60, v.ttl + "s", 1),
          test(
            "At most 6 fetches",
            healthy.misses <= 6,
            healthy.misses + " fetches",
            1,
          ),
        ],
        [
          test(
            "Independent origin",
            v.secondary === 2,
            v.secondary === 2 ? "Backup ready" : "No independent target",
            2,
          ),
          test(
            "Zero failed GETs",
            !fault.lost && fault.secondary > 0,
            fault.lost + " failed · " + fault.secondary + " recovered",
            2,
          ),
        ],
        [
          test(
            "Uncached checkout path",
            v.pattern === 1 && v.cache,
            v.pattern === 1 && v.cache ? "Private" : "Review behavior",
            3,
          ),
          test(
            "Session retained",
            v.forward,
            v.forward ? "Forwarded" : "Dropped",
            3,
          ),
        ],
      ],
    };
  },
};
