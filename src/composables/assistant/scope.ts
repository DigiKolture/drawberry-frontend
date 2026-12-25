import { QuickAction, Scope } from "@/store/modules/assistant/types";

// Scope chips and Quick actions. The names here follow the backend's (scope.ts there),
// so the chip in the composer reads the same as the one on the sent message.

/** "banner2_bodyText" -> "Body text". */
export const elementLabel = (elementId: string): string => {
  const name = elementId.includes("_")
    ? elementId.slice(elementId.indexOf("_") + 1)
    : elementId;
  const words = name
    .replace(/_dup_\w+$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const gapLabel = (above: string | null): string =>
  above ? `After ${above}` : "Top of the email";

/** The composer's placeholder for what's in Scope. */
export const scopePlaceholder = (scope: Scope | null): string => {
  if (!scope) return "Ask for a change…";
  if (scope.type === "gap") return "Add a Section here…";
  return `Change the ${scope.label.toLowerCase()}…`;
};

/** A Scope as the backend takes it: without the label, which it works out itself. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const scopeRequest = (scope: Scope): Record<string, any> => {
  if (scope.type === "section")
    return { type: scope.type, sectionId: scope.sectionId };
  if (scope.type === "element") {
    return {
      type: scope.type,
      sectionId: scope.sectionId,
      elementId: scope.elementId,
    };
  }
  return { type: scope.type, position: scope.position };
};

/**
 * Whether Quick actions can work on an element: it's text, or holds text (a button
 * holds its link's label).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const holdsText = (json: any[], elementId: string): boolean => {
  const element = json.find((el) => el?.id === elementId);
  if (!element || element === json[0]) return false;
  const ids: string[] = [elementId, ...(element.children ?? [])];
  return ids.some((id) =>
    json.find((el) => el?.id === id)?.types?.includes("text")
  );
};

export const TONES: { option: string; label: string }[] = [
  { option: "friendlier", label: "Friendlier" },
  { option: "playful", label: "More playful" },
  { option: "formal", label: "More formal" },
  { option: "voice", label: "Match my Voice" },
];

/** What Translate offers; the backend accepts the same list. */
export const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Dutch",
  "Polish",
  "Swedish",
  "Turkish",
  "Arabic",
  "Hindi",
  "Japanese",
  "Korean",
  "Chinese (Simplified)",
];

/** How a Quick action reads in the Conversation: "Shorten", "More playful"… */
export const quickActionLabel = ({ kind, option }: QuickAction): string => {
  switch (kind) {
    case "shorten":
      return "Shorten";
    case "longer":
      return "Longer";
    case "tone":
      return TONES.find((tone) => tone.option === option)?.label ?? "Tone";
    case "translate":
      return `Translate to ${option}`;
    default:
      return "Quick action";
  }
};
