import { launch, network, orders, delivery } from "./platform.ts";
import { archive, cutover, stream } from "./data.ts";
import { finance, release, assistant } from "./operations.ts";
export const projects = [
  launch,
  network,
  archive,
  orders,
  cutover,
  finance,
  release,
  stream,
  assistant,
  delivery,
];
export const projectFor = (id?: string) =>
  projects.find((pr) => id && pr.models.includes(id));
