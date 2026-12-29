import { readViewStyle } from "@/composables/canvas/elements/view-styles";

/**
 * Reads a stored style at a breakpoint. Most styles are stored per breakpoint
 * (`{ desktop, mobile }`), and mobile without its own value reads desktop's (backlog 13).
 * Some are stored as one plain value for every breakpoint, such as the corner radius and
 * shadow that card layouts set. A style the element doesn't store reads as undefined.
 */
export const styleValueAt = (stored: unknown, breakpoint: string) =>
  readViewStyle(stored, breakpoint);
