import { useState } from "react";
import { Flow } from "./Lab";
import { lessons } from "./course";
const tests = [
  {
    a: "Single AZ",
    b: "Multi-AZ",
    control: "Fail zone A",
    max: 1,
    topic: "availability",
    run: (n: number) => [
      n ? "No targets" : "Two targets",
      n ? "One healthy target" : "Two targets",
    ],
    why: "Both designs start with two targets. Only the split fleet has capacity outside A.",
  },
  {
    a: "Read replica",
    b: "Multi-AZ DB instance",
    control: "Fail the database writer",
    max: 1,
    topic: "database",
    run: (n: number) => [
      n ? "Reads only until promotion" : "Read scaling",
      n ? "Writes resume after failover" : "Standby ready",
    ],
    why: "A conventional asynchronous replica does not automatically assume the writer endpoint in this design. A synchronous standby provides managed failover.",
  },
  {
    a: "Direct processing",
    b: "SQS buffer",
    control: "One-second burst",
    max: 300,
    topic: "queue",
    run: (n: number) => [
      Math.max(n - 50, 0) + " rejected",
      Math.max(n - 50, 0) + " waiting",
    ],
    why: "The synchronous service rejects overflow beyond 50 tasks. The queue accepts the excess for later processing. This trades immediate delivery for resilience to bursts.",
  },
  {
    a: "Fixed EC2 pair",
    b: "Horizontal scaling",
    control: "Requests per second",
    max: 600,
    topic: "compute",
    run: (n: number) => [
      "2 servers · " + Math.max(0, n - 200) + " dropped/s",
      Math.max(1, Math.ceil(n / 80)) + " servers · 0 dropped/s",
    ],
    why: "Each server handles 100 requests per second. Scaling targets 80% CPU. These are steady-state outcomes after startup with enough capacity.",
  },
  {
    a: "On demand",
    b: "Committed",
    control: "Hours used",
    max: 730,
    topic: "cost",
    run: (n: number) => ["$" + (n * 0.1).toFixed(2), "$43.80"],
    why: "Illustrative December 2026 rates for one instance. At $0.10 per used hour versus $0.06 for each of 730 hours, both cost the same at 438 hours.",
  },
  {
    a: "Stateful security group",
    b: "Stateless network ACL",
    control: "Remove explicit reply rule",
    max: 1,
    topic: "network",
    run: (n: number) => ["Reply allowed", n ? "Reply denied" : "Reply allowed"],
    why: "Compare each filter independently for an established inbound connection. The security group tracks the response. This ACL needs an outbound match before its default deny.",
  },
];
export function Compare() {
  let [i, set] = useState(0),
    [value, change] = useState(0),
    t = tests[i],
    out = t.run(value);
  return (
    <section className="panel">
      <div className="row">
        <h2>Compare under the same conditions</h2>
        <select
          aria-label="Comparison"
          value={i}
          onChange={(e) => {
            set(+e.target.value);
            change(0);
          }}
        >
          {tests.map((x, j) => (
            <option key={j} value={j}>
              {x.a} vs. {x.b}
            </option>
          ))}
        </select>
      </div>
      <p>Illustrative simulation</p>
      <label>
        {t.control}{" "}
        {t.max === 1 ? (
          <input
            type="checkbox"
            checked={!!value}
            onChange={() => change(+!value)}
          />
        ) : (
          <>
            {value}
            <input
              type="range"
              min="0"
              max={t.max}
              value={value}
              onChange={(e) => change(+e.target.value)}
            />
          </>
        )}
      </label>
      <div className="cards">
        {[t.a, t.b].map((x, j) => (
          <Flow key={x} steps={[x, out[j]]} />
        ))}
      </div>
      <p>{t.why}</p>
      <details>
        <summary>Design implications</summary>
        {lessons[t.topic].limit}
      </details>
    </section>
  );
}
const terms: Record<string, string> = {
  API: "A defined way to request an operation from software. For example, an application can ask S3 to retrieve an object.",
  Region: "A geographic area where AWS operates multiple Availability Zones.",
  "Availability Zone":
    "One or more isolated data centers within a Region. Separate zones reduce shared failure risk.",
  Instance:
    "A virtual server. Its type defines a combination of resources such as memory and CPU.",
  "CPU utilization":
    "The share of available processor time in use over a measurement period.",
  Elasticity:
    "Adding resources when demand rises and giving them back when demand falls.",
  Latency:
    "The time between a request and its response. Distinguish it from the number of requests completed per second.",
  VPC: "A virtual private cloud. This logically isolated network defines address ranges, subnets and routes.",
  Subnet:
    "A range of addresses inside a VPC that belongs to one Availability Zone.",
  CIDR: "A compact way to describe a range of IP addresses. In IPv4, /24 leaves eight address bits, giving 256 addresses before reservations.",
  "IAM role":
    "An identity that an authorized principal can assume to obtain temporary AWS credentials.",
  "Load balancer":
    "A service that distributes requests to reachable, healthy destinations called targets.",
  Object:
    "Bytes and metadata stored under a key in a bucket. A key identifies the object within that bucket.",
  Inference:
    "Using an already trained model to make a prediction or generate a response.",
  Embedding:
    "A vector of numbers representing an input. Similarity between vectors can help find related content.",
  RPO: "Recovery point objective. The maximum acceptable age of data recovered after a disruption.",
  RTO: "Recovery time objective. The time available to restore a disrupted service.",
  DNS: "The Domain Name System maps names to records such as IP addresses. Resolvers can cache answers for a defined time.",
  Idempotency:
    "Repeating an operation has the same intended effect as performing it once. This matters when a caller retries a timed-out request.",
};
export function Glossary() {
  let [q, set] = useState("");
  return (
    <details>
      <summary>Search glossary</summary>
      <input
        aria-label="Search glossary"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {Object.entries(terms)
        .filter(([k, v]) => (k + v).toLowerCase().includes(q.toLowerCase()))
        .map(([k, v]) => (
          <details key={k}>
            <summary>{k}</summary>
            {v}
          </details>
        ))}
    </details>
  );
}
