/** The shared swap: the old item lifts away through a blur as the new one rises. */
export const swap = {
  initial: { opacity: 0, y: "0.35em", filter: "blur(8px)" },
  animate: { opacity: 1, y: "0em", filter: "blur(0px)" },
  exit: { opacity: 0, y: "-0.35em", filter: "blur(8px)" },
  transition: { duration: 0.45, ease: [0.23, 1, 0.32, 1] },
} as const;
