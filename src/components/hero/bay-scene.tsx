"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import scene from "../../../public/hero/scene.png";

/**
 * The painted bay. It is placed by its waterline (63% down the picture), so at
 * any width the bridge and skyline rise just above the app window. Narrow
 * screens pin it to the right, for clouds and city behind the words instead of
 * the bridge tower; wide ones center it.
 */
export function BayScene() {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  // The bay is far away, so it falls behind the page as you scroll
  const y = useTransform(scrollY, [0, 900], [0, reduced ? 0 : 110]);

  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-linear-to-b from-sky to-white">
      <motion.div
        style={{ y }}
        className="absolute right-0 top-[calc(var(--horizon)-var(--photo)*0.42)] w-(--photo) mask-b-from-82% [--photo:max(100vw,1300px)] xl:right-[calc((100vw-var(--photo))/2)] xl:[--photo:max(100vw,1600px)]"
      >
        <Image src={scene} alt="" preload sizes="(min-width: 1600px) 100vw, (min-width: 1280px) 1600px, 1300px" className="h-auto w-full" />
      </motion.div>
      {/* Light haze: enough to keep dark text readable on the deep blue */}
      <div className="absolute inset-x-0 top-0 h-(--horizon) bg-linear-to-b from-white/30 via-white/25 via-60% to-white/0" />
    </div>
  );
}
