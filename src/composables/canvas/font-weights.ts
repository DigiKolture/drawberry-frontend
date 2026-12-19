/**
 * Font weights shown by name ("Bold") while the stored value stays the CSS number ("700").
 * Every Google Font uses only the nine standard weights, so each has one standard name.
 */
const WEIGHT_NAMES: Record<string, string> = {
  "100": "Thin",
  "200": "Extra Light",
  "300": "Light",
  "400": "Regular",
  "500": "Medium",
  "600": "Semi Bold",
  "700": "Bold",
  "800": "Extra Bold",
  "900": "Black",
};

const KEYWORDS: Record<string, string> = { normal: "400", bold: "700" };

/** A stored weight as its CSS number: "bold" → "700", 700 → "700". */
export const normalizeWeight = (weight: string | number | undefined | null) => {
  const value = String(weight ?? "")
    .trim()
    .toLowerCase();
  return KEYWORDS[value] ?? value;
};

export const fontWeightName = (weight: string | number) => {
  const value = normalizeWeight(weight);
  return WEIGHT_NAMES[value] ?? value;
};

/** A Google Fonts variant's weight, or null for an italic-only variant other than "italic". */
const uprightWeight = (variant: string) => {
  if (variant === "regular" || variant === "italic") return "400";
  if (variant.endsWith("italic")) return null;
  return /^\d+$/.test(variant) ? variant : null;
};

export interface WeightOption {
  value: string;
  label: string;
}

/**
 * The weights to offer for a font, lightest first. An italic-only font offers Regular.
 * A stored weight the font doesn't have stays in the list, marked, so it is never blank.
 */
export const weightOptions = (
  variants: string[],
  current?: string | number | null
): WeightOption[] => {
  const upright = new Set(
    variants.map(uprightWeight).filter((w): w is string => w !== null)
  );
  // A font with only italics still has a regular weight, drawn in italic.
  if (upright.size === 0 && variants.some((v) => v.endsWith("italic")))
    upright.add("400");

  const options = [...upright].map((value) => ({
    value,
    label: fontWeightName(value),
  }));
  const stored = normalizeWeight(current);
  if (stored && !upright.has(stored))
    options.push({
      value: stored,
      label: `${fontWeightName(stored)} · not in this font`,
    });
  return options.sort((a, b) => Number(a.value) - Number(b.value));
};
