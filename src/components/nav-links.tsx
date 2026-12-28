"use client";

import { motion } from "motion/react";
import { useState } from "react";

// Placeholder destinations until these pages exist
const LINKS = [
  { label: "Docs", href: "#" },
  { label: "Pricing", href: "#" },
  { label: "Sign in", href: "#" },
];

type Box = { x: number; width: number };

/**
 * One highlight for the whole nav. It fades in under the first link, then
 * slides between links instead of blinking off and on under each one.
 */
export function NavLinks() {
  const [box, setBox] = useState<Box | null>(null);
  const [shown, setShown] = useState(false);

  return (
    <nav
      aria-label="Main"
      onPointerLeave={() => setShown(false)}
      className="relative -mr-2 flex sm:-mr-3"
    >
      {box && (
        <motion.span
          aria-hidden
          initial={{ ...box, opacity: 0 }}
          animate={{ ...box, opacity: shown ? 1 : 0 }}
          transition={{
            type: "spring",
            duration: shown ? 0.35 : 0,
            bounce: 0,
            opacity: { duration: 0.15, ease: "easeOut" },
          }}
          className="absolute inset-y-0 left-0 rounded-lg bg-ink/7"
        />
      )}
      {LINKS.map(({ label, href }) => (
        <a
          key={label}
          href={href}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            const el = e.currentTarget;
            setBox({ x: el.offsetLeft, width: el.offsetWidth });
            setShown(true);
          }}
          className="relative rounded-lg px-2 py-2 text-[15px] font-medium whitespace-nowrap sm:px-3"
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
