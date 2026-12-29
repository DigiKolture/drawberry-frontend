// Email-safe fallbacks for web fonts. Most inboxes can't load web fonts (Brand kit fonts
// included), so a web font is followed by the system fonts closest to it, ending in its
// generic family. A stack that already starts with an email-safe font is left as is.
//
// This depends only on the compiled HTML itself, never on the Brand kit, so the Source
// hash (ADR-0005) still fingerprints every input of the Compiled email HTML.

const FALLBACKS: Record<string, string> = {
  serif: "Georgia, 'Times New Roman', Times, serif",
  monospace: "'Courier New', Courier, monospace",
  "sans-serif": "Helvetica, Arial, sans-serif",
};

const EMAIL_SAFE = new Set([
  "arial",
  "helvetica",
  "helvetica neue",
  "verdana",
  "tahoma",
  "trebuchet ms",
  "georgia",
  "times",
  "times new roman",
  "courier",
  "courier new",
  "lucida console",
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "inherit",
  "initial",
  "unset",
]);

const DECLARATION = /font-family:\s*([^;"}]+)/g;
const IMPORTANT = /\s*!important\s*$/i;

const unquote = (family: string): string =>
  family
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim();

// A name that isn't a single CSS identifier (spaces, digits first…) needs quotes.
const quote = (family: string): string =>
  /^[a-z_-][a-z0-9_-]*$/i.test(family) ? family : `'${family}'`;

// The stack's generic family, from its last entry. Google's own categories ("display",
// "handwriting") aren't CSS generics; they read best as sans-serif.
const fallbacksFor = (families: string[]): string => {
  const generic = families[families.length - 1]?.toLowerCase();
  return FALLBACKS[generic] || FALLBACKS["sans-serif"];
};

/** Give every web font in `html`'s font-family declarations email-safe fallbacks. */
export const addEmailSafeFallbacks = (html: string): string =>
  html.replace(DECLARATION, (declaration, value: string) => {
    const important = IMPORTANT.test(value) ? " !important" : "";
    const families = value.replace(IMPORTANT, "").split(",").map(unquote);
    const webFont = families[0];
    if (!webFont || EMAIL_SAFE.has(webFont.toLowerCase())) return declaration;
    return `font-family: ${quote(webFont)}, ${fallbacksFor(
      families
    )}${important}`;
  });
