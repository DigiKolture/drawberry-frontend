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

export interface WorkspaceState {
  brandKit: BrandKit | null;
  brandKitPanelOpen: boolean;
}

export const emptyBrandKit = (): BrandKit => ({
  logo: "",
  colors: [],
  fonts: { heading: "", body: "" },
  voice: { tone: [], do: [], dont: [], example: "" },
});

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
