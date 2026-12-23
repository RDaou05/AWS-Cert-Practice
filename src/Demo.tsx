import { useState } from "react";
import { Server, Users, ArrowRight, Network } from "lucide-react";
export function Capacity({
  traffic,
  capacity,
  failed = false,
}: {
  traffic: number;
  capacity: number;
  failed?: boolean;
}) {
  let count = capacity - Number(failed),
    drops = Math.max(0, traffic - count * 100);
  return (
    <div className="capacity" aria-live="polite">
      <div>
        <Users />
        {traffic} req/s
      </div>
      <ArrowRight />
      <div>
        <Network />
        Balancer
      </div>
      <ArrowRight />
      <div className="fleet">
        {Array.from({ length: capacity }, (_, i) => (
          <span key={i} className={i >= count ? "down" : ""}>
            <Server />
          </span>
        ))}
      </div>
      <b className={drops ? "weak" : "good"}>
        {drops ? drops + " dropped/s" : "All served"}
      </b>
    </div>
  );
}
export function Scaling() {
  let [traffic, set] = useState(150),
    [elastic, toggle] = useState(false);
  let n = elastic ? Math.max(1, Math.ceil(traffic / 100)) : 2;
  return (
    <div className="scaling">
      <div className="row">
        <h3>Can you handle the ticket rush?</h3>
        <small>Simulation · 100 requests/s per server</small>
      </div>
      <p>
        Raise traffic to 500. Turn on automatic scaling, then lower traffic
        again.
      </p>
      <Capacity traffic={traffic} capacity={n} />
      <div className="row">
        <label>
          Requests per second · <b>{traffic}</b>
          <input
            aria-label="Requests per second"
            type="range"
            min="50"
            max="600"
            step="50"
            value={traffic}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={elastic}
            onChange={() => toggle(!elastic)}
          />{" "}
          Automatic scaling
        </label>
      </div>
      <p>
        {elastic
          ? "Elasticity in action. " +
            n +
            " running server" +
            (n === 1 ? "" : "s") +
            " cover the demand. Here, servers start and stop instantly. Real servers take time to launch."
          : traffic > 200
            ? "Two servers can handle only 200 requests per second. Enable automatic scaling to add capacity."
            : "You are paying for two servers even when demand falls below 100 requests per second."}
      </p>
    </div>
  );
}
