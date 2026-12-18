export const THEME_IDS = ["neutral", "emerald", "blue", "slate"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = "neutral";

export const STORAGE_KEY = "elcolonia.crm.theme.v2";

export const MODES = ["light", "dark"] as const;

export type Mode = (typeof MODES)[number];

export const DEFAULT_MODE: Mode = "light";

export const MODE_STORAGE_KEY = "elcolonia.crm.mode.v2";

export function isMode(value: unknown): value is Mode {
  return (
    typeof value === "string" && (MODES as ReadonlyArray<string>).includes(value)
  );
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: string;
}

export const THEMES: ReadonlyArray<ThemeMeta> = [
  {
    id: "neutral",
    name: "Charcoal",
    tagline: "Default neutral zinc palette for comfortable daily use.",
    swatch: "#18181B",
  },
  {
    id: "emerald",
    name: "WhatsApp Green",
    tagline: "Subtle green accent aligned with messaging workflows.",
    swatch: "#16A34A",
  },
  {
    id: "blue",
    name: "Blue",
    tagline: "Clean enterprise blue for actions and active states.",
    swatch: "#2563EB",
  },
  {
    id: "slate",
    name: "Slate",
    tagline: "Cool muted gray-blue alternative.",
    swatch: "#334155",
  },
];

export function isThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === "string" &&
    (THEME_IDS as ReadonlyArray<string>).includes(value)
  );
}
