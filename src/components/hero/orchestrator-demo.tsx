"use client";

import { GitBranch, ListChecks, Plus, Search, Settings, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Code, type CodeLine } from "../stageshow/code";
import { Button } from "../stageshow/controls/Button";
import { Count } from "../stageshow/motion/Count";
import { Roll } from "../stageshow/motion/Roll";
import type { Act } from "../stageshow/act";
import type { Layout } from "../stageshow/looks";
import { Check } from "../stageshow/parts/Check";
import { Meter } from "../stageshow/parts/Meter";
import { Stage } from "../stageshow/stage";
import { Window } from "../stageshow/window";
import { AGENTS, type AgentId } from "./agents";
import "./orchestrator-demo.css";

// One task, four agents, one review. Built on the Stageshow kit from its
// `linear` example: a wide window inset at the top and run off the bottom.
//
// Beats: the agents finish one by one while a diff is written; the user opens
// Codex's branch to read it; the last agent finishes; the user merges, and the
// four branches land as one. The reset rolls the statuses back in a stagger.

type Phase = 0 | 1 | 2; // starting, working, ready
type S = {
  phase: Record<AgentId, Phase>;
  open: "claude" | "codex";
  lines: number;
  merge: "idle" | "merging" | "merged";
};

const LANES: { id: AgentId; title: string; branch: string; status: [string, string, string]; add: number; del: number }[] = [
  { id: "claude", title: "Record usage events", branch: "billing/meter", status: ["Reading src/api", "Writing meter.ts", "Ready"], add: 86, del: 4 },
  { id: "codex", title: "Sync usage to invoices", branch: "billing/invoices", status: ["Reading src/jobs", "Writing sync.ts", "Ready"], add: 64, del: 11 },
  { id: "cursor", title: "Usage page in settings", branch: "billing/settings", status: ["Reading src/app", "Writing usage.tsx", "Ready"], add: 142, del: 9 },
  { id: "gemini", title: "Tests for plan limits", branch: "billing/tests", status: ["Waiting for meter", "Running tests", "Ready"], add: 118, del: 0 },
];

// On a phone the file names would run into the lane titles
const SHORT = ["Waiting", "Working", "Ready"];

const FILES: Record<S["open"], { path: string; lines: CodeLine[] }> = {
  claude: {
    path: "src/billing/meter.ts",
    lines: [
      { text: "import { db } from '../db'" },
      { text: "import { usage } from '../schema'", kind: "add" },
      { text: "" },
      { text: "type Usage = {", kind: "add" },
      { text: "  teamId: string", kind: "add" },
      { text: "  units: number", kind: "add" },
      { text: "}", kind: "add" },
      { text: "" },
      { text: "export function track(event) {", kind: "del" },
      { text: "export async function track(e: Usage) {", kind: "add" },
      { text: "  if (e.units <= 0) return", kind: "add" },
      { text: "" },
      { text: "  await db.insert(usage).values({", kind: "add" },
      { text: "    ...e,", kind: "add" },
      { text: "    period: currentPeriod(),", kind: "add" },
      { text: "  })", kind: "add" },
      { text: "}" },
      { text: "" },
      { text: "export function currentPeriod() {" },
      { text: "  return startOfMonth(new Date())" },
      { text: "}" },
    ],
  },
  codex: {
    path: "src/jobs/sync.ts",
    lines: [
      { text: "import { invoices } from '../billing'" },
      { text: "import { totals } from './totals'", kind: "add" },
      { text: "" },
      { text: "export async function sync() {" },
      { text: "  const teams = await activeTeams()" },
      { text: "" },
      { text: "  for (const team of teams) {" },
      { text: "    await invoices.create(team.id)", kind: "del" },
      { text: "    const units = await totals(team.id)", kind: "add" },
      { text: "    if (units === 0) continue", kind: "add" },
      { text: "" },
      { text: "    await invoices.upsert({", kind: "add" },
      { text: "      teamId: team.id,", kind: "add" },
      { text: "      units,", kind: "add" },
      { text: "    })", kind: "add" },
      { text: "  }" },
      { text: "}" },
      { text: "" },
      { text: "schedule('0 * * * *', sync)" },
    ],
  },
};

const TASKS = ["Add usage billing", "Fix flaky checkout test", "Upgrade to Node 24", "Dark mode for emails", "Rate limit the public API"];

const FULL = FILES.claude.lines.length;
const initial: S = { phase: { claude: 1, codex: 1, cursor: 0, gemini: 0 }, open: "claude", lines: 8, merge: "idle" };
// The still for reduced motion: all four done, waiting on you
const poster: S = { phase: { claude: 2, codex: 2, cursor: 2, gemini: 2 }, open: "codex", lines: FULL, merge: "idle" };
// Empty space: beside the Tasks label, or between the summary and its count
const REST = { at: "rest", x: 0.6, y: 0.3 };

async function script(a: Act<S>) {
  const step = (id: AgentId, to: Phase) => a.put((s) => ({ phase: { ...s.phase, [id]: to } }));
  const wide = a.layout === "wide";

  await a.wait(700);
  a.mark("write");
  step("cursor", 1);
  for (let n = initial.lines + 1; n <= FULL; n++) {
    a.put({ lines: n });
    await a.wait(95);
  }
  await a.wait(250);
  a.mark("first-ready");
  step("claude", 2);
  await a.wait(350);
  step("gemini", 1);
  await a.wait(850);
  step("codex", 2);
  await a.wait(550);

  if (wide) {
    a.mark("review");
    await a.move({ at: "codex", x: 0.6, y: 0.7 });
    await a.click();
    await a.set({ open: "codex" });
  }
  await a.wait(600);
  step("cursor", 2);
  await a.wait(1000);
  a.mark("all-ready");
  step("gemini", 2);
  await a.wait(900);

  a.mark("merge");
  await a.move({ at: "merge", x: 0.8, y: 0.8 });
  await a.wait(150);
  await a.click();
  await a.set({ merge: "merging" });
  await a.wait(650);
  a.mark("merged");
  await a.set({ merge: "merged" });
  await a.wait(700);
  void a.move(REST);
  await a.wait(2100);

  a.mark("reset");
  await a.set({ merge: "idle", open: "claude" });
  await a.stagger(["gemini", "cursor", "codex", "claude"] as AgentId[], (id) => step(id, initial.phase[id]), 70);
  a.put({ lines: initial.lines });
  await a.wait(700);
}

function AgentTile({ id }: { id: AgentId }) {
  return (
    <span className="od-tile">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
      <img src={AGENTS[id].src} alt="" />
    </span>
  );
}

function Lane({ lane, s, compact }: { lane: (typeof LANES)[number]; s: S; compact: boolean }) {
  const phase = s.phase[lane.id];
  const merged = s.merge === "merged";
  return (
    <div className="od-lane" data-target={lane.id} data-open={(!compact && s.open === lane.id) || undefined}>
      <AgentTile id={lane.id} />
      <div className="od-lane__words">
        <span className="od-lane__title">{lane.title}</span>
        <span className="od-lane__meta">{compact ? AGENTS[lane.id].name : `${AGENTS[lane.id].name} on ${lane.branch}`}</span>
      </div>
      <div className="od-lane__state">
        <span className="od-lane__status" data-ready={phase === 2 || undefined}>
          <Roll align="end">{merged ? "Merged" : compact ? SHORT[phase] : lane.status[phase]}</Roll>
        </span>
        <span className="od-lane__diff" data-show={phase === 2 || undefined}>
          <span className="od-add">+{lane.add}</span>
          {lane.del > 0 && <span className="od-del">−{lane.del}</span>}
        </span>
      </div>
      <Check on={phase === 2} pending={phase === 1} size={18} />
    </div>
  );
}

function Diff({ s }: { s: S }) {
  return (
    <div className="od-diff">
      {(Object.keys(FILES) as S["open"][]).map((id) => (
        <div key={id} className="od-file" data-on={s.open === id || undefined}>
          <div className="od-file__head">
            <AgentTile id={id} />
            <span className="od-file__path">{FILES[id].path}</span>
          </div>
          <Code lines={FILES[id].lines} count={id === "claude" ? s.lines : undefined} />
        </div>
      ))}
    </div>
  );
}

function Sidebar() {
  const nav = (icon: ReactNode, label: string) => (
    <div className="od-nav">
      {icon}
      <span>{label}</span>
    </div>
  );
  const icon = { size: 15, strokeWidth: 1.75 };
  return (
    <div className="od-side">
      <div>
        {nav(<Plus {...icon} />, "New task")}
        {nav(<Search {...icon} />, "Search")}
        {nav(<ListChecks {...icon} />, "Reviews")}
        {nav(<Users {...icon} />, "Agents")}
        {nav(<Settings {...icon} />, "Settings")}
      </div>
      <div>
        <div className="od-side__label" data-target="rest">Tasks</div>
        {TASKS.map((t, i) => (
          <div key={t} className="od-nav" data-active={i === 0 || undefined}>
            <span>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Scene({ s, layout }: { s: S; layout: Layout }) {
  const compact = layout === "compact";
  const ready = LANES.filter((l) => s.phase[l.id] === 2).length;
  const merged = s.merge === "merged";
  const summary = merged ? "Merged into main" : ready === 4 ? "Ready for your review" : "Agents are working";

  const merge = (
    <Button
      variant={ready === 4 && !merged ? "primary" : "tertiary"}
      size={compact ? "medium" : "large"}
      data-target="merge"
      className="od-merge"
      data-waiting={ready < 4 || undefined}
    >
      {merged ? "Merged" : s.merge === "merging" ? "Merging…" : "Merge all"}
    </Button>
  );

  const main = (
    <div className="od-main">
      <div className="od-work">
        <div className="od-summary" data-target={compact ? "rest" : undefined} data-merged={merged || undefined}>
          <div className="od-summary__row">
            <span className="od-summary__title"><Roll>{summary}</Roll></span>
            <span className="od-summary__count">
              <Count value={ready} /> of 4 ready
            </span>
          </div>
          <Meter value={ready / 4} tone={merged ? "success" : "accent"} />
        </div>
        <div className="od-lanes">
          {LANES.map((lane) => (
            <Lane key={lane.id} lane={lane} s={s} compact={compact} />
          ))}
        </div>
        {!compact && (
          <div className="od-brief">
            <span className="od-brief__label">Your brief</span>
            <p>Charge teams for what they use. Track usage per team, add it to the monthly invoice, and show it in settings.</p>
          </div>
        )}
      </div>
      {!compact && <Diff s={s} />}
    </div>
  );

  if (compact) {
    return (
      <Window className="od-window" lead={<span className="od-title">Add usage billing</span>} toolbar={<><span className="ss-window__spacer" />{merge}</>}>
        {main}
      </Window>
    );
  }
  return (
    <Window
      className="od-window"
      sidebar={<Sidebar />}
      sidebarWidth={208}
      lead={
        <>
          <span className="od-title">Add usage billing</span>
          <span className="od-base"><GitBranch size={13} strokeWidth={1.75} /> main</span>
        </>
      }
      toolbar={merge}
    >
      {main}
    </Window>
  );
}

export function OrchestratorDemo() {
  return (
    <Stage
      width={1200}
      height={640}
      compact={{ below: 880, width: 390, height: 440 }}
      greys="cool"
      fidelity="realistic"
      accent="#2b7bbd"
      initial={initial}
      poster={poster}
      script={script}
      cursor={{ at: REST }}
      className="od"
    >
      {(s, _rect, layout) => <Scene s={s} layout={layout} />}
    </Stage>
  );
}
