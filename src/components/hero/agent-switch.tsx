"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { swap } from "../swap";
import { AGENTS, type AgentId } from "./agents";

const ORDER = Object.keys(AGENTS) as AgentId[];
const HOLD = 2400;

/**
 * One agent at a time, inline in the headline. The chip eases to each name's
 * width, so the words beside it glide instead of jumping. Decorative: the
 * heading carries all four names for screen readers.
 *
 * Hovering tips the icon and holds the current name until the pointer leaves.
 */
export function AgentSwitch() {
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState<number>();
  const item = useRef<HTMLSpanElement>(null);
  const [held, setHeld] = useState(false);
  const looping = !useReducedMotion() && !held;
  const id = ORDER[index];

  useEffect(() => {
    if (!looping) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % ORDER.length), HOLD);
    return () => clearInterval(t);
  }, [looping]);

  // Follows the font loading and the headline changing size, too
  useLayoutEffect(() => {
    const el = item.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [id]);

  return (
    <motion.span
      initial={false}
      animate={{ width: width ?? "auto" }}
      transition={{ type: "spring", duration: 0.5, bounce: 0.12 }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      className="group inline-grid h-[1.12em] justify-items-start overflow-clip rounded-[0.26em] bg-white/75 shadow-[0_0_0_1px_rgb(12_27_42/0.07),0_4px_12px_-4px_rgb(12_27_42/0.18)]"
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          ref={item}
          {...swap}
          className="col-start-1 row-start-1 flex w-max items-center gap-[0.18em] pr-[0.26em] pl-[0.2em] whitespace-nowrap"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
          <img src={AGENTS[id].src} alt="" className="size-[0.72em] shrink-0 object-contain transition-transform duration-[420ms] ease-[cubic-bezier(0.2,0.74,0.26,1)] motion-safe:group-hover:scale-108 motion-safe:group-hover:-rotate-14" />
          {AGENTS[id].name}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
