import { Capacity } from "./Demo";
import { useState } from "react";
import { ArrowRight, Maximize2, Minimize2 } from "lucide-react";
import { models } from "./models";
import { unique, type Props, type Task } from "./data";
export function Flow({ steps }: { steps: string[] }) {
  return (
    <div className="flow" aria-live="polite">
      {steps.flatMap((x, i) => [
        i ? <ArrowRight key={"a" + i} /> : null,
        <span key={i}>{x}</span>,
      ])}
    </div>
  );
}
export function Lab({
  t,
  p,
  save,
  mode = "lesson",
}: Props & { t: Task; mode?: string }) {
  let l = t.lesson,
    m = models[l.id],
    start = Object.fromEntries(
      Object.entries(m.controls).map(([k, a]) => [k, a[0]]),
    ),
    v = Object.fromEntries(
      Object.keys(start).map((k) => [k, p.configs[l.id]?.[k] ?? start[k]]),
    );
  let [result, set] = useState(""),
    [challenge, toggle] = useState(false),
    [big, expand] = useState(false),
    [cli, cmd] = useState(""),
    [out, print] = useState(""),
    [json, edit] = useState(
      JSON.stringify(
        l.id === "stack"
          ? { Resources: { Queue1: { Type: "AWS::SQS::Queue" } } }
          : {
              Statement: [
                {
                  Effect: "Allow",
                  Action: "s3:GetObject",
                  Resource: "arn:aws:s3:::demo/photo.jpg",
                },
              ],
            },
        null,
        2,
      ),
    );
  function change(values: typeof start) {
    save({ configs: { ...p.configs, [l.id]: values } });
    set("");
  }
  function apply() {
    try {
      let x = JSON.parse(json);
      if (l.id === "stack") {
        let names = Object.keys(x.Resources);
        if (
          !names.length ||
          names.length > 5 ||
          names.some(
            (k) =>
              !/^Queue[1-5]$/.test(k) ||
              x.Resources[k].Type !== "AWS::SQS::Queue",
          ) ||
          !names.every((_, i) => names.includes("Queue" + (i + 1)))
        )
          throw Error();
        change({ Queues: names.length });
      } else {
        let a = x.Statement as {
          Effect: string;
          Action: string;
          Resource: string;
        }[];
        if (
          !Array.isArray(a) ||
          a.some(
            (s) =>
              !["Allow", "Deny"].includes(s.Effect) ||
              s.Action !== "s3:GetObject" ||
              s.Resource !== "arn:aws:s3:::demo/photo.jpg",
          )
        )
          throw Error();
        change({
          ...v,
          "Identity allow": +a.some((s) => s.Effect === "Allow"),
          "Explicit deny": +a.some((s) => s.Effect === "Deny"),
        });
      }
      print("Applied to simulation.");
    } catch {
      print("Unsupported JSON. Keep the indicated resource names and format.");
    }
  }
  return (
    <div className={"panel " + (big ? "large" : "")}>
      <div className="row">
        <h2>{m.title}</h2>
        <button aria-label="Resize lab" onClick={() => expand(!big)}>
          {big ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <small>Educational simulation · No AWS account or charges</small>
      {mode !== "Simulators" && (
        <>
          <p>
            <b>Goal</b> · {m.goal}
          </p>
          <button className="link" onClick={() => toggle(!challenge)}>
            {challenge ? "Show guidance" : "Try without guidance"}
          </button>
        </>
      )}
      {!challenge && <p>{l.experiment}</p>}
      {m === models.cloud ? (
        <>
          <Capacity
            traffic={v.Traffic}
            capacity={Math.min(
              v.Maximum,
              Math.max(1, Math.ceil(v.Traffic / v.Target)),
            )}
            failed={!!v.Failure}
          />
          <p>{m.run(v).slice(2).join(" · ")}</p>
        </>
      ) : (
        <Flow steps={m.run(v)} />
      )}
      <div className="controls">
        {Object.entries(m.controls).map(([k, [, min, max]]) => (
          <label key={k}>
            {max === 1 ? (
              <>
                <input
                  type="checkbox"
                  checked={!!v[k]}
                  onChange={() => change({ ...v, [k]: +!v[k] })}
                />{" "}
                {k}
              </>
            ) : (
              <>
                {k} · <b>{v[k]}</b>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={v[k]}
                  onChange={(e) => change({ ...v, [k]: +e.target.value })}
                />
              </>
            )}
          </label>
        ))}
      </div>
      {!challenge && (
        <details open={false}>
          <summary>How the model works</summary>
          <p>{m.reason}</p>
        </details>
      )}
      {m === models.cost && (
        <a href="https://aws.amazon.com/pricing/">Check AWS pricing ↗</a>
      )}
      {(m === models.iam || m === models.stack) && (
        <details>
          <summary>Edit JSON</summary>
          <p>
            {l.id === "stack"
              ? "Declare Queue1 through Queue5 in sequence. Only the queue count is simulated."
              : "Add or remove statements with Allow or Deny for this exact action and resource. The boundary is configured separately."}
          </p>
          <textarea
            aria-label="JSON"
            value={json}
            onChange={(e) => edit(e.target.value)}
          />
          <button onClick={apply}>Apply JSON</button>
        </details>
      )}
      <details>
        <summary>Simulated terminal</summary>
        <p>
          Use <code>show</code> or <code>set "setting name" number</code> with
          the labels above. Switches accept 0 or 1.{" "}
          {m === models.cloud
            ? "Also supports aws ec2 describe-instances (summary)."
            : m === models.storage
              ? "Also supports aws s3 ls s3://demo (key only)."
              : ""}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let a = cli.match(/^set "(.+)" (\d+)$/),
              c = a && m.controls[a[1]];
            if (cli === "show") print(JSON.stringify(v));
            else if (cli === "aws ec2 describe-instances" && m === models.cloud)
              print(m.run(v)[2]);
            else if (cli === "aws s3 ls s3://demo" && m === models.storage)
              print(v.Delete ? "Empty" : "photo.jpg");
            else if (a && c && +a[2] >= c[1] && +a[2] <= c[2]) {
              change({ ...v, [a[1]]: +a[2] });
              print("Updated");
            } else print("Unsupported command or value");
          }}
        >
          <input
            aria-label="Command"
            placeholder="$ show"
            value={cli}
            onChange={(e) => cmd(e.target.value)}
          />
        </form>
      </details>
      <code role="status">{out}</code>
      <div className="row">
        {mode !== "Simulators" && (
          <button
            className="primary"
            onClick={() => {
              if (m.pass(v)) {
                save({ labs: unique(p.labs, t.key) });
                set("Goal met. " + m.reason);
              } else
                set(
                  "Goal not met. " +
                    (challenge ? "Recheck the requirements." : m.reason),
                );
            }}
          >
            Validate lab
          </button>
        )}
        <button
          onClick={() => {
            change(start);
            print("");
            cmd("");
          }}
        >
          Reset controls
        </button>
      </div>
      {result && <p role="status">{result}</p>}
    </div>
  );
}
