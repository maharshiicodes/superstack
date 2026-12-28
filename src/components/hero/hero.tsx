import { AgentSwitch } from "./agent-switch";
import { DemoPlayer } from "./demo-player";
import { BayScene } from "./bay-scene";

const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * The hero has no bottom edge: the window and the bay lose focus, then dissolve
 * into the page. The blur builds in steps, each starting lower than the last.
 */
function SoftEnd() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 min-[900px]:h-36">
      <div className="absolute inset-0 backdrop-blur-[2px] mask-t-from-60%" />
      <div className="absolute inset-0 backdrop-blur-[6px] mask-t-from-35% mask-t-to-75%" />
      <div className="absolute inset-0 backdrop-blur-[14px] mask-t-from-10% mask-t-to-50%" />
      <div className="absolute inset-0 bg-linear-to-t from-white from-8% via-white/70 via-45% to-white/0" />
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative isolate [--horizon:450px] sm:[--horizon:540px]">
      <BayScene />

      <div className="mx-auto max-w-3xl px-5 pt-28 text-center sm:pt-30">
        <h1 className="text-[clamp(1.75rem,9vw,2.5rem)]/[1.2] font-medium tracking-[-0.035em] sm:text-[4rem]/[1.16]">
          <span className="sr-only">
            Run Claude Code, Codex, Cursor and Gemini as part of one team
          </span>
          <span aria-hidden className="reveal block" style={order(0)}>
            Run <AgentSwitch />
          </span>
          <span aria-hidden className="reveal block" style={order(1)}>
            as part of one team
          </span>
        </h1>
        <p
          className="reveal mx-auto mt-5 max-w-[36rem] text-lg/normal text-pretty text-ink-soft"
          style={order(2)}
        >
          Superstack splits a task across your coding agents, runs them in parallel,
          and brings the work back as one review.
        </p>
        <div className="reveal mt-7" style={order(3)}>
          {/* Placeholder destination until sign-up exists */}
          <a
            href="#"
            className="press inline-flex h-12 items-center rounded-lg bg-ink px-6 text-base font-medium text-white shadow-[0_8px_20px_-8px_rgb(12_27_42/0.6)] hover:bg-[#1b3045]"
          >
            Get started
          </a>
        </div>
      </div>

      <DemoPlayer />
      <SoftEnd />
    </section>
  );
}
