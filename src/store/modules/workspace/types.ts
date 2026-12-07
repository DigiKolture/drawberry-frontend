// A Workspace's Brand kit (see CONTEXT.md): every part optional, read back with every
// part present and empty when unset.

export interface BrandColor {
  name: string;
  value: string;
}

export interface BrandKit {
  logo: string;
  colors: BrandColor[];
  fonts: { heading: string; body: string };
  voice: { tone: string[]; do: string[]; dont: string[]; example: string };
}

export type BrandFontRole = keyof BrandKit["fonts"];

export interface BrandKitUpdate {
  logo?: string;
  colors?: BrandColor[];
  fonts?: Partial<BrandKit["fonts"]>;
  voice?: Partial<BrandKit["voice"]>;
}

// A Saved component item (see CONTEXT.md): a Section the Workspace saved for reuse.
export interface SavedComponentItem {
  id: string;
  name: string;
  /** The Category it's filed under. */
  category: string;
  /** The Component item template the Section was placed from. */
  html: string;
  /** The Section's elements as they were when saved. */
  json: any[];
  version: number;
  savedBy: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface SaveSection {
  name: string;
  category: string;
  html: string;
  json: any[];
}

export interface WorkspaceState {
  /** The Workspace's name, read with its Brand kit ("Using Brand kit… Bean & Brew"). */
  workspaceName: string;
  brandKit: BrandKit | null;
  brandKitPanelOpen: boolean;
  savedComponentItems: SavedComponentItem[];
}

export const emptyBrandKit = (): BrandKit => ({
  logo: "",
  colors: [],
  fonts: { heading: "", body: "" },
  voice: { tone: [], do: [], dont: [], example: "" },
});

/** Whether a Brand kit has nothing set: no logo, colours, fonts or Voice. */
export const isEmptyBrandKit = ({
  logo,
  colors,
  fonts,
  voice,
}: BrandKit): boolean =>
  !logo &&
  colors.length === 0 &&
  !fonts.heading &&
  !fonts.body &&
  voice.tone.length === 0 &&
  voice.do.length === 0 &&
  voice.dont.length === 0 &&
  !voice.example;

// Suggested names for new colours, in order; after these, "Colour 6", "Colour 7", …
export const BRAND_COLOR_NAMES = [
  "Primary",
  "Text",
  "Surface",
  "Accent",
  "Background",
];

export const nextBrandColorName = (colors: BrandColor[]): string => {
  const taken = new Set(colors.map(({ name }) => name.toLowerCase()));
  const suggested = BRAND_COLOR_NAMES.find(
    (name) => !taken.has(name.toLowerCase())
  );
  if (suggested) return suggested;
  let n = colors.length + 1;
  while (taken.has(`colour ${n}`)) n++;
  return `Colour ${n}`;
};

export const sameColor = (a: string, b: string): boolean =>
  a.trim().toUpperCase() === b.trim().toUpperCase();

export const applyBrandKitUpdate = (
  kit: BrandKit,
  update: BrandKitUpdate
): BrandKit => ({
  logo: update.logo ?? kit.logo,
  colors: update.colors ?? kit.colors,
  fonts: { ...kit.fonts, ...update.fonts },
  voice: { ...kit.voice, ...update.voice },
});
