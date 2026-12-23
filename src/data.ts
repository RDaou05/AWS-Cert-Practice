import topics from "./topics.json";
import catalog from "./catalog.json";
import paths from "./paths.json";
import { lessons } from "./course";
export const exams = catalog;
export type Exam = (typeof exams)[number];
export function course(e: Exam) {
  const links: Record<string, string> = paths[e.code as keyof typeof paths];
  return e.domains.flatMap((d) =>
    d.tasks.map((t) => ({
      ...t,
      domain: d.title,
      heading:
        topics[e.code.slice(0, 3) as keyof typeof topics]?.[+d.id - 1]?.[
          +t.key.split(".")[1] - 1
        ],
      lesson: lessons[links[t.key]],
    })),
  );
}
export type Task = ReturnType<typeof course>[number];
export const day = (date = new Date()) => date.toLocaleDateString("sv-SE");
export const defaults = {
  done: [] as string[],
  checked: [] as string[],
  projects: {} as Record<string, import("./projects/engine").Workspace>,
  labs: [] as string[],
  notes: {} as Record<string, string>,
  answers: [] as {
    key: string;
    correct: boolean;
    id?: string;
    time: number;
    stamp: string;
  }[],
  cards: {} as Record<string, { due: number; level: number }>,
  custom: [] as string[][],
  saved: [] as string[],
  minutes: 30,
  target: "",
  history: {} as Record<string, number>,
  current: "",
  steps: {} as Record<string, number>,
  passed: [] as string[],
  graph: [] as {
    id: number;
    name: string;
    x: number;
    y: number;
    zone: string;
    capacity: number;
    links: number[];
  }[],
  configs: {} as Record<string, Record<string, number>>,
};
export type Progress = typeof defaults;
export type Props = {
  exam: Exam;
  tasks: Task[];
  all: Task[];
  p: Progress;
  save: (patch: Partial<Progress>) => void;
  go: (page: string, key?: string) => void;
};
export function score(p: Progress, key = "") {
  let a = p.answers.filter(
    (a) => !key || (key.endsWith(".") ? a.key.startsWith(key) : a.key === key),
  );
  return a.length
    ? Math.round((100 * a.filter((a) => a.correct).length) / a.length) + "%"
    : "Unassessed";
}
export const unique = (a: string[], k: string) =>
  Array.from(new Set([...a, k]));
