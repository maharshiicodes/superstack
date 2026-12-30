"use client";

import { ListChecks } from "lucide-react";
import { useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AGENTS, type AgentId } from "../hero/agents";

/*
 * How it works, told by scrolling. One task chip waits under the logos. As the
 * grid comes up it travels down into the first tile and splits there; four
 * agent chips fly on into the second tile, where their bars fill as you keep
 * scrolling; the review writes itself; the branches merge. Everything is tied
 * to one scroll progress, so scrolling back rewinds it.
 *
 * Only the travelling chips move between tiles. They're absolutely placed in
 * the section and steered by measured slots, so the tiles themselves never
 * transform and their slots measure true.
 */

const ORDER: AgentId[] = ["claude", "codex", "cursor", "gemini"];
// Where the task card waits, below the top of the section
const REST_Y = 8;
const TASK = "Add usage billing";

const PARTS: Record<AgentId, string> = {
  claude: "Record usage events",
  codex: "Sync usage to invoices",
  cursor: "Usage page in settings",
  gemini: "Tests for plan limits",
};

// How much of the run window each agent needs: they start together, finish apart
const PACE: Record<AgentId, number> = { claude: 0.7, codex: 0.85, cursor: 1, gemini: 0.8 };

const DIFFS: Record<AgentId, { path: string; add: number; del: number }> = {
  claude: { path: "src/billing/meter.ts", add: 86, del: 4 },
  codex: { path: "src/jobs/sync.ts", add: 64, del: 11 },
  cursor: { path: "src/app/settings/usage.tsx", add: 142, del: 9 },
  gemini: { path: "tests/limits.test.ts", add: 118, del: 0 },
};

const SUMMARY =
  "Usage is now recorded per team, added to each monthly invoice and shown in settings. Plan limits are covered by tests.";
const WORDS = SUMMARY.split(" ");

/* ---- The timeline: 0 → 1 over the grid's scroll ---- */

// The card waits (and follows the mouse) for the first stretch, then travels
const T = {
  travel: [0.14, 0.34],
  split: [0.34, 0.43],
  fly: [0.44, 0.64], // staggered inside
  run: [0.64, 0.82],
  files: [0.8, 0.87],
  summary: [0.84, 0.94],
  merge: [0.9, 0.995],
} as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

/* ---- Measuring the slots the chips travel between ---- */

type Box = { x: number; y: number; w: number; h: number };
type Slots = { task: Box; from: Box[]; to: Box[]; width: number };

function useSlots(root: RefObject<HTMLElement | null>) {
  const [slots, setSlots] = useState<Slots | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const box = (q: string): Box => {
        const r = el.querySelector(q)!.getBoundingClientRect();
        return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
      };
      setSlots({
        task: box("[data-slot=task]"),
        from: ORDER.map((id) => box(`[data-slot=from-${id}]`)),
        to: ORDER.map((id) => box(`[data-slot=to-${id}]`)),
        width: base.width,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [root]);
  return slots;
}

/* ---- Small pieces ---- */

function Mark({ id, className = "" }: { id: AgentId; className?: string }) {
  return (
    <span
      className={`grid size-7 flex-none place-items-center rounded-lg bg-white shadow-[0_0_0_1px_rgb(12_27_42/0.09)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
      <img src={AGENTS[id].src} alt="" className="size-4 object-contain" />
    </span>
  );
}

function TaskChip({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span
      style={style}
      className={`inline-flex h-12 items-center gap-2.5 rounded-2xl bg-white pr-5 pl-4 text-[17px] font-semibold tracking-[-0.015em] whitespace-nowrap text-ink ${className}`}
    >
      <ListChecks size={19} strokeWidth={2} className="text-[#2b7bbd]" />
      {TASK}
    </span>
  );
}

function Tile({ n, lead, body, className = "", children }: { n: number; lead: string; body: string; className?: string; children: ReactNode }) {
  return (
    <li className={`relative flex h-[460px] flex-col overflow-hidden rounded-3xl bg-[#f3f7fa] ${className}`}>
      <div className="p-6 pb-5 sm:p-7 sm:pb-5">
        <span className="font-mono text-[13px] text-ink-soft">0{n}</span>
        <p className="mt-2 max-w-[30rem] text-[17px]/[1.45] text-pretty">
          <span className="font-medium text-ink">{lead}</span> <span className="text-ink-soft">{body}</span>
        </p>
      </div>
      {/* The picture: one card pinned to the tile, running off its foot */}
      <div aria-hidden className="relative flex-1">
        <div className="absolute inset-x-5 top-0 -bottom-10 rounded-2xl bg-white shadow-[0_0_0_1px_rgb(12_27_42/0.07),0_18px_36px_-18px_rgb(12_45_72/0.28)] sm:inset-x-7">
          {children}
        </div>
      </div>
    </li>
  );
}

const ROW = "flex items-center gap-3 px-4";

/* ---- The section ---- */

export function HowItWorks() {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const slots = useSlots(root);

  // 0 as the grid's top comes up from the bottom of the screen, 1 when its foot
  // reaches the bottom. That end is always reachable, even with nothing after
  // the section, so the story always finishes.
  const { scrollYProgress } = useScroll({ target: grid, offset: ["start 0.95", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 22, mass: 0.8, restDelta: 0.0005 });
  const [p, setP] = useState(0);
  useMotionValueEvent(smooth, "change", setP);
  const t = reduced ? 1 : p;

  // While it waits, the task card follows the mouse with a soft lag. Springs
  // hold its offset from its resting place; it springs home when the pointer
  // leaves the space above the grid, and the offset fades out as it travels.
  const fx = useSpring(0, { stiffness: 90, damping: 16, mass: 0.7 });
  const fy = useSpring(0, { stiffness: 90, damping: 16, mass: 0.7 });
  const [follow, setFollow] = useState({ x: 0, y: 0, tilt: 0 });
  const sync = () => setFollow({ x: fx.get(), y: fy.get(), tilt: Math.max(-8, Math.min(8, fx.getVelocity() / 120)) });
  useMotionValueEvent(fx, "change", sync);
  useMotionValueEvent(fy, "change", sync);
  useEffect(() => {
    if (reduced || !slots) return;
    const onMove = (e: PointerEvent) => {
      const el = root.current;
      const ol = grid.current;
      if (e.pointerType !== "mouse" || !el || !ol) return;
      const base = el.getBoundingClientRect();
      const px = e.clientX - base.left;
      const py = e.clientY - base.top;
      const roof = ol.getBoundingClientRect().top - base.top - slots.task.h - 12;
      const inside = px >= 0 && px <= slots.width && py >= -120 && py <= roof + slots.task.h;
      if (!inside) {
        fx.set(0);
        fy.set(0);
        return;
      }
      // Centre the card on the pointer, kept inside the section and above the grid
      const rx = (slots.width - slots.task.w) / 2;
      const x = Math.min(slots.width - slots.task.w, Math.max(0, px - slots.task.w / 2));
      const y = Math.min(roof, Math.max(0, py - slots.task.h / 2));
      fx.set(x - rx);
      fy.set(y - REST_Y);
    };
    const home = () => {
      fx.set(0);
      fy.set(0);
    };
    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", home);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", home);
    };
  }, [reduced, slots, fx, fy]);

  // Derived states, all from t
  const travel = ease(seg(t, ...T.travel));
  const rowIn = (i: number) => ease(seg(t, T.split[0] + i * 0.02, T.split[0] + 0.04 + i * 0.02));
  const fly = (i: number) => ease(seg(t, T.fly[0] + i * 0.035, T.fly[0] + 0.09 + i * 0.035));
  const run = (id: AgentId) => seg(t, T.run[0], T.run[0] + (T.run[1] - T.run[0]) * PACE[id]);
  const done = ORDER.filter((id) => run(id) >= 1).length;
  const fileIn = (i: number) => ease(seg(t, T.files[0] + i * 0.015, T.files[0] + 0.035 + i * 0.015));
  const words = Math.round(seg(t, ...T.summary) * WORDS.length);
  const branch = (i: number) => ease(seg(t, T.merge[0] + i * 0.012, T.merge[0] + 0.06 + i * 0.012));
  const merged = t >= T.merge[1];

  // The task chip: from under the logos, centred, down into its slot. It swells
  // a little in flight and drops its shadow as it lands.
  let taskStyle: React.CSSProperties | undefined;
  if (slots) {
    const free = 1 - travel;
    const sx = (slots.width - slots.task.w) / 2 + follow.x * free;
    const sy = REST_Y + follow.y * free;
    const x = lerp(sx, slots.task.x, travel);
    const y = lerp(sy, slots.task.y, travel);
    const lift = Math.sin(Math.PI * travel);
    taskStyle = {
      transform: `translate3d(${x}px, ${y}px, 0) scale(${1 + 0.06 * lift}) rotate(${-2.5 * lift + follow.tilt * free}deg)`,
      boxShadow: `0 0 0 1px rgb(12 27 42 / ${0.08 + 0.04 * (1 - travel)}), 0 ${10 + 14 * lift}px ${24 + 20 * lift}px -12px rgb(12 45 72 / ${0.32 * (1 - travel * 0.85)})`,
    };
  }

  return (
    <section ref={root} id="how-it-works" className="relative mx-auto max-w-[1200px] px-5 pt-24 pb-28 sm:px-10">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-[clamp(1.75rem,7vw,2.5rem)]/[1.15] font-medium tracking-[-0.03em] text-balance">
          One task in, one review out
        </h2>
        <p className="mx-auto mt-4 max-w-[34rem] text-lg/normal text-pretty text-ink-soft">
          Write the task once. Superstack splits it, runs your agents side by side and hands back a single review.
        </p>
      </div>

      <ol ref={grid} className="mx-auto mt-14 grid max-w-[560px] gap-5 lg:max-w-none lg:grid-cols-3">
        {/* 01 Split */}
        <Tile n={1} lead="Describe it once." body="Superstack splits the task and picks the right agent for each part.">
          <div className="p-4 pb-3">
            {/* The task chip lands here; this invisible copy holds its place */}
            <span data-slot="task" className="inline-block align-top">
              <TaskChip className="invisible" />
            </span>
            <div className="mt-3 grid gap-[7px] px-1">
              <span className="h-1.5 w-[78%] rounded-full bg-[#e6edf2]" />
              <span className="h-1.5 w-[54%] rounded-full bg-[#e6edf2]" />
            </div>
          </div>
          <div className="border-t border-[#e3eaf0] py-2">
            {ORDER.map((id, i) => (
              <div
                key={id}
                className={`${ROW} py-1.5`}
                style={{ opacity: rowIn(i), filter: `blur(${(1 - rowIn(i)) * 4}px)` }}
              >
                <span data-slot={`from-${id}`}>
                  <Mark id={id} />
                </span>
                <span className="truncate text-[13px] font-medium text-ink">{PARTS[id]}</span>
              </div>
            ))}
          </div>
        </Tile>

        {/* 02 Run */}
        <Tile
          n={2}
          lead="Agents run in parallel."
          body="Claude Code, Codex, Cursor and Gemini each work their part at the same time, on their own branch."
          className="lg:col-span-2"
        >
          <div className="flex items-baseline justify-between gap-3 px-5 pt-4 pb-3">
            <span className="text-sm font-semibold text-ink">{done === 4 ? "All four finished" : "Running in parallel"}</span>
            <span className="text-xs whitespace-nowrap text-[#6d7e8e] tabular-nums">{done} of 4 done</span>
          </div>
          <div className="grid gap-1 border-t border-[#e3eaf0] py-2">
            {ORDER.map((id) => {
              const v = run(id);
              const ready = v >= 1;
              return (
                <div key={id} className={`${ROW} py-2`}>
                  {/* Empty until its chip lands on it */}
                  <span data-slot={`to-${id}`} className="size-7 flex-none rounded-lg border border-dashed border-[#c9d5df]" />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="text-[13px] font-semibold text-ink">{AGENTS[id].name}</span>
                    <span className="truncate text-xs text-[#6d7e8e]">{PARTS[id]}</span>
                  </span>
                  <span className="hidden h-1.5 w-40 overflow-hidden rounded-full bg-[#e6edf2] sm:block">
                    <span
                      className={`block h-full rounded-full transition-colors duration-300 ${ready ? "bg-[#2f9e6b]" : "bg-[#2b7bbd]"}`}
                      style={{ width: `${v * 100}%` }}
                    />
                  </span>
                  <span className="w-12 text-right text-xs text-[#6d7e8e] tabular-nums sm:hidden">{Math.round(v * 100)}%</span>
                  <span
                    className={`grid size-4 flex-none place-items-center rounded-full transition-colors duration-300 ${ready ? "bg-[#2f9e6b]" : "border border-[#c9d5df]"}`}
                  >
                    <svg viewBox="0 0 16 16" className={`size-3 text-white transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
                      <path d="M4 8.5l2.5 2.5L12 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
              );
            })}
          </div>
        </Tile>

        {/* 03 Review */}
        <Tile
          n={3}
          lead="Review it as one."
          body="One summary of everything that changed, with each agent’s diff underneath."
          className="lg:col-span-2"
        >
          <div className="grid h-full sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="p-5 pb-3 sm:border-r sm:border-[#e3eaf0]">
              <span className="text-sm font-semibold text-ink">{words === WORDS.length ? "Ready for review" : "Writing the summary"}</span>
              {/* Every word laid out from the start, so nothing reflows as it appears */}
              <p className="mt-2 text-[13px]/[1.55] text-pretty text-ink-soft">
                {WORDS.map((w, i) => (
                  <span key={i} className="transition-[opacity,filter] duration-300" style={{ opacity: i < words ? 1 : 0, filter: i < words ? "none" : "blur(3px)" }}>
                    {w}{" "}
                  </span>
                ))}
              </p>
            </div>
            <div className="border-t border-[#e3eaf0] py-2 sm:border-t-0">
              {ORDER.map((id, i) => (
                <div key={id} className={`${ROW} py-1.5`} style={{ opacity: fileIn(i), filter: `blur(${(1 - fileIn(i)) * 4}px)` }}>
                  <Mark id={id} />
                  <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink">{DIFFS[id].path}</span>
                  <span className="flex gap-1.5 font-mono text-[12px] tabular-nums">
                    <span className="text-[#2f9e6b]">+{DIFFS[id].add}</span>
                    {DIFFS[id].del > 0 && <span className="text-[#c4483e]">−{DIFFS[id].del}</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Tile>

        {/* 04 Merge */}
        <Tile n={4} lead="Merge in one go." body="When it looks right, all four branches land on main together.">
          <div className="flex h-[260px] items-center px-4">
            <svg viewBox="0 0 280 200" className="w-full overflow-visible">
              {ORDER.map((id, i) => {
                const y = 30 + i * 46;
                return (
                  <path
                    key={id}
                    d={`M44 ${y} C 120 ${y}, 120 100, 196 100`}
                    pathLength={1}
                    fill="none"
                    stroke={merged ? "#2f9e6b" : "#2b7bbd"}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray="1 1"
                    strokeDashoffset={1 - branch(i)}
                    className="transition-[stroke] duration-300"
                  />
                );
              })}
              {ORDER.map((id, i) => (
                <foreignObject key={id} x={12} y={14 + i * 46} width={32} height={32}>
                  <Mark id={id} />
                </foreignObject>
              ))}
              <foreignObject x={196} y={84} width={84} height={32}>
                <span
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 ${merged ? "bg-[#2f9e6b] text-white" : "bg-white text-ink shadow-[0_0_0_1px_rgb(12_27_42/0.1)]"}`}
                >
                  main
                </span>
              </foreignObject>
            </svg>
          </div>
        </Tile>
      </ol>

      {/* The travellers, above everything, steered by the slots */}
      {slots && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
          <TaskChip className="absolute top-0 left-0 origin-center will-change-transform" style={taskStyle} />
          {ORDER.map((id, i) => {
            const f = fly(i);
            const a = slots.from[i];
            const b = slots.to[i];
            const x = lerp(a.x, b.x, f);
            const y = lerp(a.y, b.y, f) - Math.sin(Math.PI * f) * 48;
            const visible = rowIn(i) > 0.99 && f > 0;
            return (
              <span
                key={id}
                className="absolute top-0 left-0 rounded-lg will-change-transform"
                style={{
                  transform: `translate3d(${x}px, ${y}px, 0) scale(${1 + 0.15 * Math.sin(Math.PI * f)})`,
                  opacity: visible ? 1 : 0,
                  boxShadow: `0 ${8 * Math.sin(Math.PI * f)}px ${18 * Math.sin(Math.PI * f)}px -6px rgb(12 45 72 / 0.35)`,
                }}
              >
                <Mark id={id} />
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
