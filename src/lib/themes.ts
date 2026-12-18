/**
 * Single source of truth for the color-theme catalog.
 * Defaults to El Colonia's signature Antique Gold + Warm Alabaster palette
 * derived directly from https://elcolonia.in/.
 */

export const THEME_IDS = [
  "elcolonia",
  "emerald",
  "cobalt",
  "amber",
  "rose",
  "violet",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = "elcolonia";

export const STORAGE_KEY = "elcolonia.theme";

export const MODES = ["light", "dark"] as const;

export type Mode = (typeof MODES)[number];

export const DEFAULT_MODE: Mode = "light";

export const MODE_STORAGE_KEY = "elcolonia.mode";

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
    id: "elcolonia",
    name: "Antique Gold",
    tagline: "El Colonia signature — burnished gold, warm ivory, deep espresso.",
    swatch: "#8c6325",
  },
  {
    id: "emerald",
    name: "Heritage Emerald",
    tagline: "Jewellery-inspired deep green, calm and crisp for messaging.",
    swatch: "#116b44",
  },
  {
    id: "cobalt",
    name: "Cobalt",
    tagline: "Clean commerce blue for teams preferring neutral contrast.",
    swatch: "#2554a5",
  },
  {
    id: "amber",
    name: "Amber",
    tagline: "Warm brass tone for festive campaigns and storefront alerts.",
    swatch: "#b45309",
  },
  {
    id: "rose",
    name: "Rosewood",
    tagline: "Deep bridal crimson accent inspired by Indian occasionwear.",
    swatch: "#9f1239",
  },
  {
    id: "violet",
    name: "Plum",
    tagline: "Classic muted violet alternative.",
    swatch: "#5b21b6",
  },
];

export function isThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === "string" &&
    (THEME_IDS as ReadonlyArray<string>).includes(value)
  );
}
