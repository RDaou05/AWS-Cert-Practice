import rows from "./lessons.v1.json" with { type: "json" };
export type Lesson = (typeof rows)[number];
export const lessons: Record<string, Lesson> = Object.fromEntries(
  rows.map((row) => [row.id, row]),
);
