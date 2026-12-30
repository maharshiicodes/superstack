/**
 * Headline swap: the old name lifts away through a blur as the new one rises.
 * The blur clears on a slower curve than the movement so you can see it.
 */
export const swap = {
  initial: { opacity: 0, y: "0.35em", filter: "blur(10px)" },
  animate: { opacity: 1, y: "0em", filter: "blur(0px)" },
  exit: { opacity: 0, y: "-0.35em", filter: "blur(10px)" },
  transition: {
    duration: 0.3,
    ease: [0.23, 1, 0.32, 1],
    filter: { duration: 0.5, ease: "easeOut" },
  },
} as const;

/**
 * Logo swap: a 3D flip. The new logo tips up from below like a card turning
 * over while the old one tips away above, both through a blur. Needs a
 * perspective on the parent to look 3D.
 */
export const swapSoft = {
  initial: { opacity: 0, y: 18, rotateX: -70, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -18, rotateX: 70, filter: "blur(8px)" },
  transition: { duration: 0.7, ease: [0.23, 1, 0.32, 1] },
} as const;
