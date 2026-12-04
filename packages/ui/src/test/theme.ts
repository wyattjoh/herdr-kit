import type { Theme } from "../ui/theme";

const colors: Record<string, string> = {
  chrome: "#141414",
  muted: "#a3a3a3",
  hover: "#262626",
  dim: "#737373",
  accent: "#3b82f6",
  surface: "#1e1e2e",
  foreground: "#f5f5f5",
  background: "#1f1f1f",
  canvas: "#1f1f1f",
  input: "#404040",
  popover: "#292929",
  ansi1: "#ef4444",
  ansi2: "#22c55e",
  ansi3: "#eab308",
  raised: "#333333",
  selected: "#2563eb",
  border: "#525252",
  solid: "#bfdbfe",
  solid_foreground: "#172554",
  blocked: "#fca5a5",
};

/**
 * A theme whose role colors use valid concrete hex values, so the renderer mirrors host checks.
 */
export const THEME = new Proxy(colors, {
  get: (target, name) => (typeof name === "string" ? (target[name] ?? "#808080") : undefined),
}) as Theme;
