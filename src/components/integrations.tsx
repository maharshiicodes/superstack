"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { swapSoft } from "./swap";

// Draft list: keep only the tools Superstack really connects to
const SLOTS = [
  ["GitHub", "Supabase"],
  ["Linear", "Asana"],
  ["Slack", "Discord"],
  ["Vercel", "Sentry"],
  ["Figma", "Cloudflare"],
  ["Notion", "Stripe"],
];
// Neighbours never change back to back, so the eye isn't led along the row
const TURNS = [0, 3, 1, 4, 2, 5];

/** Six fixed places; one logo at a time gives way to another. */
export function Integrations() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [hovered, setHovered] = useState(false);
  const running = !useReducedMotion() && inView && !hovered;
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setStep((s) => s + 1), 1500);
    return () => clearInterval(t);
  }, [running]);

  return (
    <section ref={ref} className="mx-auto max-w-[1200px] px-5 pt-10 pb-24 text-center sm:px-10">
      <h2 className="text-lg font-medium text-balance text-ink-soft">
        Works with the tools your team already uses
      </h2>
      <ul className="sr-only">
        {SLOTS.flat().map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <div
        aria-hidden
        onPointerEnter={(e) => setHovered(e.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
        className="mt-8 grid grid-cols-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {SLOTS.map((names, slot) => {
          const swaps = Math.floor((step + TURNS.length - 1 - TURNS.indexOf(slot)) / TURNS.length);
          const name = names[swaps % names.length];
          return (
            <div key={slot} className="relative h-9 perspective-[500px]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={name}
                  {...swapSoft}
                  className="absolute inset-0 flex items-center justify-center gap-2.5 text-[22px] will-change-[transform,filter] font-semibold tracking-[-0.02em]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG */}
                  <img src={`/logos/${name.toLowerCase()}.svg`} alt="" className="size-7 shrink-0 object-contain" />
                  {name}
                </motion.div>
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
