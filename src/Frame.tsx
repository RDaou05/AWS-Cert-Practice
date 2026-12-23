import { useState, useEffect, useRef, type ReactNode } from "react";
import * as I from "lucide-react";
import type { Props } from "./data";
export const groups: [string, [string, string, I.LucideIcon][]][] = [
  [
    "Study",
    [
      ["Learn", "Overview", I.LayoutDashboard],
      ["Curriculum", "Curriculum", I.ListTree],
      ["Exam guide", "Exam guide", I.BookOpenText],
      ["Flashcards", "Flashcards", I.Layers],
      ["Practice Questions", "Practice exams", I.ListChecks],
    ],
  ],
  [
    "Hands-on",
    [
      ["Virtual Labs", "Virtual labs", I.FlaskConical],
      ["Scenario Challenges", "Scenarios", I.GitBranch],
      ["Architecture Builder", "Architecture builder", I.Blocks],
      ["Simulators", "Simulators", I.SlidersHorizontal],
    ],
  ],
  [
    "Insights",
    [
      ["Analytics", "My progress", I.ChartNoAxesCombined],
      ["Study Planner", "Study planner", I.CalendarDays],
    ],
  ],
];
const extra: [string, string, I.LucideIcon][] = [
  ["Service Explorer", "Service explorer", I.Boxes],
  ["Service Comparisons", "Comparisons", I.Columns2],
  ["Infrastructure Explorer", "Infrastructure", I.Globe],
  ["Knowledge Map", "Knowledge map", I.Network],
  ["Certification Roadmap", "Roadmap", I.Map],
  ["Coverage Matrix", "Coverage matrix", I.Table2],
  ["Certifications", "All certifications", I.Library],
];
export const sections = [...groups.flatMap((g) => g[1]), ...extra];
export function Brand() {
  return (
    <svg viewBox="0 0 36 36" className="brandicon" aria-hidden="true">
      <path d="M2 23 18 15 34 23 18 32Z" fill="currentColor" />
      <path
        d="M2 17 18 9 34 17 18 26Z"
        stroke="var(--surface)"
        strokeWidth="2"
        fill="currentColor"
      />
      <path
        d="M1 11 18 2 35 11 18 20Z"
        stroke="var(--surface)"
        strokeWidth="2"
        fill="#ff7028"
      />
    </svg>
  );
}
export function Frame({
  exam,
  p,
  all,
  go,
  page,
  open,
  dark,
  toggle,
  children,
}: Props & {
  page: string;
  open: (m: string) => void;
  dark: boolean;
  toggle: () => void;
  children: ReactNode;
}) {
  const active =
    page === "Lesson"
      ? "Curriculum"
      : ["Quick quiz", "Mock Exams"].includes(page)
        ? "Practice Questions"
        : page;
  const [mini, shrink] = useState(false),
    [phone, show] = useState(false),
    [more, unfold] = useState(extra.some(([n]) => n === active));
  const side = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!phone) return;
    const wide = window.matchMedia("(min-width:981px)");
    function resize() {
      if (wide.matches) show(false);
    }
    wide.addEventListener("change", resize);
    document.body.style.overflow = "hidden";
    side.current?.querySelector<HTMLButtonElement>(".closephone")?.focus();
    return () => {
      document.body.style.overflow = "";
      trigger.current?.focus({ preventScroll: true });
      wide.removeEventListener("change", resize);
    };
  }, [phone]);
  useEffect(() => {
    show(false);
    if (extra.some(([n]) => n === active)) unfold(true);
  }, [active]);
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") show(false);
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const close = () => show(false);
  const link = ([name, label, Icon]: [string, string, I.LucideIcon]) => (
    <button
      key={name}
      title={label}
      aria-label={label}
      aria-current={active === name ? "page" : undefined}
      onClick={() => {
        go(name);
        close();
      }}
    >
      <Icon />
      <span>{label}</span>
    </button>
  );
  let percent = Math.round((100 * p.passed.length) / all.length);
  return (
    <div
      className={
        "layout" + (mini ? " mini" : "") + (phone ? " mobile-open" : "")
      }
    >
      {phone && (
        <button className="scrim" aria-label="Dismiss menu" onClick={close} />
      )}
      <aside ref={side}>
        <div className="brandrow">
          <button
            className="brand"
            onClick={() => {
              go("Learn");
              close();
            }}
          >
            <Brand />
            <span>CloudMaster</span>
          </button>
          <button
            className="closephone"
            onClick={close}
            aria-label="Close navigation"
          >
            <I.X />
          </button>
        </div>
        <nav>
          {groups.map(([label, rows]) => (
            <section key={label}>
              <small>{label}</small>
              {rows.map(link)}
            </section>
          ))}
          <section>
            <button
              title="Resources"
              aria-expanded={more}
              onClick={() => {
                unfold(!more);
                if (mini) shrink(false);
              }}
            >
              <I.LibraryBig />
              <span>Resources</span>
              <I.ChevronDown className="arrow" />
            </button>
            {more && extra.map(link)}
          </section>
        </nav>
        <div className="sidebottom">
          <button
            className="sideprogress"
            onClick={() => {
              go("Analytics");
              close();
            }}
          >
            <span>
              Course progress <b>{percent}%</b>
            </span>
            <progress value={p.passed.length} max={all.length} />
            <small>
              {p.passed.length} of {all.length} lessons passed
            </small>
          </button>
          {link(["Settings", "Settings", I.Settings])}
        </div>
      </aside>
      <div className="surface" inert={phone}>
        <header>
          <div className="crumbs">
            <button
              className="desktop-menu icon"
              aria-label={mini ? "Expand navigation" : "Collapse navigation"}
              onClick={() => shrink(!mini)}
            >
              <I.PanelLeft />
            </button>
            <button
              ref={trigger}
              className="phone-menu icon"
              aria-label="Open navigation"
              onClick={() => show(true)}
            >
              <I.Menu />
            </button>
            <span className="rule" />
            <button className="allcert" onClick={() => go("Certifications")}>
              Certifications
            </button>
            <I.ChevronRight className="crumbsep" />
            <button
              className="selectcourse"
              aria-label={"Switch certification, " + exam.name}
              onClick={() => open("Switch certification")}
            >
              <span>{exam.name.replace("AWS Certified ", "")}</span>
              <I.ChevronsUpDown />
            </button>
          </div>
          <div className="utilities">
            <button
              className="searchtool"
              aria-label="Search"
              onClick={() => open("Search")}
            >
              <I.Search />
              <span>Search</span>
              <kbd>⌘ K</kbd>
            </button>
            <button className="icon" aria-label="Toggle theme" onClick={toggle}>
              {dark ? <I.Sun /> : <I.Moon />}
            </button>
            <button
              className="profile"
              title="Settings"
              aria-label="Profile settings"
              onClick={() => go("Settings")}
            />
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
