export const AGENTS = {
  claude: { name: "Claude Code", src: "/agents/claude-code.svg" },
  codex: { name: "Codex", src: "/agents/codex.svg" },
  cursor: { name: "Cursor", src: "/agents/cursor.svg" },
  gemini: { name: "Gemini", src: "/agents/gemini.svg" },
} as const;

export type AgentId = keyof typeof AGENTS;
