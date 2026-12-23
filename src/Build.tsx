import { useState } from "react";
import { Flow } from "./Lab";
import type { Props } from "./data";
import { lessons } from "./course";
const names = Array.from(
  new Set(
    Object.values(lessons)
      .map((l) => l.service)
      .concat([
        "API Gateway",
        "DynamoDB",
        "Subnet",
        "SNS",
        "EFS",
        "NAT",
        "EBS",
        "EventBridge",
      ]),
  ),
);
export function Build({ p, save }: Props) {
  let a = p.graph,
    [id, pick] = useState(0),
    [link, connect] = useState(false),
    [traffic, set] = useState(100),
    [failure, fail] = useState("None"),
    [challenge, choose] = useState("Resilient web"),
    [running, run] = useState(false),
    [more, show] = useState(false);
  let node = a.find((n) => n.id === id);
  function update(graph: typeof a) {
    save({ graph });
    run(false);
  }
  function patch(v: Partial<(typeof a)[number]>) {
    update(a.map((n) => (n.id === id ? { ...n, ...v } : n)));
  }
  function add(
    name: string,
    x = 16 + (a.length % 3) * 33,
    y = 12 + ((a.length % 12) / 3) * 21,
  ) {
    let key = Date.now();
    update([
      ...a,
      { name, x, y, zone: "A", id: key, capacity: 100, links: [] },
    ]);
    pick(key);
    connect(false);
  }
  let paths: Record<string, string[][]> = {
    "Resilient web": [["ELB"], ["EC2", "Lambda"]],
    "Serverless API": [["API Gateway"], ["Lambda"], ["DynamoDB", "RDS"]],
    "Buffered pipeline": [
      ["SQS", "Kinesis"],
      ["Lambda", "EC2"],
      ["S3", "DynamoDB"],
    ],
    "Static website": [["CloudFront"], ["S3"]],
  };
  let target = paths[challenge];
  function routes(i: number, prev?: (typeof a)[number]): (typeof a)[] {
    return a
      .filter(
        (n) =>
          target[i].includes(n.name) && (!prev || prev.links.includes(n.id)),
      )
      .flatMap((n) =>
        i === target.length - 1
          ? [[n]]
          : routes(i + 1, n).map((r) => [n, ...r]),
      );
  }
  let pathsFound = routes(0),
    live = pathsFound.filter((r) =>
      r.every(
        (n) => n.zone !== failure || !["EC2", "RDS", "Subnet"].includes(n.name),
      ),
    ),
    passed =
      pathsFound.length > 0 &&
      (challenge !== "Resilient web" ||
        pathsFound.some((r) => r[1].name === "Lambda") ||
        new Set(pathsFound.map((r) => r[1].zone)).size > 1);
  let cap = live.length
    ? Math.min(
        ...target.map((_, i) =>
          a
            .filter((n) => live.some((r) => r[i] === n))
            .reduce((sum, n) => sum + n.capacity, 0),
        ),
      )
    : 0;
  return (
    <div className="panel">
      <div className="row">
        <select
          aria-label="Challenge"
          value={challenge}
          onChange={(e) => {
            choose(e.target.value);
            run(false);
          }}
        >
          {Object.keys(paths).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <b>
          Illustrative monthly cost · $
          {a.reduce((s, n) => s + n.capacity * 0.1, 0).toFixed(2)}
        </b>
      </div>
      <Flow steps={target.map((x) => x.join(" or "))} />
      <p>
        Drag or click to add a service. Select a source, choose Connect, then
        select a destination.{" "}
        {challenge === "Resilient web"
          ? "Use EC2 in both zones or a regional Lambda target."
          : ""}
      </p>
      <div className="palettebar">
        {[...new Set([...target.flat(), ...(more ? names : [])])].map((n) => (
          <button
            key={n}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", n)}
            onClick={() => add(n)}
          >
            {n}
          </button>
        ))}
        <button className="link" onClick={() => show(!more)}>
          {more ? "Fewer services" : "+ More services"}
        </button>
      </div>
      <div
        className="canvas"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          let k = e.dataTransfer.getData("text/plain"),
            r = e.currentTarget.getBoundingClientRect(),
            x = Math.max(
              15,
              Math.min(85, (100 * (e.clientX - r.left)) / r.width),
            ),
            y = Math.max(
              8,
              Math.min(92, (100 * (e.clientY - r.top)) / r.height),
            );
          if (names.includes(k)) add(k, x, y);
          else update(a.map((n) => (n.id === +k ? { ...n, x, y } : n)));
        }}
      >
        {!a.length && (
          <div className="emptycanvas">Add {target[0][0]} to begin</div>
        )}
        <svg>
          {a.map((n) =>
            n.links.map((k) => {
              let b = a.find((m) => m.id === k)!;
              return (
                <line
                  key={n.id + "-" + k}
                  x1={n.x + "%"}
                  y1={n.y + "%"}
                  x2={b.x + "%"}
                  y2={b.y + "%"}
                  stroke={
                    running && live.some((r) => r.includes(n) && r.includes(b))
                      ? "#12ae88"
                      : "#6996ed"
                  }
                  strokeWidth="3"
                  className={running ? "moving" : ""}
                />
              );
            }),
          )}
        </svg>
        {a.map((n) => (
          <button
            key={n.id}
            draggable
            onDragStart={(e) =>
              e.dataTransfer.setData("text/plain", String(n.id))
            }
            style={{ left: n.x + "%", top: n.y + "%" }}
            className={"node " + (id === n.id ? "active" : "")}
            onClick={() => {
              if (link && node && id !== n.id) {
                patch({ links: [...new Set([...node.links, n.id])] });
                connect(false);
              } else pick(n.id);
            }}
          >
            {n.name} {["EC2", "RDS", "Subnet"].includes(n.name) && n.zone}
          </button>
        ))}
      </div>
      {node && (
        <div className="row">
          <strong>{node.name}</strong>
          {["EC2", "RDS", "Subnet"].includes(node.name) && (
            <select
              aria-label="Zone"
              value={node.zone}
              onChange={(e) => patch({ zone: e.target.value })}
            >
              <option>A</option>
              <option>B</option>
            </select>
          )}
          <label>
            Capacity {node.capacity}/s
            <input
              type="range"
              min="10"
              max="500"
              value={node.capacity}
              onChange={(e) => patch({ capacity: +e.target.value })}
            />
          </label>
          <button className="primary" onClick={() => connect(!link)}>
            {link ? "Cancel connection" : "Connect"}
          </button>
          <button
            onClick={() => {
              update(
                a
                  .filter((n) => n.id !== id)
                  .map((n) => ({
                    ...n,
                    links: n.links.filter((k) => k !== id),
                  })),
              );
              connect(false);
            }}
          >
            Remove
          </button>
        </div>
      )}
      {node?.links.map((k) => (
        <button
          key={k}
          onClick={() => patch({ links: node.links.filter((x) => x !== k) })}
        >
          Disconnect → {a.find((m) => m.id === k)?.name}
        </button>
      ))}
      <div className="controls">
        <label>
          Requests/s · {traffic}
          <input
            type="range"
            max="500"
            value={traffic}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          Zone outage{" "}
          <select value={failure} onChange={(e) => fail(e.target.value)}>
            <option>None</option>
            <option>A</option>
            <option>B</option>
          </select>
        </label>
        <button className="primary" onClick={() => run(true)}>
          Run traffic
        </button>
      </div>
      {running && (
        <>
          <h3>
            {passed
              ? "Pattern matched"
              : "Check connections and zone requirements"}{" "}
            · {Math.min(cap, traffic)} of {traffic}/s served at most
          </h3>
          {live.map((r, i) => (
            <Flow key={i} steps={r.map((x) => x.name)} />
          ))}
          <p>
            {!live.length
              ? "No complete live route. Check connection direction and failed zones."
              : cap < traffic
                ? "Increase capacity at the smallest tier or add parallel targets."
                : "Capacity fits this load. Reduce unused capacity and test another outage."}{" "}
            Review least privilege on every connection and monitor failed
            requests.
          </p>
        </>
      )}
      <small>
        Pattern simulation only. Upper bound uses the smallest total live tier
        capacity. Only EC2, subnet and RDS nodes are zonal here. Fictional Dec
        2026 rate of $0.10 per capacity unit per month. Extra nodes do not
        affect routing.
      </small>
    </div>
  );
}
export function Infra() {
  let tree: Record<string, string[]> = {
    Global: ["Edge location", "US East Region", "Europe Region"],
    "Edge location": ["CloudFront"],
    "US East Region": ["VPC", "S3"],
    "Europe Region": ["VPC", "S3"],
    VPC: ["Zone A", "Zone B", "ELB"],
    "Zone A": ["Subnet A"],
    "Zone B": ["Subnet B"],
    "Subnet A": ["EC2", "RDS"],
    "Subnet B": ["EC2", "RDS"],
  };
  let [trail, path] = useState(["Global"]),
    [down, toggle] = useState(false),
    [multi, split] = useState(false),
    n = trail.at(-1)!;
  return (
    <div className="panel infra">
      {trail.map((x, i) => (
        <button key={x} onClick={() => path(trail.slice(0, i + 1))}>
          {x} ›
        </button>
      ))}
      <h2>{n}</h2>
      <p>
        {Object.values(lessons).find((l) => l.service === n)?.detail ||
          (n === "Edge location" ? lessons.edge.intro : lessons.region.detail)}
      </p>
      {tree[n]?.map((x) => (
        <button className="primary" key={x} onClick={() => path([...trail, x])}>
          {x}
        </button>
      ))}
      <h2>Regional request simulation</h2>
      <Flow
        steps={[
          "Viewer",
          "Load balancer",
          down ? (multi ? "Zone B" : "No healthy target") : "Zone A",
          down && !multi ? "503" : "EC2 · 200",
        ]}
      />
      <button onClick={() => toggle(!down)}>
        {down ? "Restore" : "Fail"} zone A
      </button>
      <button onClick={() => split(!multi)}>
        {multi ? "Remove" : "Add"} zone B target
      </button>
      <p>{lessons.availability.limit}</p>
    </div>
  );
}
