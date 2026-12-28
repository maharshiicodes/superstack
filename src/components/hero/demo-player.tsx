"use client";

import { useSyncExternalStore } from "react";
import { OrchestratorDemo } from "./orchestrator-demo";

const noop = () => () => {};

export function DemoPlayer() {
  // The stage picks its phone or desktop design by measuring itself, which the
  // server can't do. CSS holds the right space; the window shows once measured.
  const measured = useSyncExternalStore(noop, () => true, () => false);

  return (
    <div
      role="img"
      aria-label="Superstack app: the task “Add usage billing” is split across Claude Code, Codex, Cursor and Gemini. Each finishes its part, the changes are reviewed, and all four branches merge into main."
      className={`mx-auto mt-8 aspect-[390/440] min-h-0 w-full max-w-[390px] sm:mt-6 min-[900px]:aspect-[1200/640] min-[900px]:max-w-[1200px] ${measured ? "reveal" : "invisible"}`}
      style={{ "--i": 2 } as React.CSSProperties}
    >
      <OrchestratorDemo />
    </div>
  );
}
