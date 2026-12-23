// Local workload replay. Numeric values are either units (min/max) or option indices.
export type State = Record<string, number>;
export type Field = {
  key: string;
  label: string;
  choices?: string[];
  min: number;
  max: number;
  initial: number;
  help: string;
};
export const choice = (
  key: string,
  label: string,
  choices: string[],
  help = "",
  initial = 0,
): Field => ({
  key,
  label,
  choices,
  min: 0,
  max: choices.length - 1,
  initial,
  help,
});
export const number = (
  key: string,
  label: string,
  min: number,
  max: number,
  initial: number,
  help = "",
): Field => ({ key, label, min, max, initial, help });
export const toggle = (key: string, label: string, help = "", initial = 0) =>
  choice(key, label, ["Off", "On"], help, initial);
export type Resource = {
  name: string;
  kind: string;
  fields: Field[];
  purpose: string;
};
export const node = (
  name: string,
  kind: string,
  purpose: string,
  ...fields: Field[]
): Resource => ({ name, kind, purpose, fields });
export type Step = [
  name: string,
  objective: string,
  hint: string,
  lesson: string,
];
export type Check = [
  requirement: string,
  ok: boolean,
  observed: string,
  resource: number,
];
export const check = (
  requirement: string,
  ok: unknown,
  observed: string,
  resource: number,
): Check => [requirement, Boolean(ok), observed, resource];
export type FleetTick = {
  demand: number;
  healthy: number;
  size: number;
  cpu: number;
  lost: number;
  offline: boolean;
};
export type Replay = {
  fleet?: FleetTick[];
  metrics: [string, string][];
  checks: Check[][];
  events: string[];
  // Consecutive samples of a named workload. Units are stated on each graph.
  plot: { label: string; series: number[]; ticks: string[] };
};
export type Project = {
  id: string;
  title: string;
  brief: string;
  models: string[];
  minutes: number;
  level: string;
  scenario: string;
  docs: string;
  nodes: Resource[];
  steps: Step[];
  run: (v: State, stage: number) => Replay;
};
export const defaultsFor = (project: Project): State =>
  Object.fromEntries(
    project.nodes.flatMap((n) => n.fields.map((f) => [f.key, f.initial])),
  );
export function validate(project: Project, fields: State) {
  const specs = project.nodes.flatMap((n) => n.fields);
  return (
    Object.keys(fields).length === specs.length &&
    specs.every(
      (f) =>
        Number.isInteger(fields[f.key]) &&
        fields[f.key] >= f.min &&
        fields[f.key] <= f.max,
    )
  );
}
export const passing = (r: Replay, stage: number) =>
  r.checks.slice(0, stage + 1).every((set) => set.every((c) => c[1]));
export const usd = (n: number) => "$" + n.toFixed(2);
export type Attempt = { stage: number; values: State };
export type Workspace = {
  stage: number;
  values: State;
  history: Attempt[];
  complete: boolean;
  independent: boolean;
};
